const FRONTMATTER_RE = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const CJK_CHAR_RE =
  /[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/g;
const WORD_TOKEN_RE = /[\p{L}\p{N}]+(?:['’\-_][\p{L}\p{N}]+)*/gu;

export function stripYamlFrontmatter(markdown: string): string {
  return markdown.replace(FRONTMATTER_RE, "");
}

export function getFrontmatterLength(markdown: string): number {
  const match = FRONTMATTER_RE.exec(markdown);
  return match ? match[0].length : 0;
}

export function countWords(markdown: string): number {
  if (!markdown) return 0;
  const body = stripYamlFrontmatter(markdown);
  if (!body.trim()) return 0;

  let cjkCount = 0;
  const withoutCjk = body.replace(CJK_CHAR_RE, () => {
    cjkCount++;
    return " ";
  });

  const wordMatches = withoutCjk.match(WORD_TOKEN_RE);
  return cjkCount + (wordMatches ? wordMatches.length : 0);
}

export function estimateReadingMinutes(words: number, wpm: number): number {
  if (words <= 0) return 0;
  const safeWpm = Math.max(50, wpm);
  return Math.max(1, Math.ceil(words / safeWpm));
}
