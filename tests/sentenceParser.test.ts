import { describe, expect, it } from "vitest";
import { DEFAULT_IGNORED_ABBREVIATIONS } from "../src/constants";
import {
  getActiveSentenceRanges,
  parseSentences,
} from "../src/editor/sentenceParser";

describe("parseSentences", () => {
  it("splits standard sentences cleanly", () => {
    const line = "First sentence. Second sentence! Third sentence?";
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "First sentence.",
      "Second sentence!",
      "Third sentence?",
    ]);
  });

  it("ignores decimals, version numbers, domains, URLs, and wikilinks", () => {
    const line =
      "Use v2.0.1 with 3.14 on example.com or https://docs.example.com/a.html and [[Note.md]]. Next sentence.";
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "Use v2.0.1 with 3.14 on example.com or https://docs.example.com/a.html and [[Note.md]].",
      "Next sentence.",
    ]);
  });

  it("ignores inline code and Markdown links", () => {
    const line =
      "Call `view.coordsAtPos()` or see [docs](https://a.b/c.md). Then write.";
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "Call `view.coordsAtPos()` or see [docs](https://a.b/c.md).",
      "Then write.",
    ]);
  });

  it("handles Markdown list markers, headings, and blockquotes without splitting on numbers", () => {
    const ordered = "1. First item sentence. Second sentence.";
    expect(
      parseSentences(ordered, DEFAULT_IGNORED_ABBREVIATIONS).map((s) =>
        ordered.slice(s.start, s.end),
      ),
    ).toEqual(["1. First item sentence.", "Second sentence."]);

    const quoted = "> 2. Quoted point. Follow-up.";
    expect(
      parseSentences(quoted, DEFAULT_IGNORED_ABBREVIATIONS).map((s) =>
        quoted.slice(s.start, s.end),
      ),
    ).toEqual(["> 2. Quoted point.", "Follow-up."]);
  });

  it("respects ignored abbreviations case-insensitively with word boundaries", () => {
    const line = "Dr. Smith met mr. Jones (e.g. on Monday). Next sentence.";
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "Dr. Smith met mr. Jones (e.g. on Monday).",
      "Next sentence.",
    ]);

    const boundaryLine = "We went to the bar. Then home.";
    expect(
      parseSentences(boundaryLine, ["Dr."]).map((s) =>
        boundaryLine.slice(s.start, s.end),
      ),
    ).toEqual(["We went to the bar.", "Then home."]);
  });

  it("protects ellipses and keeps closing quotes/parens/emphasis attached", () => {
    const line = 'Wait... really? "Yes!" she said. **Done.**';
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "Wait... really?",
      '"Yes!"',
      "she said.",
      "**Done.**",
    ]);
  });

  it("splits CJK sentences without requiring spaces", () => {
    const line = "第一句话。第二句话！第三句？";
    const sentences = parseSentences(line, DEFAULT_IGNORED_ABBREVIATIONS);
    expect(sentences.map((s) => line.slice(s.start, s.end))).toEqual([
      "第一句话。",
      "第二句话！",
      "第三句？",
    ]);
  });
});

describe("getActiveSentenceRanges", () => {
  it("highlights the sentence containing a collapsed cursor", () => {
    const line = "First sentence. Second sentence.";
    const active = getActiveSentenceRanges(
      line,
      20,
      20,
      DEFAULT_IGNORED_ABBREVIATIONS,
    );
    expect(active.map((r) => line.slice(r.start, r.end))).toEqual([
      "Second sentence.",
    ]);
  });

  it("keeps sentence active right after period, but dims after trailing whitespace", () => {
    const noSpace = "Hello.";
    expect(getActiveSentenceRanges(noSpace, 6, 6, [])).toEqual([
      { start: 0, end: 6 },
    ]);

    const withSpace = "Hello. ";
    expect(getActiveSentenceRanges(withSpace, 7, 7, [])).toEqual([]);
  });

  it("keeps all overlapping sentences highlighted for multi-sentence selections", () => {
    const line = "One. Two. Three.";
    const ranges = getActiveSentenceRanges(line, 2, 12, []);
    expect(ranges).toHaveLength(1);
    expect(line.slice(ranges[0].start, ranges[0].end)).toBe("One. Two. Three.");
  });
});
