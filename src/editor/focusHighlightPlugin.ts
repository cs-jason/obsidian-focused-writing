import type { Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { CSS_CLASSES } from "../constants";
import type { FocusController } from "../types";
import { getParagraphLineRange } from "./paragraphBounds";
import { getActiveSentenceRanges } from "./sentenceParser";

const activeSentenceMark = Decoration.mark({
  inclusive: true,
  class: CSS_CLASSES.activeSentence,
});

const inactiveMark = Decoration.mark({
  inclusive: true,
  class: CSS_CLASSES.inactive,
});

const activeLineDeco = Decoration.line({
  class: CSS_CLASSES.activeLine,
});

const activeParagraphLineDeco = Decoration.line({
  class: CSS_CLASSES.activeParagraph,
});

function isMarkdownEditorView(view: EditorView): boolean {
  if (view.dom.closest(".table-cell-wrapper")) {
    return false;
  }
  return Boolean(view.dom.closest(".markdown-source-view"));
}

class FocusHighlightViewPlugin {
  decorations: DecorationSet = Decoration.none;

  constructor(
    private readonly controller: FocusController,
    private readonly view: EditorView,
  ) {
    this.decorations = this.buildDecorations();
  }

  update(update: ViewUpdate): void {
    const reconfigured = update.transactions.some((tr) => tr.reconfigured);
    if (update.docChanged || update.selectionSet || reconfigured) {
      this.decorations = this.buildDecorations();
    }
  }

  private buildDecorations(): DecorationSet {
    if (!this.controller.isEnabled || !isMarkdownEditorView(this.view)) {
      return Decoration.none;
    }

    const { scope, ignoredAbbreviations } = this.controller.settings.focus;
    if (scope === "off") {
      return Decoration.none;
    }

    const { doc, selection } = this.view.state;
    const main = selection.main;
    const startLineNum = doc.lineAt(main.from).number;
    const endLineNum = doc.lineAt(main.to).number;

    const decos: Range<Decoration>[] = [];

    if (scope === "paragraph") {
      const { fromLine, toLine } = getParagraphLineRange(
        (lineNum) => doc.line(lineNum).text,
        doc.lines,
        startLineNum,
        endLineNum,
      );

      for (let lineNum = fromLine; lineNum <= toLine; lineNum++) {
        const line = doc.line(lineNum);
        decos.push(activeParagraphLineDeco.range(line.from));
      }

      return Decoration.set(decos, true);
    }

    // Sentence scope
    for (let lineNum = startLineNum; lineNum <= endLineNum; lineNum++) {
      const line = doc.line(lineNum);
      decos.push(activeLineDeco.range(line.from));

      if (line.length === 0) {
        continue;
      }

      const localStart =
        main.from === main.to
          ? main.from - line.from
          : lineNum === startLineNum
            ? main.from - line.from
            : 0;
      const localEnd =
        main.from === main.to
          ? localStart
          : lineNum === endLineNum
            ? main.to - line.from
            : line.length;

      const activeRanges = getActiveSentenceRanges(
        line.text,
        localStart,
        localEnd,
        ignoredAbbreviations,
      );

      let cursor = 0;
      for (const range of activeRanges) {
        const start = Math.max(cursor, range.start);
        const end = Math.min(line.length, range.end);

        if (cursor < start) {
          decos.push(
            inactiveMark.range(line.from + cursor, line.from + start),
          );
        }
        if (start < end) {
          decos.push(
            activeSentenceMark.range(line.from + start, line.from + end),
          );
        }
        cursor = Math.max(cursor, end);
      }

      if (cursor < line.length) {
        decos.push(
          inactiveMark.range(line.from + cursor, line.from + line.length),
        );
      }
    }

    return Decoration.set(decos, true);
  }
}

export function createFocusHighlightExtension(controller: FocusController) {
  return ViewPlugin.define(
    (view) => new FocusHighlightViewPlugin(controller, view),
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
}
