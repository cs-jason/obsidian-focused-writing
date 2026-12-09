import type { StyleCheckSettings } from "../types";

export type StyleIssueCategory = "filler" | "cliche" | "redundancy" | "repeat";

export interface StyleIssue {
  from: number;
  to: number;
  category: StyleIssueCategory;
  label: string;
  matched: string;
}

const FILLER_PHRASES = [
  "as a matter of fact",
  "kind of",
  "sort of",
  "pretty much",
  "in fact",
  "a bit",
  "really",
  "very",
  "just",
  "actually",
  "basically",
  "literally",
  "seriously",
  "totally",
  "completely",
  "definitely",
  "certainly",
  "obviously",
  "clearly",
  "simply",
  "perhaps",
  "maybe",
  "somehow",
  "somewhat",
];

const CLICHE_PHRASES = [
  "at the end of the day",
  "think outside the box",
  "hit the ground running",
  "last but not least",
  "few and far between",
  "all things considered",
  "tip of the iceberg",
  "on the same page",
  "push the envelope",
  "low-hanging fruit",
  "low hanging fruit",
  "move the needle",
  "in the long run",
  "needless to say",
  "par for the course",
  "silver bullet",
  "game-changer",
  "game changer",
  "touch base",
  "circle back",
  "deep dive",
  "win-win",
];

const REDUNDANCY_PHRASES = [
  "due to the fact that",
  "at this point in time",
  "for the purpose of",
  "first and foremost",
  "each and every",
  "completely eliminate",
  "completely destroyed",
  "unexpected surprise",
  "basic fundamentals",
  "personal opinion",
  "advance planning",
  "in order to",
  "repeat again",
  "revert back",
  "future plans",
  "past history",
  "end result",
  "free gift",
  "true fact",
];

function escapeRegex(phrase: string): string {
  return phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}

function buildPhraseRegex(phrases: string[]): RegExp {
  const sorted = [...phrases].sort((a, b) => b.length - a.length);
  return new RegExp(`\\b(?:${sorted.map(escapeRegex).join("|")})\\b`, "gi");
}

const FILLER_RE = buildPhraseRegex(FILLER_PHRASES);
const CLICHE_RE = buildPhraseRegex(CLICHE_PHRASES);
const REDUNDANCY_RE = buildPhraseRegex(REDUNDANCY_PHRASES);
const REPEAT_RE = /\b([a-zA-Z]+)\s+\1\b/gi;

/**
 * Masks Markdown syntax, code blocks, URLs, and optional YAML frontmatter with spaces
 * so character offsets stay exact while preventing false positives inside markup.
 */
export function maskNonProseText(text: string): string {
  const chars = text.split("");

  const maskRange = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      if (chars[i] !== "\n" && chars[i] !== "\r") {
        chars[i] = "\uFFFC";
      }
    }
  };

  // Leading YAML frontmatter
  const fmMatch = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(text);
  if (fmMatch) {
    maskRange(0, fmMatch[0].length);
  }

  const patterns: RegExp[] = [
    // Fenced code blocks
    /^[ \t]{0,3}```[\s\S]*?^[ \t]{0,3}```[ \t]*$/gm,
    /^[ \t]{0,3}~~~[\s\S]*?^[ \t]{0,3}~~~[ \t]*$/gm,
    // Inline code
    /`[^`\n]+`/g,
    // Wikilinks / embeds
    /!?\[\[[^\]]+\]\]/g,
    // Markdown link destinations: [label](url) -> mask (url)
    /\]\([^)\n]+\)/g,
    // Bare URLs
    /https?:\/\/[^\s)>\]]+|www\.[^\s)>\]]+/gi,
    // Inline HTML tags
    /<[^>]+>/g,
  ];

  for (const baseRegex of patterns) {
    const regex = new RegExp(baseRegex.source, baseRegex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }
      const startOffset = match[0].startsWith("](")
        ? match.index + 1
        : match.index;
      maskRange(startOffset, match.index + match[0].length);
    }
  }

  return chars.join("");
}

function collectMatches(
  maskedText: string,
  baseRegex: RegExp,
  category: StyleIssueCategory,
  label: string,
  out: StyleIssue[],
): void {
  const regex = new RegExp(baseRegex.source, baseRegex.flags);
  let match: RegExpExecArray | null;
  while ((match = regex.exec(maskedText)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex++;
      continue;
    }
    out.push({
      from: match.index,
      to: match.index + match[0].length,
      category,
      label,
      matched: match[0],
    });
  }
}

export function findStyleIssues(
  text: string,
  options: StyleCheckSettings,
): StyleIssue[] {
  if (
    !text ||
    (!options.checkFillers &&
      !options.checkCliches &&
      !options.checkRedundancies &&
      !options.checkRepeatedWords)
  ) {
    return [];
  }

  const masked = maskNonProseText(text);
  const rawIssues: StyleIssue[] = [];

  if (options.checkRedundancies) {
    collectMatches(
      masked,
      REDUNDANCY_RE,
      "redundancy",
      "Redundant phrasing",
      rawIssues,
    );
  }
  if (options.checkCliches) {
    collectMatches(masked, CLICHE_RE, "cliche", "Cliché", rawIssues);
  }
  if (options.checkFillers) {
    collectMatches(
      masked,
      FILLER_RE,
      "filler",
      "Filler / weak qualifier",
      rawIssues,
    );
  }
  if (options.checkRepeatedWords) {
    collectMatches(
      masked,
      REPEAT_RE,
      "repeat",
      "Repeated consecutive word",
      rawIssues,
    );
  }

  // Sort by start offset, then longer span first, and drop overlapping matches
  rawIssues.sort(
    (a, b) => a.from - b.from || b.to - b.from - (a.to - a.from),
  );

  const nonOverlapping: StyleIssue[] = [];
  let cursor = -1;
  for (const issue of rawIssues) {
    if (issue.from < cursor) {
      continue;
    }
    nonOverlapping.push(issue);
    cursor = issue.to;
  }

  return nonOverlapping;
}
