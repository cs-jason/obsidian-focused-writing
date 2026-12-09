import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const FONT_FAMILIES = [
  {
    pkg: "@fontsource/ia-writer-mono",
    prefix: "ia-writer-mono",
    cssFamily: "iA Writer Mono",
  },
  {
    pkg: "@fontsource/ia-writer-duo",
    prefix: "ia-writer-duo",
    cssFamily: "iA Writer Duo",
  },
  {
    pkg: "@fontsource/ia-writer-quattro",
    prefix: "ia-writer-quattro",
    cssFamily: "iA Writer Quattro",
  },
];

const VARIANTS = [
  { weight: 400, style: "normal" },
  { weight: 400, style: "italic" },
  { weight: 700, style: "normal" },
  { weight: 700, style: "italic" },
];

const fontFaceBlocks = [
  "/* =============================================================================",
  "   BUNDLED iA WRITER FONTS (SIL Open Font License 1.1)",
  "   iA Writer Mono, iA Writer Duo, iA Writer Quattro (Copyright © 2018 Information Architects Inc.)",
  "   Based on IBM Plex Typeface (Copyright © 2017 IBM Corp.)",
  "   ============================================================================= */",
  "",
];

for (const family of FONT_FAMILIES) {
  for (const variant of VARIANTS) {
    const filename = `${family.prefix}-latin-${variant.weight}-${variant.style}.woff2`;
    const filePath = path.join("node_modules", family.pkg, "files", filename);
    const woff2Buffer = readFileSync(filePath);
    const base64 = woff2Buffer.toString("base64");

    fontFaceBlocks.push(
      `/* ${family.prefix}-latin-${variant.weight}-${variant.style} */`,
      "@font-face {",
      `\tfont-family: '${family.cssFamily}';`,
      `\tfont-style: ${variant.style};`,
      "\tfont-display: swap;",
      `\tfont-weight: ${variant.weight};`,
      `\tsrc: url("data:font/woff2;base64,${base64}") format("woff2");`,
      "}",
      "",
    );
  }
}

const mainCss = readFileSync(path.join("src", "styles", "main.css"), "utf8");
const output = `${fontFaceBlocks.join("\n")}\n${mainCss}`;
writeFileSync("styles.css", output, "utf8");

console.log(
  `Built styles.css (${(Buffer.byteLength(output, "utf8") / 1024).toFixed(1)} KiB)`,
);
