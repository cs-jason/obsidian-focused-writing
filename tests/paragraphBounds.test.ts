import { describe, expect, it } from "vitest";
import { getParagraphLineRange } from "../src/editor/paragraphBounds";

function makeGetter(lines: string[]) {
  return (lineNum: number) => lines[lineNum - 1] ?? "";
}

describe("getParagraphLineRange", () => {
  it("expands across contiguous non-blank lines and stops at blank lines", () => {
    const lines = [
      "First paragraph line 1",
      "First paragraph line 2",
      "",
      "Second paragraph line 1",
      "Second paragraph line 2",
      "Second paragraph line 3",
      "",
      "Third paragraph",
    ];
    expect(getParagraphLineRange(makeGetter(lines), lines.length, 5, 5)).toEqual(
      { fromLine: 4, toLine: 6 },
    );
  });

  it("stops at headings, horizontal rules, and code fences", () => {
    const lines = [
      "# Heading",
      "Body line 1",
      "Body line 2",
      "---",
      "```ts",
      "const a = 1;",
      "const b = 2;",
      "```",
    ];

    expect(getParagraphLineRange(makeGetter(lines), lines.length, 2, 2)).toEqual(
      { fromLine: 2, toLine: 3 },
    );
    expect(getParagraphLineRange(makeGetter(lines), lines.length, 1, 1)).toEqual(
      { fromLine: 1, toLine: 1 },
    );
    expect(getParagraphLineRange(makeGetter(lines), lines.length, 6, 6)).toEqual(
      { fromLine: 6, toLine: 7 },
    );
  });

  it("handles blank lines and multi-paragraph selections", () => {
    const lines = [
      "Para 1a",
      "Para 1b",
      "",
      "Para 2a",
      "Para 2b",
    ];

    expect(getParagraphLineRange(makeGetter(lines), lines.length, 3, 3)).toEqual(
      { fromLine: 3, toLine: 3 },
    );
    expect(getParagraphLineRange(makeGetter(lines), lines.length, 2, 4)).toEqual(
      { fromLine: 1, toLine: 5 },
    );
  });
});
