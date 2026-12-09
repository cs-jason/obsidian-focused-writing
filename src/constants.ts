import type { FontPreset } from "./types";

export const DEVICE_ENABLED_STORAGE_KEY = "focused-writing-device-enabled";
export const TYPING_IDLE_DELAY_MS = 1800;

export const CSS_CLASSES = {
  enabled: "focused-writing-enabled",
  typing: "focused-writing--typing",

  // Desktop chrome hiding
  hideRibbon: "focused-writing--hide-ribbon",
  hideTabs: "focused-writing--hide-tabs",
  hideStatusBar: "focused-writing--hide-status-bar",
  hideFileHeader: "focused-writing--hide-file-header",
  hideSideDockLeft: "focused-writing--hide-side-dock-left",
  hideSideDockRight: "focused-writing--hide-side-dock-right",
  revealHeaderOnHover: "focused-writing--reveal-header-on-hover",

  // Mobile chrome hiding
  mobileHideViewHeader: "focused-writing--mobile-hide-view-header",
  mobileHideNavbar: "focused-writing--mobile-hide-navbar",
  mobileHideToolbar: "focused-writing--mobile-hide-toolbar",

  // Shared & editor clutter hiding
  hideTitle: "focused-writing--hide-title",
  hideProperties: "focused-writing--hide-properties",
  hideGutters: "focused-writing--hide-gutters",
  hideBacklinks: "focused-writing--hide-backlinks",
  hideScrollbars: "focused-writing--hide-scrollbars",

  // Typography & layout (strictly gated)
  textScaling: "focused-writing--text-scaling",
  uniformText: "focused-writing--uniform-text",
  maxChars: "focused-writing--max-chars",
  typewriter: "focused-writing--typewriter",

  // iA Writer aesthetics
  accentCaret: "focused-writing--accent-caret",
  hangingSyntax: "focused-writing--hanging-syntax",
  muteSyntax: "focused-writing--mute-syntax",

  // Focus highlighting (strictly gated)
  focusSentence: "focused-writing--focus-sentence",
  focusParagraph: "focused-writing--focus-paragraph",
  smoothTransition: "focused-writing--smooth-transition",

  // CodeMirror decorations
  activeLine: "focused-writing-active-line",
  activeSentence: "focused-writing-active-sentence",
  activeParagraph: "focused-writing-active-paragraph",
  inactive: "focused-writing-inactive",

  // Style check decorations
  styleFiller: "focused-writing-style-filler",
  styleCliche: "focused-writing-style-cliche",
  styleRedundancy: "focused-writing-style-redundancy",
  styleRepeat: "focused-writing-style-repeat",
} as const;

export const CSS_VARS = {
  dimmedOpacity: "--focused-writing-dimmed-opacity",
  fontSize: "--focused-writing-font-size",
  fontFamily: "--focused-writing-font-family",
  lineHeight: "--focused-writing-line-height",
  paragraphSpacing: "--focused-writing-paragraph-spacing",
  maxChars: "--focused-writing-max-chars",
  paddingX: "--focused-writing-padding-x",
  typewriterOffset: "--focused-writing-typewriter-offset",
  bottomPadding: "--focused-writing-bottom-padding",
  caretColor: "--focused-writing-caret-color",
} as const;

export const FONT_PRESET_STACKS: Record<Exclude<FontPreset, "custom">, string> = {
  "ia-mono":
    "'iA Writer Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'Roboto Mono', monospace",
  "ia-duo":
    "'iA Writer Duo', 'iA Writer Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace",
  "ia-quattro":
    "'iA Writer Quattro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  "system-mono":
    "ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  serif:
    "'Charter', 'Georgia', 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif",
  sans: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
};

export const FONT_PRESET_LABELS: Record<FontPreset, string> = {
  "ia-mono": "iA Writer Mono (bundled)",
  "ia-duo": "iA Writer Duo (bundled)",
  "ia-quattro": "iA Writer Quattro (bundled)",
  "system-mono": "System Monospace",
  serif: "Editorial Serif",
  sans: "Clean Sans-Serif",
  custom: "Custom font family",
};

export const DEFAULT_IGNORED_ABBREVIATIONS: string[] = [
  "Mr.",
  "Mrs.",
  "Ms.",
  "Dr.",
  "Prof.",
  "Sr.",
  "Jr.",
  "St.",
  "vs.",
  "etc.",
  "e.g.",
  "i.e.",
  "Fig.",
  "No.",
  "Inc.",
  "Ltd.",
];
