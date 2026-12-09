export interface LineRange {
  fromLine: number;
  toLine: number;
}

const BLANK_LINE_RE = /^\s*$/;
const HEADING_RE = /^\s{0,3}#{1,6}(?:\s|$)/;
const HR_RE = /^\s{0,3}(?:([-*_])\s*){3,}$/;
const FENCE_RE = /^\s{0,3}(?:`{3,}|~{3,})/;

function isParagraphBoundaryLine(text: string): boolean {
  return (
    BLANK_LINE_RE.test(text) ||
    HEADING_RE.test(text) ||
    HR_RE.test(text) ||
    FENCE_RE.test(text)
  );
}

/**
 * Expands 1-indexed [startLine, endLine] to the surrounding Markdown paragraph bounds
 * without crossing blank lines, headings, horizontal rules, or fenced code boundaries.
 */
export function getParagraphLineRange(
  getLineText: (lineNumber: number) => string,
  lineCount: number,
  startLine: number,
  endLine: number,
): LineRange {
  if (lineCount <= 0) {
    return { fromLine: 1, toLine: 1 };
  }

  const lo = Math.max(1, Math.min(lineCount, Math.min(startLine, endLine)));
  const hi = Math.max(1, Math.min(lineCount, Math.max(startLine, endLine)));

  const startText = getLineText(lo);
  const endText = lo === hi ? startText : getLineText(hi);

  if (lo === hi && isParagraphBoundaryLine(startText)) {
    return { fromLine: lo, toLine: hi };
  }

  let fromLine = lo;
  if (!isParagraphBoundaryLine(startText)) {
    while (fromLine > 1) {
      const prevText = getLineText(fromLine - 1);
      if (isParagraphBoundaryLine(prevText)) {
        break;
      }
      fromLine--;
    }
  }

  let toLine = hi;
  if (!isParagraphBoundaryLine(endText)) {
    while (toLine < lineCount) {
      const nextText = getLineText(toLine + 1);
      if (isParagraphBoundaryLine(nextText)) {
        break;
      }
      toLine++;
    }
  }

  return { fromLine, toLine };
}
