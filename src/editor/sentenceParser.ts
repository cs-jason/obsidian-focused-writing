export interface TextRange {
  start: number;
  end: number;
}

const WESTERN_TERMINATORS = new Set([".", "!", "?"]);
const CJK_TERMINATORS = new Set(["。", "！", "？"]);
const CLOSING_CHARACTERS = new Set([
  '"',
  "'",
  "”",
  "’",
  ")",
  "]",
  "*",
  "_",
  "~",
  "»",
  "」",
  "』",
  "】",
]);

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[\p{L}\p{N}_]/u.test(ch);
}

function isWhitespace(ch: string | undefined): boolean {
  if (!ch) return false;
  return /\s/.test(ch);
}

/**
 * Computes the length of leading Markdown block syntax prefixes (blockquotes, headings, lists, task items)
 * so list numbers like `1. ` or `2) ` are not mistaken for sentence boundaries.
 */
export function getMarkdownBlockPrefixLength(lineText: string): number {
  let idx = 0;
  const len = lineText.length;

  while (idx < len && (lineText[idx] === " " || lineText[idx] === "\t")) {
    idx++;
  }

  // Optional repeated blockquote markers (> )
  while (idx < len && lineText[idx] === ">") {
    idx++;
    while (idx < len && (lineText[idx] === " " || lineText[idx] === "\t")) {
      idx++;
    }
  }

  const rest = lineText.slice(idx);

  const headingMatch = /^#{1,6}[ \t]+/.exec(rest);
  if (headingMatch) {
    return idx + headingMatch[0].length;
  }

  const listMatch = /^(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/.exec(rest);
  if (listMatch) {
    return idx + listMatch[0].length;
  }

  return idx;
}

interface Span {
  from: number;
  to: number;
}

const PROTECTED_PATTERNS: RegExp[] = [
  // Inline code spans
  /`[^`]+`/g,
  // Wikilinks and embeds
  /!?\[\[[^\]]+\]\]/g,
  // Markdown links and images
  /!?\[[^\]]*\]\([^)\s]*(?:\([^)\s]*\)[^)\s]*)*\)/g,
  // URLs
  /https?:\/\/[^\s)>\]]+|www\.[^\s)>\]]+/gi,
  // Decimals, IP addresses, version numbers (e.g. 3.14, v2.0.1)
  /\bv?\d+(?:\.\d+)+\b/gi,
  // Multi-dot initialisms (e.g. U.S.A., e.g., i.e., Ph.D.)
  /\bPh\.D\./gi,
  /\b(?:[A-Za-z]\.){2,}/g,
  // Ellipses (... or Unicode …)
  /\.{2,}|…/g,
];

function getProtectedSpans(lineText: string): Span[] {
  const spans: Span[] = [];
  for (const baseRegex of PROTECTED_PATTERNS) {
    const regex = new RegExp(baseRegex.source, baseRegex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(lineText)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }
      spans.push({
        from: match.index,
        to: match.index + match[0].length,
      });
    }
  }
  spans.sort((a, b) => a.from - b.from || a.to - b.to);
  return spans;
}

function isInsideProtectedSpan(index: number, spans: Span[]): boolean {
  for (const span of spans) {
    if (index < span.from) {
      return false;
    }
    if (index >= span.from && index < span.to) {
      return true;
    }
  }
  return false;
}

function normalizeAbbreviations(ignoredAbbreviations: string[]): string[] {
  const result: string[] = [];
  for (const raw of ignoredAbbreviations) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    result.push(
      trimmed.endsWith(".")
        ? trimmed.toLowerCase()
        : `${trimmed.toLowerCase()}.`,
    );
  }
  return result;
}

function matchesIgnoredAbbreviation(
  lineText: string,
  dotIndex: number,
  normalizedAbbrs: string[],
  minBoundary: number,
): boolean {
  if (lineText[dotIndex] !== ".") {
    return false;
  }
  for (const abbr of normalizedAbbrs) {
    const start = dotIndex + 1 - abbr.length;
    if (start < minBoundary) {
      continue;
    }
    if (
      lineText.slice(start, dotIndex + 1).toLowerCase() === abbr &&
      (start === minBoundary || !isWordChar(lineText[start - 1]))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Splits a single document line into sentence text ranges relative to the line start.
 */
export function parseSentences(
  lineText: string,
  ignoredAbbreviations: string[] = [],
): TextRange[] {
  if (!lineText || /^\s*$/.test(lineText)) {
    return [];
  }

  const len = lineText.length;
  const contentStart = getMarkdownBlockPrefixLength(lineText);
  const protectedSpans = getProtectedSpans(lineText);
  const normalizedAbbrs = normalizeAbbreviations(ignoredAbbreviations);

  const sentences: TextRange[] = [];
  let sentenceStart = 0;
  let i = contentStart;

  while (i < len) {
    const ch = lineText[i];
    const isWestern = WESTERN_TERMINATORS.has(ch);
    const isCjk = CJK_TERMINATORS.has(ch);

    if (!isWestern && !isCjk) {
      i++;
      continue;
    }

    if (isInsideProtectedSpan(i, protectedSpans)) {
      i++;
      continue;
    }

    if (
      isWestern &&
      matchesIgnoredAbbreviation(lineText, i, normalizedAbbrs, contentStart)
    ) {
      i++;
      continue;
    }

    // Consume consecutive terminators (e.g., "?!" or "!!!") unless inside protected span
    let end = i + 1;
    let sawCjk = isCjk;
    while (
      end < len &&
      (WESTERN_TERMINATORS.has(lineText[end]) ||
        CJK_TERMINATORS.has(lineText[end])) &&
      !isInsideProtectedSpan(end, protectedSpans)
    ) {
      if (CJK_TERMINATORS.has(lineText[end])) {
        sawCjk = true;
      }
      end++;
    }

    // Consume trailing closing quotes, parentheses, brackets, or Markdown markers
    while (end < len && CLOSING_CHARACTERS.has(lineText[end])) {
      end++;
    }

    // Western terminators require end-of-line or whitespace after closing characters
    // so domains (example.com) or identifiers (foo.bar) are not split.
    if (!sawCjk && end < len && !isWhitespace(lineText[end])) {
      i = end;
      continue;
    }

    if (sentenceStart < end) {
      sentences.push({ start: sentenceStart, end });
    }

    let nextStart = end;
    while (nextStart < len && isWhitespace(lineText[nextStart])) {
      nextStart++;
    }

    sentenceStart = nextStart;
    i = nextStart;
  }

  if (sentenceStart < len) {
    sentences.push({ start: sentenceStart, end: len });
  }

  return sentences;
}

/**
 * Returns the active sentence range(s) on a single line for a selection [selStart, selEnd]
 * expressed in line-relative offsets.
 */
export function getActiveSentenceRanges(
  lineText: string,
  selStart: number,
  selEnd: number,
  ignoredAbbreviations: string[] = [],
): TextRange[] {
  const sentences = parseSentences(lineText, ignoredAbbreviations);
  if (sentences.length === 0) {
    return [];
  }

  const len = lineText.length;
  const a = Math.max(0, Math.min(len, Math.min(selStart, selEnd)));
  const b = Math.max(0, Math.min(len, Math.max(selStart, selEnd)));

  // Non-empty selection: keep every intersecting sentence visible
  if (a < b) {
    const overlapping = sentences.filter((s) => s.start < b && s.end > a);
    if (overlapping.length === 0) {
      return [];
    }
    const merged: TextRange[] = [];
    for (const s of overlapping) {
      const last = merged[merged.length - 1];
      if (last && (s.start <= last.end || (a <= last.end && b >= s.start))) {
        last.end = Math.max(last.end, s.end);
      } else {
        merged.push({ start: s.start, end: s.end });
      }
    }
    return merged;
  }

  // Collapsed cursor: check which sentence contains the cursor
  for (const s of sentences) {
    if (a >= s.start && a <= s.end) {
      return [{ start: s.start, end: s.end }];
    }
  }

  // Cursor is in whitespace after a completed sentence (e.g. "Hello. |")
  // Return empty so the finished sentence dims while waiting for the next sentence.
  return [];
}
