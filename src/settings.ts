import {
  DEFAULT_IGNORED_ABBREVIATIONS,
  FONT_PRESET_STACKS,
} from "./constants";
import type {
  ActiveDeviceProfile,
  DesktopUiSettings,
  EditorClutterSettings,
  FocusHighlightSettings,
  FocusScope,
  FocusedWritingSettings,
  FontPreset,
  MobileUiSettings,
  StyleCheckSettings,
  TypewriterProfile,
  TypographyProfile,
  WordCounterSettings,
} from "./types";

export const CURRENT_SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS: FocusedWritingSettings = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  enabled: false,
  rememberStatePerDevice: true,
  desktop: {
    ui: {
      hideRibbon: true,
      hideTabs: true,
      hideStatusBar: true,
      hideFileHeader: true,
      hideTitle: true,
      hideSideDockLeft: true,
      hideSideDockRight: true,
      fullScreen: false,
      revealHeaderOnHover: true,
    },
    typography: {
      enabled: true,
      fontPreset: "ia-mono",
      customFontFamily: "",
      fontSize: 22,
      lineHeight: 1.7,
      paragraphSpacing: 0.5,
      uniformTextSize: true,
      maxCharsEnabled: true,
      maxChars: 72,
      horizontalPadding: 24,
    },
    typewriter: {
      enabled: true,
      offset: 0.4,
    },
  },
  mobile: {
    ui: {
      hideViewHeader: true,
      hideNavbar: true,
      hideMobileToolbar: false,
      hideTitle: true,
      showFloatingExitPill: true,
      autoFadeOnTyping: true,
    },
    typography: {
      enabled: true,
      fontPreset: "ia-mono",
      customFontFamily: "",
      fontSize: 17,
      lineHeight: 1.65,
      paragraphSpacing: 0.45,
      uniformTextSize: true,
      maxCharsEnabled: true,
      maxChars: 64,
      horizontalPadding: 20,
    },
    typewriter: {
      enabled: true,
      offset: 0.32,
    },
  },
  focus: {
    scope: "sentence",
    dimmedOpacity: 0.25,
    smoothTransition: true,
    ignoredAbbreviations: [...DEFAULT_IGNORED_ABBREVIATIONS],
  },
  editor: {
    useSourceMode: true,
    hideProperties: true,
    hideGutters: true,
    hideBacklinks: true,
    hideScrollbars: true,
    hangingMarkdownSyntax: true,
    muteMarkdownSyntax: true,
    accentCaret: true,
    accentCaretColor: "#00b3ff",
  },
  wordCounter: {
    enabled: true,
    showReadingTime: true,
    showSessionWords: true,
    wordsPerMinute: 200,
    fadeWhileTyping: true,
  },
  styleCheck: {
    enabled: false,
    checkFillers: true,
    checkCliches: true,
    checkRedundancies: true,
    checkRepeatedWords: true,
  },
};

export function cloneDefaultSettings(): FocusedWritingSettings {
  return {
    schemaVersion: DEFAULT_SETTINGS.schemaVersion,
    enabled: DEFAULT_SETTINGS.enabled,
    rememberStatePerDevice: DEFAULT_SETTINGS.rememberStatePerDevice,
    desktop: {
      ui: { ...DEFAULT_SETTINGS.desktop.ui },
      typography: { ...DEFAULT_SETTINGS.desktop.typography },
      typewriter: { ...DEFAULT_SETTINGS.desktop.typewriter },
    },
    mobile: {
      ui: { ...DEFAULT_SETTINGS.mobile.ui },
      typography: { ...DEFAULT_SETTINGS.mobile.typography },
      typewriter: { ...DEFAULT_SETTINGS.mobile.typewriter },
    },
    focus: {
      ...DEFAULT_SETTINGS.focus,
      ignoredAbbreviations: [...DEFAULT_SETTINGS.focus.ignoredAbbreviations],
    },
    editor: { ...DEFAULT_SETTINGS.editor },
    wordCounter: { ...DEFAULT_SETTINGS.wordCounter },
    styleCheck: { ...DEFAULT_SETTINGS.styleCheck },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

const VALID_FONT_PRESETS = new Set<FontPreset>([
  "ia-mono",
  "ia-duo",
  "ia-quattro",
  "system-mono",
  "serif",
  "sans",
  "custom",
]);

function asFontPreset(value: unknown, fallback: FontPreset): FontPreset {
  if (typeof value === "string" && VALID_FONT_PRESETS.has(value as FontPreset)) {
    return value as FontPreset;
  }
  return fallback;
}

const VALID_FOCUS_SCOPES = new Set<FocusScope>(["off", "sentence", "paragraph"]);

function asFocusScope(value: unknown, fallback: FocusScope): FocusScope {
  if (
    typeof value === "string" &&
    VALID_FOCUS_SCOPES.has(value as FocusScope)
  ) {
    return value as FocusScope;
  }
  return fallback;
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  // Reject unsafe CSS injection tokens
  if (/[;{}]/.test(trimmed)) return fallback;
  return trimmed;
}

function mergeTypography(
  raw: unknown,
  defaults: TypographyProfile,
): TypographyProfile {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    enabled: asBoolean(raw.enabled, defaults.enabled),
    fontPreset: asFontPreset(raw.fontPreset, defaults.fontPreset),
    customFontFamily: asString(
      raw.customFontFamily,
      defaults.customFontFamily,
    ).trim(),
    fontSize: Math.round(clampNumber(raw.fontSize, defaults.fontSize, 12, 72)),
    lineHeight: Number(
      clampNumber(raw.lineHeight, defaults.lineHeight, 1.1, 2.6).toFixed(2),
    ),
    paragraphSpacing: Number(
      clampNumber(
        raw.paragraphSpacing,
        defaults.paragraphSpacing,
        0,
        2.5,
      ).toFixed(2),
    ),
    uniformTextSize: asBoolean(raw.uniformTextSize, defaults.uniformTextSize),
    maxCharsEnabled: asBoolean(raw.maxCharsEnabled, defaults.maxCharsEnabled),
    maxChars: Math.round(clampNumber(raw.maxChars, defaults.maxChars, 30, 160)),
    horizontalPadding: Math.round(
      clampNumber(raw.horizontalPadding, defaults.horizontalPadding, 0, 120),
    ),
  };
}

function mergeTypewriter(
  raw: unknown,
  defaults: TypewriterProfile,
): TypewriterProfile {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    enabled: asBoolean(raw.enabled, defaults.enabled),
    offset: Number(clampNumber(raw.offset, defaults.offset, 0, 1).toFixed(2)),
  };
}

function mergeDesktopUi(
  raw: unknown,
  defaults: DesktopUiSettings,
): DesktopUiSettings {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    hideRibbon: asBoolean(raw.hideRibbon, defaults.hideRibbon),
    hideTabs: asBoolean(raw.hideTabs, defaults.hideTabs),
    hideStatusBar: asBoolean(raw.hideStatusBar, defaults.hideStatusBar),
    hideFileHeader: asBoolean(raw.hideFileHeader, defaults.hideFileHeader),
    hideTitle: asBoolean(raw.hideTitle, defaults.hideTitle),
    hideSideDockLeft: asBoolean(
      raw.hideSideDockLeft,
      defaults.hideSideDockLeft,
    ),
    hideSideDockRight: asBoolean(
      raw.hideSideDockRight,
      defaults.hideSideDockRight,
    ),
    fullScreen: asBoolean(raw.fullScreen, defaults.fullScreen),
    revealHeaderOnHover: asBoolean(
      raw.revealHeaderOnHover,
      defaults.revealHeaderOnHover,
    ),
  };
}

function mergeMobileUi(
  raw: unknown,
  defaults: MobileUiSettings,
): MobileUiSettings {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    hideViewHeader: asBoolean(raw.hideViewHeader, defaults.hideViewHeader),
    hideNavbar: asBoolean(raw.hideNavbar, defaults.hideNavbar),
    hideMobileToolbar: asBoolean(
      raw.hideMobileToolbar,
      defaults.hideMobileToolbar,
    ),
    hideTitle: asBoolean(raw.hideTitle, defaults.hideTitle),
    showFloatingExitPill: asBoolean(
      raw.showFloatingExitPill,
      defaults.showFloatingExitPill,
    ),
    autoFadeOnTyping: asBoolean(
      raw.autoFadeOnTyping,
      defaults.autoFadeOnTyping,
    ),
  };
}

function mergeFocusSettings(
  raw: unknown,
  defaults: FocusHighlightSettings,
): FocusHighlightSettings {
  if (!isRecord(raw)) {
    return {
      ...defaults,
      ignoredAbbreviations: [...defaults.ignoredAbbreviations],
    };
  }
  const abbreviations = Array.isArray(raw.ignoredAbbreviations)
    ? raw.ignoredAbbreviations
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [...defaults.ignoredAbbreviations];

  return {
    scope: asFocusScope(raw.scope, defaults.scope),
    dimmedOpacity: Number(
      clampNumber(raw.dimmedOpacity, defaults.dimmedOpacity, 0, 1).toFixed(2),
    ),
    smoothTransition: asBoolean(
      raw.smoothTransition,
      defaults.smoothTransition,
    ),
    ignoredAbbreviations: abbreviations,
  };
}

function mergeEditorSettings(
  raw: unknown,
  defaults: EditorClutterSettings,
): EditorClutterSettings {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    useSourceMode: asBoolean(raw.useSourceMode, defaults.useSourceMode),
    hideProperties: asBoolean(raw.hideProperties, defaults.hideProperties),
    hideGutters: asBoolean(raw.hideGutters, defaults.hideGutters),
    hideBacklinks: asBoolean(raw.hideBacklinks, defaults.hideBacklinks),
    hideScrollbars: asBoolean(raw.hideScrollbars, defaults.hideScrollbars),
    hangingMarkdownSyntax: asBoolean(
      raw.hangingMarkdownSyntax,
      defaults.hangingMarkdownSyntax,
    ),
    muteMarkdownSyntax: asBoolean(
      raw.muteMarkdownSyntax,
      defaults.muteMarkdownSyntax,
    ),
    accentCaret: asBoolean(raw.accentCaret, defaults.accentCaret),
    accentCaretColor: sanitizeColor(
      raw.accentCaretColor,
      defaults.accentCaretColor,
    ),
  };
}

function mergeWordCounter(
  raw: unknown,
  defaults: WordCounterSettings,
): WordCounterSettings {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    enabled: asBoolean(raw.enabled, defaults.enabled),
    showReadingTime: asBoolean(raw.showReadingTime, defaults.showReadingTime),
    showSessionWords: asBoolean(
      raw.showSessionWords,
      defaults.showSessionWords,
    ),
    wordsPerMinute: Math.round(
      clampNumber(raw.wordsPerMinute, defaults.wordsPerMinute, 50, 1000),
    ),
    fadeWhileTyping: asBoolean(raw.fadeWhileTyping, defaults.fadeWhileTyping),
  };
}

function mergeStyleCheck(
  raw: unknown,
  defaults: StyleCheckSettings,
): StyleCheckSettings {
  if (!isRecord(raw)) {
    return { ...defaults };
  }
  return {
    enabled: asBoolean(raw.enabled, defaults.enabled),
    checkFillers: asBoolean(raw.checkFillers, defaults.checkFillers),
    checkCliches: asBoolean(raw.checkCliches, defaults.checkCliches),
    checkRedundancies: asBoolean(
      raw.checkRedundancies,
      defaults.checkRedundancies,
    ),
    checkRepeatedWords: asBoolean(
      raw.checkRepeatedWords,
      defaults.checkRepeatedWords,
    ),
  };
}

function isLegacyV1Settings(raw: Record<string, unknown>): boolean {
  const schema = raw.schemaVersion;
  if (typeof schema === "number" && schema >= CURRENT_SCHEMA_VERSION) {
    return false;
  }
  return (
    "ui" in raw ||
    "typewriter" in raw ||
    "sentenceFade" in raw ||
    "textScaling" in raw ||
    "maxChars" in raw
  );
}

function mapLegacyFontFamily(fontFamily: unknown): {
  fontPreset: FontPreset;
  customFontFamily: string;
} {
  if (typeof fontFamily !== "string") {
    return { fontPreset: "ia-mono", customFontFamily: "" };
  }
  const trimmed = fontFamily.trim();
  if (!trimmed) {
    return { fontPreset: "ia-mono", customFontFamily: "" };
  }
  const normalized = trimmed.toLowerCase();
  if (normalized === "ia writer mono") {
    return { fontPreset: "ia-mono", customFontFamily: "" };
  }
  if (normalized === "ia writer duo") {
    return { fontPreset: "ia-duo", customFontFamily: "" };
  }
  if (normalized === "ia writer quattro") {
    return { fontPreset: "ia-quattro", customFontFamily: "" };
  }
  return { fontPreset: "custom", customFontFamily: trimmed };
}

function migrateLegacyV1(
  raw: Record<string, unknown>,
  defaults: FocusedWritingSettings,
): FocusedWritingSettings {
  const legacyUi = isRecord(raw.ui) ? raw.ui : {};
  const legacyTypewriter = isRecord(raw.typewriter) ? raw.typewriter : {};
  const legacySentenceFade = isRecord(raw.sentenceFade) ? raw.sentenceFade : {};
  const legacyTextScaling = isRecord(raw.textScaling) ? raw.textScaling : {};
  const legacyMaxChars = isRecord(raw.maxChars) ? raw.maxChars : {};
  const legacyEditor = isRecord(raw.editor) ? raw.editor : {};

  const fontMapped = mapLegacyFontFamily(legacyTextScaling.fontFamily);
  const sentenceFadeEnabled = asBoolean(legacySentenceFade.enabled, true);

  return {
    ...defaults,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    enabled: asBoolean(raw.enabled, defaults.enabled),
    desktop: {
      ui: mergeDesktopUi(legacyUi, defaults.desktop.ui),
      typography: mergeTypography(
        {
          enabled: legacyTextScaling.enabled,
          fontPreset: fontMapped.fontPreset,
          customFontFamily: fontMapped.customFontFamily,
          fontSize: legacyTextScaling.fontSize,
          uniformTextSize: legacyTextScaling.uniformTextSize,
          maxChars: legacyMaxChars.maxChars,
        },
        defaults.desktop.typography,
      ),
      typewriter: mergeTypewriter(
        legacyTypewriter,
        defaults.desktop.typewriter,
      ),
    },
    mobile: {
      ui: mergeMobileUi(
        {
          hideTitle: legacyUi.hideTitle,
        },
        defaults.mobile.ui,
      ),
      typography: { ...defaults.mobile.typography },
      typewriter: { ...defaults.mobile.typewriter },
    },
    focus: mergeFocusSettings(
      {
        scope: sentenceFadeEnabled ? "sentence" : "off",
        dimmedOpacity: legacySentenceFade.opacity,
      },
      defaults.focus,
    ),
    editor: mergeEditorSettings(legacyEditor, defaults.editor),
  };
}

export function migrateAndMergeSettings(raw: unknown): FocusedWritingSettings {
  const defaults = cloneDefaultSettings();
  if (!isRecord(raw)) {
    return defaults;
  }

  if (isLegacyV1Settings(raw)) {
    return migrateLegacyV1(raw, defaults);
  }

  const rawDesktop = isRecord(raw.desktop) ? raw.desktop : {};
  const rawMobile = isRecord(raw.mobile) ? raw.mobile : {};

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    enabled: asBoolean(raw.enabled, defaults.enabled),
    rememberStatePerDevice: asBoolean(
      raw.rememberStatePerDevice,
      defaults.rememberStatePerDevice,
    ),
    desktop: {
      ui: mergeDesktopUi(rawDesktop.ui, defaults.desktop.ui),
      typography: mergeTypography(
        rawDesktop.typography,
        defaults.desktop.typography,
      ),
      typewriter: mergeTypewriter(
        rawDesktop.typewriter,
        defaults.desktop.typewriter,
      ),
    },
    mobile: {
      ui: mergeMobileUi(rawMobile.ui, defaults.mobile.ui),
      typography: mergeTypography(
        rawMobile.typography,
        defaults.mobile.typography,
      ),
      typewriter: mergeTypewriter(
        rawMobile.typewriter,
        defaults.mobile.typewriter,
      ),
    },
    focus: mergeFocusSettings(raw.focus, defaults.focus),
    editor: mergeEditorSettings(raw.editor, defaults.editor),
    wordCounter: mergeWordCounter(raw.wordCounter, defaults.wordCounter),
    styleCheck: mergeStyleCheck(raw.styleCheck, defaults.styleCheck),
  };
}

export function resolveFontFamily(typography: TypographyProfile): string {
  if (typography.fontPreset === "custom") {
    const custom = typography.customFontFamily.trim();
    if (custom && !/[;{}]/.test(custom)) {
      return custom;
    }
    return FONT_PRESET_STACKS["ia-mono"];
  }
  return FONT_PRESET_STACKS[typography.fontPreset];
}

export function getProfileForPlatform(
  settings: FocusedWritingSettings,
  isMobile: boolean,
): ActiveDeviceProfile {
  return isMobile ? settings.mobile : settings.desktop;
}
