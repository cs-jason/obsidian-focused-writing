import type { Range, Text } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { CSS_CLASSES } from "../constants";
import type { FocusController } from "../types";
import { findStyleIssues, type StyleIssueCategory } from "./styleCheck";

const CATEGORY_CLASS: Record<StyleIssueCategory, string> = {
  filler: CSS_CLASSES.styleFiller,
  cliche: CSS_CLASSES.styleCliche,
  redundancy: CSS_CLASSES.styleRedundancy,
  repeat: CSS_CLASSES.styleRepeat,
};

function isMarkdownEditorView(view: EditorView): boolean {
  if (view.dom.closest(".table-cell-wrapper")) {
    return false;
  }
  return Boolean(view.dom.closest(".markdown-source-view"));
}

function findFrontmatterEndOffset(doc: Text): number {
  if (doc.lines < 2 || doc.line(1).text !== "---") {
    return 0;
  }
  const maxScanLine = Math.min(doc.lines, 120);
  for (let i = 2; i <= maxScanLine; i++) {
    const line = doc.line(i);
    if (line.text === "---" || line.text === "...") {
      return line.to;
    }
  }
  return 0;
}

class StyleCheckViewPlugin {
  decorations: DecorationSet = Decoration.none;

  constructor(
    private readonly controller: FocusController,
    private readonly view: EditorView,
  ) {
    this.decorations = this.buildDecorations();
  }

  update(update: ViewUpdate): void {
    const reconfigured = update.transactions.some((tr) => tr.reconfigured);
    if (update.docChanged || update.viewportChanged || reconfigured) {
      this.decorations = this.buildDecorations();
    }
  }

  private buildDecorations(): DecorationSet {
    const { styleCheck } = this.controller.settings;
    if (
      !this.controller.isEnabled ||
      !styleCheck.enabled ||
      !isMarkdownEditorView(this.view)
    ) {
      return Decoration.none;
    }

    const { doc } = this.view.state;
    const frontmatterEnd = findFrontmatterEndOffset(doc);
    const decos: Range<Decoration>[] = [];
    let lastEnd = -1;

    for (const visible of this.view.visibleRanges) {
      const clampedFrom = Math.max(visible.from, frontmatterEnd);
      if (clampedFrom >= visible.to) {
        continue;
      }

      const startLine = doc.lineAt(clampedFrom);
      const endLine = doc.lineAt(visible.to);
      const sliceFrom = Math.max(startLine.from, frontmatterEnd);
      const sliceTo = endLine.to;

      if (sliceFrom >= sliceTo) {
        continue;
      }

      const sliceText = doc.sliceString(sliceFrom, sliceTo);
      const issues = findStyleIssues(sliceText, styleCheck);

      for (const issue of issues) {
        const absFrom = sliceFrom + issue.from;
        const absTo = sliceFrom + issue.to;
        if (absFrom >= absTo || absFrom < lastEnd) {
          continue;
        }
        decos.push(
          Decoration.mark({
            class: CATEGORY_CLASS[issue.category],
            attributes: {
              title: `${issue.label}: "${issue.matched}"`,
            },
          }).range(absFrom, absTo),
        );
        lastEnd = absTo;
      }
    }

    return Decoration.set(decos, true);
  }
}

export function createStyleCheckExtension(controller: FocusController) {
  return ViewPlugin.define(
    (view) => new StyleCheckViewPlugin(controller, view),
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
}
