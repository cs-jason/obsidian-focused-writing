import { describe, expect, it } from "vitest";
import { findStyleIssues } from "../src/editor/styleCheck";
import { DEFAULT_SETTINGS } from "../src/settings";

const ALL_ON = {
  ...DEFAULT_SETTINGS.styleCheck,
  enabled: true,
};

describe("findStyleIssues", () => {
  it("detects fillers, cliches, redundancies, and repeated words", () => {
    const text =
      "We really need to think outside the box in order to fix the the issue.";
    const issues = findStyleIssues(text, ALL_ON);

    expect(issues.map((i) => i.category)).toEqual([
      "filler",
      "cliche",
      "redundancy",
      "repeat",
    ]);
    expect(issues.map((i) => text.slice(i.from, i.to))).toEqual([
      "really",
      "think outside the box",
      "in order to",
      "the the",
    ]);
  });

  it("ignores YAML frontmatter, code blocks, inline code, URLs, and wikilinks", () => {
    const text = [
      "---",
      "note: really basically in order to",
      "---",
      "",
      "Check `really.just()` and [[At the end of the day]] and https://example.com/really.",
      "",
      "```js",
      "const just = 'really basically';",
      "```",
      "",
      "Only actually flag prose.",
    ].join("\n");

    const issues = findStyleIssues(text, ALL_ON);
    expect(issues.map((i) => i.matched)).toEqual(["actually"]);
  });

  it("respects disabled categories", () => {
    const text = "We really need to move the needle in order to win the the day.";
    const onlyRepeats = findStyleIssues(text, {
      enabled: true,
      checkFillers: false,
      checkCliches: false,
      checkRedundancies: false,
      checkRepeatedWords: true,
    });
    expect(onlyRepeats.map((i) => i.matched)).toEqual(["the the"]);
  });
});
