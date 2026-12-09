import { describe, expect, it } from "vitest";
import { countWords, estimateReadingMinutes } from "../src/utils/wordCount";

describe("countWords", () => {
  it("returns 0 for empty or frontmatter-only notes", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   \n\t ")).toBe(0);
    expect(countWords("---\ntitle: Hello world\ntags: [one, two]\n---\n")).toBe(
      0,
    );
  });

  it("strips YAML frontmatter and counts Latin, hyphenated, and CJK words", () => {
    const md = [
      "---",
      "title: Ignored Header",
      "---",
      "",
      "Well-written prose doesn't waste words.",
      "中文测试",
    ].join("\n");

    // Well-written (1) prose (2) doesn't (3) waste (4) words (5) + 4 CJK chars = 9
    expect(countWords(md)).toBe(9);
  });
});

describe("estimateReadingMinutes", () => {
  it("estimates rounded-up reading minutes safely", () => {
    expect(estimateReadingMinutes(0, 200)).toBe(0);
    expect(estimateReadingMinutes(1, 200)).toBe(1);
    expect(estimateReadingMinutes(200, 200)).toBe(1);
    expect(estimateReadingMinutes(201, 200)).toBe(2);
  });
});
