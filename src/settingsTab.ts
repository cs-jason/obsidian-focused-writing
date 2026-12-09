import {
  Notice,
  Platform,
  PluginSettingTab,
  type App,
  type SettingDefinitionGroup,
  type SettingDefinitionItem,
} from "obsidian";
import { FONT_PRESET_LABELS } from "./constants";
import type FocusedWritingPlugin from "./main";
import { cloneDefaultSettings } from "./settings";
import type {
  FontPreset,
  PlatformProfileKey,
  TypographyProfile,
  TypewriterProfile,
} from "./types";

type SettingKey =
  | "enabled"
  | "rememberStatePerDevice"
  | "desktop.ui.hideRibbon"
  | "desktop.ui.hideTabs"
  | "desktop.ui.hideStatusBar"
  | "desktop.ui.hideFileHeader"
  | "desktop.ui.revealHeaderOnHover"
  | "desktop.ui.hideTitle"
  | "desktop.ui.hideSideDockLeft"
  | "desktop.ui.hideSideDockRight"
  | "desktop.ui.fullScreen"
  | "mobile.ui.hideViewHeader"
  | "mobile.ui.hideNavbar"
  | "mobile.ui.hideMobileToolbar"
  | "mobile.ui.hideTitle"
  | "mobile.ui.showFloatingExitPill"
  | "mobile.ui.autoFadeOnTyping"
  | "desktop.typography.enabled"
  | "desktop.typography.fontPreset"
  | "desktop.typography.customFontFamily"
  | "desktop.typography.fontSize"
  | "desktop.typography.lineHeight"
  | "desktop.typography.paragraphSpacing"
  | "desktop.typography.uniformTextSize"
  | "desktop.typography.maxCharsEnabled"
  | "desktop.typography.maxChars"
  | "desktop.typography.horizontalPadding"
  | "desktop.typewriter.enabled"
  | "desktop.typewriter.offset"
  | "mobile.typography.enabled"
  | "mobile.typography.fontPreset"
  | "mobile.typography.customFontFamily"
  | "mobile.typography.fontSize"
  | "mobile.typography.lineHeight"
  | "mobile.typography.paragraphSpacing"
  | "mobile.typography.uniformTextSize"
  | "mobile.typography.maxCharsEnabled"
  | "mobile.typography.maxChars"
  | "mobile.typography.horizontalPadding"
  | "mobile.typewriter.enabled"
  | "mobile.typewriter.offset"
  | "focus.scope"
  | "focus.dimmedOpacity"
  | "focus.smoothTransition"
  | "focus.ignoredAbbreviations"
  | "editor.useSourceMode"
  | "editor.hideProperties"
  | "editor.hideGutters"
  | "editor.hideBacklinks"
  | "editor.hideScrollbars"
  | "editor.accentCaret"
  | "editor.accentCaretColor"
  | "editor.muteMarkdownSyntax"
  | "editor.hangingMarkdownSyntax"
  | "wordCounter.enabled"
  | "wordCounter.showReadingTime"
  | "wordCounter.showSessionWords"
  | "wordCounter.wordsPerMinute"
  | "wordCounter.fadeWhileTyping"
  | "styleCheck.enabled"
  | "styleCheck.checkFillers"
  | "styleCheck.checkCliches"
  | "styleCheck.checkRedundancies"
  | "styleCheck.checkRepeatedWords";

const FONT_PRESET_OPTIONS: Record<string, string> = Object.fromEntries(
  (Object.keys(FONT_PRESET_LABELS) as FontPreset[]).map((key) => [
    key,
    FONT_PRESET_LABELS[key],
  ]),
);

const VISIBILITY_CONTROLLING_KEYS = new Set<string>([
  "desktop.ui.hideTabs",
  "desktop.ui.hideFileHeader",
  "mobile.ui.showFloatingExitPill",
  "desktop.typography.enabled",
  "desktop.typography.fontPreset",
  "desktop.typography.maxCharsEnabled",
  "desktop.typewriter.enabled",
  "mobile.typography.enabled",
  "mobile.typography.fontPreset",
  "mobile.typography.maxCharsEnabled",
  "mobile.typewriter.enabled",
  "editor.accentCaret",
  "wordCounter.enabled",
  "styleCheck.enabled",
]);

const WORKSPACE_UPDATE_KEYS = new Set<string>([
  "mobile.ui.hideMobileToolbar",
  "desktop.typography.enabled",
  "desktop.typography.fontPreset",
  "desktop.typography.customFontFamily",
  "desktop.typography.uniformTextSize",
  "desktop.typography.maxCharsEnabled",
  "desktop.typewriter.enabled",
  "mobile.typography.enabled",
  "mobile.typography.fontPreset",
  "mobile.typography.customFontFamily",
  "mobile.typography.uniformTextSize",
  "mobile.typography.maxCharsEnabled",
  "mobile.typewriter.enabled",
  "focus.scope",
  "focus.ignoredAbbreviations",
  "styleCheck.enabled",
  "styleCheck.checkFillers",
  "styleCheck.checkCliches",
  "styleCheck.checkRedundancies",
  "styleCheck.checkRepeatedWords",
]);

export class FocusedWritingSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: FocusedWritingPlugin,
  ) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem<SettingKey>[] {
    const isMobileDevice = Platform.isMobile;
    const settings = this.plugin.settings;

    return [
      {
        type: "group",
        items: [
          {
            name: "Enable focused writing",
            desc: "Toggle distraction-free writing mode on this device.",
            control: { type: "toggle", key: "enabled" },
          },
          {
            name: "Remember active state per device",
            desc: "Keep focused mode toggled independently on desktop and mobile when syncing your vault.",
            control: { type: "toggle", key: "rememberStatePerDevice" },
          },
        ],
      },
      {
        type: "group",
        heading: "Platform profiles",
        items: [
          {
            type: "page",
            name: "Desktop profile",
            desc: isMobileDevice
              ? "Configure desktop chrome, typography, and typewriter layout."
              : "Active on this device — configure desktop chrome, typography, and typewriter layout.",
            items: [
              this.buildDesktopInterfaceGroup(),
              ...this.buildTypographyAndTypewriterGroups("desktop"),
              this.buildProfileResetGroup("desktop"),
            ],
          },
          {
            type: "page",
            name: "Mobile profile",
            desc: isMobileDevice
              ? "Active on this device — configure phone/tablet chrome, typography, and typewriter layout."
              : "Configure phone/tablet chrome, typography, and typewriter layout.",
            items: [
              this.buildMobileInterfaceGroup(),
              ...this.buildTypographyAndTypewriterGroups("mobile"),
              this.buildProfileResetGroup("mobile"),
            ],
          },
        ],
      },
      {
        type: "group",
        heading: "Focus highlighting",
        items: [
          {
            name: "Focus scope",
            desc: "Choose what stays highlighted while the rest of the note dims.",
            control: {
              type: "dropdown",
              key: "focus.scope",
              options: {
                sentence: "Sentence",
                paragraph: "Paragraph",
                off: "Off",
              },
            },
          },
          {
            name: "Inactive text opacity",
            desc: "Percentage opacity of dimmed text outside the active sentence or paragraph.",
            control: {
              type: "slider",
              key: "focus.dimmedOpacity",
              min: 5,
              max: 100,
              step: 5,
            },
          },
          {
            name: "Smooth opacity transition",
            desc: "Animate opacity changes smoothly when moving between sentences or paragraphs.",
            control: { type: "toggle", key: "focus.smoothTransition" },
          },
          {
            name: "Ignored abbreviations",
            desc: "Comma-separated abbreviations that do not end a sentence (e.g., Mr., Dr., e.g., i.e.).",
            control: {
              type: "text",
              key: "focus.ignoredAbbreviations",
              placeholder: "Mr., Mrs., Dr., e.g., i.e.",
            },
          },
        ],
      },
      {
        type: "group",
        heading: "Editor & iA Writer polish",
        items: [
          {
            name: "Switch to source mode",
            desc: "Automatically use Markdown source mode while focused and restore your previous view mode on exit.",
            control: { type: "toggle", key: "editor.useSourceMode" },
          },
          {
            name: "Hide YAML properties",
            desc: "Hide the note frontmatter/properties box while focused.",
            control: { type: "toggle", key: "editor.hideProperties" },
          },
          {
            name: "Hide editor gutters",
            desc: "Hide line numbers and fold arrows while focused.",
            control: { type: "toggle", key: "editor.hideGutters" },
          },
          {
            name: "Hide embedded backlinks",
            desc: "Hide the in-note backlinks footer while focused.",
            control: { type: "toggle", key: "editor.hideBacklinks" },
          },
          {
            name: "Hide scrollbars",
            desc: "Hide editor scrollbars while preserving scroll gestures.",
            control: { type: "toggle", key: "editor.hideScrollbars" },
          },
          {
            name: "Accent cursor color",
            desc: "Use an iA Writer-style accent insertion cursor.",
            control: { type: "toggle", key: "editor.accentCaret" },
          },
          {
            name: "Cursor color",
            desc: "Hex or CSS color for the accent cursor.",
            visible: () => settings.editor.accentCaret,
            control: {
              type: "text",
              key: "editor.accentCaretColor",
              placeholder: "#00b3ff",
              validate: (value) => {
                const trimmed = value.trim();
                if (!trimmed || /[;{}]/.test(trimmed)) {
                  return "Enter a valid CSS color without semicolons or braces.";
                }
              },
            },
          },
          {
            name: "Mute Markdown syntax",
            desc: "Soften #, **, and link punctuation tokens for calmer prose.",
            control: { type: "toggle", key: "editor.muteMarkdownSyntax" },
          },
          {
            name: "Hanging Markdown syntax",
            desc: "Outdent heading hashes into the left margin on wide screens.",
            control: { type: "toggle", key: "editor.hangingMarkdownSyntax" },
          },
        ],
      },
      {
        type: "group",
        heading: "Word counter",
        items: [
          {
            name: "Show floating word counter",
            desc: "Display a minimal corner counter while focused.",
            control: { type: "toggle", key: "wordCounter.enabled" },
          },
          {
            name: "Show reading time",
            desc: "Include estimated reading time alongside word count.",
            visible: () => settings.wordCounter.enabled,
            control: { type: "toggle", key: "wordCounter.showReadingTime" },
          },
          {
            name: "Show session words",
            desc: "Include words added since entering focused writing.",
            visible: () => settings.wordCounter.enabled,
            control: { type: "toggle", key: "wordCounter.showSessionWords" },
          },
          {
            name: "Reading speed (WPM)",
            desc: "Words per minute used to estimate reading time.",
            visible: () => settings.wordCounter.enabled,
            control: {
              type: "slider",
              key: "wordCounter.wordsPerMinute",
              min: 100,
              max: 400,
              step: 25,
            },
          },
          {
            name: "Fade counter while typing",
            desc: "Fade the word counter out while typing and show it on pause.",
            visible: () => settings.wordCounter.enabled,
            control: { type: "toggle", key: "wordCounter.fadeWhileTyping" },
          },
        ],
      },
      {
        type: "group",
        heading: "Style check",
        items: [
          {
            name: "Highlight style issues",
            desc: "Subtly underline filler words, clichés, redundancies, and repeated words offline.",
            control: { type: "toggle", key: "styleCheck.enabled" },
          },
          {
            name: "Filler words & hedges",
            desc: "Flag qualifiers like really, just, actually, basically.",
            visible: () => settings.styleCheck.enabled,
            control: { type: "toggle", key: "styleCheck.checkFillers" },
          },
          {
            name: "Clichés",
            desc: "Flag common overused phrases.",
            visible: () => settings.styleCheck.enabled,
            control: { type: "toggle", key: "styleCheck.checkCliches" },
          },
          {
            name: "Redundant phrases",
            desc: "Flag wordy phrases like in order to or past history.",
            visible: () => settings.styleCheck.enabled,
            control: { type: "toggle", key: "styleCheck.checkRedundancies" },
          },
          {
            name: "Repeated consecutive words",
            desc: "Flag accidental duplicates like 'the the'.",
            visible: () => settings.styleCheck.enabled,
            control: { type: "toggle", key: "styleCheck.checkRepeatedWords" },
          },
        ],
      },
      {
        type: "group",
        heading: "Reset",
        items: [
          {
            name: "Reset all settings",
            desc: "Restore all desktop, mobile, focus, and editor preferences.",
            render: (setting) => {
              setting.addButton((btn) =>
                btn
                  .setButtonText("Reset everything")
                  .setDestructive()
                  .onClick(() => {
                    void this.resetAllSettings();
                  }),
              );
            },
          },
        ],
      },
    ];
  }

  getControlValue(key: string): unknown {
    const settings = this.plugin.settings;
    const manager = this.plugin.focusManager;

    switch (key as SettingKey) {
      case "enabled":
        return manager ? manager.isEnabled : settings.enabled;
      case "rememberStatePerDevice":
        return settings.rememberStatePerDevice;

      // Desktop UI
      case "desktop.ui.hideRibbon":
        return settings.desktop.ui.hideRibbon;
      case "desktop.ui.hideTabs":
        return settings.desktop.ui.hideTabs;
      case "desktop.ui.hideStatusBar":
        return settings.desktop.ui.hideStatusBar;
      case "desktop.ui.hideFileHeader":
        return settings.desktop.ui.hideFileHeader;
      case "desktop.ui.revealHeaderOnHover":
        return settings.desktop.ui.revealHeaderOnHover;
      case "desktop.ui.hideTitle":
        return settings.desktop.ui.hideTitle;
      case "desktop.ui.hideSideDockLeft":
        return settings.desktop.ui.hideSideDockLeft;
      case "desktop.ui.hideSideDockRight":
        return settings.desktop.ui.hideSideDockRight;
      case "desktop.ui.fullScreen":
        return settings.desktop.ui.fullScreen;

      // Mobile UI
      case "mobile.ui.hideViewHeader":
        return settings.mobile.ui.hideViewHeader;
      case "mobile.ui.hideNavbar":
        return settings.mobile.ui.hideNavbar;
      case "mobile.ui.hideMobileToolbar":
        return settings.mobile.ui.hideMobileToolbar;
      case "mobile.ui.hideTitle":
        return settings.mobile.ui.hideTitle;
      case "mobile.ui.showFloatingExitPill":
        return settings.mobile.ui.showFloatingExitPill;
      case "mobile.ui.autoFadeOnTyping":
        return settings.mobile.ui.autoFadeOnTyping;

      // Focus
      case "focus.scope":
        return settings.focus.scope;
      case "focus.dimmedOpacity":
        return Math.round(settings.focus.dimmedOpacity * 100);
      case "focus.smoothTransition":
        return settings.focus.smoothTransition;
      case "focus.ignoredAbbreviations":
        return settings.focus.ignoredAbbreviations.join(", ");

      // Editor
      case "editor.useSourceMode":
        return settings.editor.useSourceMode;
      case "editor.hideProperties":
        return settings.editor.hideProperties;
      case "editor.hideGutters":
        return settings.editor.hideGutters;
      case "editor.hideBacklinks":
        return settings.editor.hideBacklinks;
      case "editor.hideScrollbars":
        return settings.editor.hideScrollbars;
      case "editor.accentCaret":
        return settings.editor.accentCaret;
      case "editor.accentCaretColor":
        return settings.editor.accentCaretColor;
      case "editor.muteMarkdownSyntax":
        return settings.editor.muteMarkdownSyntax;
      case "editor.hangingMarkdownSyntax":
        return settings.editor.hangingMarkdownSyntax;

      // Word counter
      case "wordCounter.enabled":
        return settings.wordCounter.enabled;
      case "wordCounter.showReadingTime":
        return settings.wordCounter.showReadingTime;
      case "wordCounter.showSessionWords":
        return settings.wordCounter.showSessionWords;
      case "wordCounter.wordsPerMinute":
        return settings.wordCounter.wordsPerMinute;
      case "wordCounter.fadeWhileTyping":
        return settings.wordCounter.fadeWhileTyping;

      // Style check
      case "styleCheck.enabled":
        return settings.styleCheck.enabled;
      case "styleCheck.checkFillers":
        return settings.styleCheck.checkFillers;
      case "styleCheck.checkCliches":
        return settings.styleCheck.checkCliches;
      case "styleCheck.checkRedundancies":
        return settings.styleCheck.checkRedundancies;
      case "styleCheck.checkRepeatedWords":
        return settings.styleCheck.checkRepeatedWords;

      default:
        return this.getProfileControlValue(key);
    }
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const settings = this.plugin.settings;
    const manager = this.plugin.focusManager;

    if (key === "enabled" && typeof value === "boolean") {
      if (manager) {
        await manager.setEnabled(value);
      } else {
        settings.enabled = value;
        await this.plugin.saveSettings();
      }
      return;
    }

    if (key === "rememberStatePerDevice" && typeof value === "boolean") {
      settings.rememberStatePerDevice = value;
      if (!value && manager) {
        settings.enabled = manager.isEnabled;
      }
      await this.plugin.saveSettings();
      return;
    }

    if (key === "editor.useSourceMode" && typeof value === "boolean") {
      settings.editor.useSourceMode = value;
      await this.plugin.saveSettings();
      await manager?.syncSourceModePreference();
      return;
    }

    this.assignSettingValue(key, value);
    await this.plugin.saveSettings();

    if (key !== "desktop.ui.fullScreen") {
      manager?.refreshStyles();
    }
    if (WORKSPACE_UPDATE_KEYS.has(key)) {
      this.app.workspace.updateOptions();
    }
    if (VISIBILITY_CONTROLLING_KEYS.has(key)) {
      this.refreshDomState();
    }
  }

  private buildDesktopInterfaceGroup(): SettingDefinitionGroup<SettingKey> {
    return {
      type: "group",
      heading: "Desktop interface",
      items: [
        {
          name: "Hide ribbon",
          desc: "Hide the left application ribbon while focused.",
          control: { type: "toggle", key: "desktop.ui.hideRibbon" },
        },
        {
          name: "Hide tabs",
          desc: "Hide the workspace tab header bar while focused.",
          control: { type: "toggle", key: "desktop.ui.hideTabs" },
        },
        {
          name: "Hide status bar",
          desc: "Hide the bottom status bar while focused.",
          control: { type: "toggle", key: "desktop.ui.hideStatusBar" },
        },
        {
          name: "Hide file header",
          desc: "Hide the note title header bar while focused.",
          control: { type: "toggle", key: "desktop.ui.hideFileHeader" },
        },
        {
          name: "Reveal top bar on hover",
          desc: "Smoothly reveal hidden tabs and file header when hovering near the top edge.",
          visible: () =>
            this.plugin.settings.desktop.ui.hideTabs ||
            this.plugin.settings.desktop.ui.hideFileHeader,
          control: { type: "toggle", key: "desktop.ui.revealHeaderOnHover" },
        },
        {
          name: "Hide inline title",
          desc: "Hide the inline title at the top of documents while focused.",
          control: { type: "toggle", key: "desktop.ui.hideTitle" },
        },
        {
          name: "Hide left sidebar",
          desc: "Hide the left side dock while focused.",
          control: { type: "toggle", key: "desktop.ui.hideSideDockLeft" },
        },
        {
          name: "Hide right sidebar",
          desc: "Hide the right side dock while focused.",
          control: { type: "toggle", key: "desktop.ui.hideSideDockRight" },
        },
        {
          name: "Enter fullscreen",
          desc: "Enter OS fullscreen when focused writing activates.",
          control: { type: "toggle", key: "desktop.ui.fullScreen" },
        },
      ],
    };
  }

  private buildMobileInterfaceGroup(): SettingDefinitionGroup<SettingKey> {
    return {
      type: "group",
      heading: "Mobile interface",
      items: [
        {
          name: "Hide top bar",
          desc: "Hide the mobile view header while preserving safe-area inset.",
          control: { type: "toggle", key: "mobile.ui.hideViewHeader" },
        },
        {
          name: "Hide bottom navigation bar",
          desc: "Hide the mobile navigation bar while focused.",
          control: { type: "toggle", key: "mobile.ui.hideNavbar" },
        },
        {
          name: "Hide mobile editing toolbar",
          desc: "Hide the formatting toolbar above the mobile keyboard while focused.",
          control: { type: "toggle", key: "mobile.ui.hideMobileToolbar" },
        },
        {
          name: "Hide inline title",
          desc: "Hide the inline title at the top of documents while focused.",
          control: { type: "toggle", key: "mobile.ui.hideTitle" },
        },
        {
          name: "Show floating exit & focus pill",
          desc: "Display a subtle top-right pill to cycle focus scope or exit when mobile bars are hidden.",
          control: { type: "toggle", key: "mobile.ui.showFloatingExitPill" },
        },
        {
          name: "Fade floating pill while typing",
          desc: "Fade the floating pill out while typing; tap the top edge to bring it back.",
          visible: () => this.plugin.settings.mobile.ui.showFloatingExitPill,
          control: { type: "toggle", key: "mobile.ui.autoFadeOnTyping" },
        },
      ],
    };
  }

  private buildTypographyAndTypewriterGroups(
    profileKey: PlatformProfileKey,
  ): SettingDefinitionGroup<SettingKey>[] {
    const getProfile = () =>
      profileKey === "mobile"
        ? this.plugin.settings.mobile
        : this.plugin.settings.desktop;

    return [
      {
        type: "group",
        heading: "Typography & layout",
        items: [
          {
            name: "Enable custom typography",
            desc: "Override theme font, size, and spacing while focused writing is active.",
            control: {
              type: "toggle",
              key: `${profileKey}.typography.enabled`,
            },
          },
          {
            name: "Font preset",
            desc: "Includes bundled iA Writer fonts that work automatically on mobile and desktop.",
            visible: () => getProfile().typography.enabled,
            control: {
              type: "dropdown",
              key: `${profileKey}.typography.fontPreset`,
              options: FONT_PRESET_OPTIONS,
            },
          },
          {
            name: "Custom font family",
            desc: "CSS font-family value (e.g., Georgia, serif).",
            visible: () =>
              getProfile().typography.enabled &&
              getProfile().typography.fontPreset === "custom",
            control: {
              type: "text",
              key: `${profileKey}.typography.customFontFamily`,
              placeholder: "e.g., Georgia, serif",
              validate: (value) => {
                if (/[;{}]/.test(value)) {
                  return "Font family cannot contain semicolons or braces.";
                }
              },
            },
          },
          {
            name: "Font size",
            desc: "Editor font size in pixels while focused.",
            visible: () => getProfile().typography.enabled,
            control: {
              type: "slider",
              key: `${profileKey}.typography.fontSize`,
              min: 12,
              max: 48,
              step: 1,
            },
          },
          {
            name: "Line height",
            desc: "Line spacing multiplier for focused prose.",
            visible: () => getProfile().typography.enabled,
            control: {
              type: "slider",
              key: `${profileKey}.typography.lineHeight`,
              min: 1.1,
              max: 2.4,
              step: 0.05,
            },
          },
          {
            name: "Paragraph spacing",
            desc: "Extra breathing room below paragraphs (in em).",
            visible: () => getProfile().typography.enabled,
            control: {
              type: "slider",
              key: `${profileKey}.typography.paragraphSpacing`,
              min: 0,
              max: 1.5,
              step: 0.05,
            },
          },
          {
            name: "Uniform heading & title size",
            desc: "Keep headings and the inline title the same size as body text.",
            visible: () => getProfile().typography.enabled,
            control: {
              type: "toggle",
              key: `${profileKey}.typography.uniformTextSize`,
            },
          },
          {
            name: "Limit line width",
            desc: "Center text inside a readable column width.",
            control: {
              type: "toggle",
              key: `${profileKey}.typography.maxCharsEnabled`,
            },
          },
          {
            name: "Max characters per line",
            desc: "Maximum column width in ch units (clamped on narrow phones).",
            visible: () => getProfile().typography.maxCharsEnabled,
            control: {
              type: "slider",
              key: `${profileKey}.typography.maxChars`,
              min: 40,
              max: 120,
              step: 2,
            },
          },
          {
            name: "Horizontal margins",
            desc: "Left and right editor padding in pixels.",
            control: {
              type: "slider",
              key: `${profileKey}.typography.horizontalPadding`,
              min: 0,
              max: 80,
              step: 4,
            },
          },
        ],
      },
      {
        type: "group",
        heading: "Typewriter scrolling",
        items: [
          {
            name: "Enable typewriter scrolling",
            desc: "Keep the active line anchored vertically while typing (keyboard-aware on mobile).",
            control: {
              type: "toggle",
              key: `${profileKey}.typewriter.enabled`,
            },
          },
          {
            name: "Cursor vertical position",
            desc: "Vertical anchor percentage of the active line (0 = top, 50 = center).",
            visible: () => getProfile().typewriter.enabled,
            control: {
              type: "slider",
              key: `${profileKey}.typewriter.offset`,
              min: 0,
              max: 100,
              step: 5,
            },
          },
        ],
      },
    ];
  }

  private buildProfileResetGroup(
    profileKey: PlatformProfileKey,
  ): SettingDefinitionGroup<SettingKey> {
    const label = profileKey === "mobile" ? "Mobile" : "Desktop";
    return {
      type: "group",
      items: [
        {
          name: `Reset ${profileKey} profile`,
          desc: `Restore default ${profileKey} chrome, typography, and typewriter preferences.`,
          render: (setting) => {
            setting.addButton((btn) =>
              btn
                .setButtonText(`Reset ${label.toLowerCase()} defaults`)
                .setDestructive()
                .onClick(() => {
                  void this.resetProfile(profileKey);
                }),
            );
          },
        },
      ],
    };
  }

  private getProfileControlValue(key: string): unknown {
    const dotIdx = key.indexOf(".");
    if (dotIdx === -1) return undefined;
    const prefix = key.slice(0, dotIdx);
    const rest = key.slice(dotIdx + 1);
    const profile =
      prefix === "mobile"
        ? this.plugin.settings.mobile
        : this.plugin.settings.desktop;

    switch (rest) {
      case "typography.enabled":
        return profile.typography.enabled;
      case "typography.fontPreset":
        return profile.typography.fontPreset;
      case "typography.customFontFamily":
        return profile.typography.customFontFamily;
      case "typography.fontSize":
        return profile.typography.fontSize;
      case "typography.lineHeight":
        return profile.typography.lineHeight;
      case "typography.paragraphSpacing":
        return profile.typography.paragraphSpacing;
      case "typography.uniformTextSize":
        return profile.typography.uniformTextSize;
      case "typography.maxCharsEnabled":
        return profile.typography.maxCharsEnabled;
      case "typography.maxChars":
        return profile.typography.maxChars;
      case "typography.horizontalPadding":
        return profile.typography.horizontalPadding;
      case "typewriter.enabled":
        return profile.typewriter.enabled;
      case "typewriter.offset":
        return Math.round(profile.typewriter.offset * 100);
      default:
        return undefined;
    }
  }

  private assignSettingValue(key: string, value: unknown): void {
    const settings = this.plugin.settings;

    switch (key as SettingKey) {
      case "desktop.ui.hideRibbon":
        settings.desktop.ui.hideRibbon = Boolean(value);
        return;
      case "desktop.ui.hideTabs":
        settings.desktop.ui.hideTabs = Boolean(value);
        return;
      case "desktop.ui.hideStatusBar":
        settings.desktop.ui.hideStatusBar = Boolean(value);
        return;
      case "desktop.ui.hideFileHeader":
        settings.desktop.ui.hideFileHeader = Boolean(value);
        return;
      case "desktop.ui.revealHeaderOnHover":
        settings.desktop.ui.revealHeaderOnHover = Boolean(value);
        return;
      case "desktop.ui.hideTitle":
        settings.desktop.ui.hideTitle = Boolean(value);
        return;
      case "desktop.ui.hideSideDockLeft":
        settings.desktop.ui.hideSideDockLeft = Boolean(value);
        return;
      case "desktop.ui.hideSideDockRight":
        settings.desktop.ui.hideSideDockRight = Boolean(value);
        return;
      case "desktop.ui.fullScreen":
        settings.desktop.ui.fullScreen = Boolean(value);
        return;

      case "mobile.ui.hideViewHeader":
        settings.mobile.ui.hideViewHeader = Boolean(value);
        return;
      case "mobile.ui.hideNavbar":
        settings.mobile.ui.hideNavbar = Boolean(value);
        return;
      case "mobile.ui.hideMobileToolbar":
        settings.mobile.ui.hideMobileToolbar = Boolean(value);
        return;
      case "mobile.ui.hideTitle":
        settings.mobile.ui.hideTitle = Boolean(value);
        return;
      case "mobile.ui.showFloatingExitPill":
        settings.mobile.ui.showFloatingExitPill = Boolean(value);
        return;
      case "mobile.ui.autoFadeOnTyping":
        settings.mobile.ui.autoFadeOnTyping = Boolean(value);
        return;

      case "focus.scope":
        if (value === "sentence" || value === "paragraph" || value === "off") {
          settings.focus.scope = value;
        }
        return;
      case "focus.dimmedOpacity":
        if (typeof value === "number" && Number.isFinite(value)) {
          settings.focus.dimmedOpacity = Math.min(1, Math.max(0, value / 100));
        }
        return;
      case "focus.smoothTransition":
        settings.focus.smoothTransition = Boolean(value);
        return;
      case "focus.ignoredAbbreviations":
        if (typeof value === "string") {
          settings.focus.ignoredAbbreviations = value
            .split(",")
            .map((part) => part.trim())
            .filter((part) => part.length > 0);
        }
        return;

      case "editor.hideProperties":
        settings.editor.hideProperties = Boolean(value);
        return;
      case "editor.hideGutters":
        settings.editor.hideGutters = Boolean(value);
        return;
      case "editor.hideBacklinks":
        settings.editor.hideBacklinks = Boolean(value);
        return;
      case "editor.hideScrollbars":
        settings.editor.hideScrollbars = Boolean(value);
        return;
      case "editor.accentCaret":
        settings.editor.accentCaret = Boolean(value);
        return;
      case "editor.accentCaretColor":
        if (typeof value === "string") {
          const trimmed = value.trim();
          if (trimmed && !/[;{}]/.test(trimmed)) {
            settings.editor.accentCaretColor = trimmed;
          }
        }
        return;
      case "editor.muteMarkdownSyntax":
        settings.editor.muteMarkdownSyntax = Boolean(value);
        return;
      case "editor.hangingMarkdownSyntax":
        settings.editor.hangingMarkdownSyntax = Boolean(value);
        return;

      case "wordCounter.enabled":
        settings.wordCounter.enabled = Boolean(value);
        return;
      case "wordCounter.showReadingTime":
        settings.wordCounter.showReadingTime = Boolean(value);
        return;
      case "wordCounter.showSessionWords":
        settings.wordCounter.showSessionWords = Boolean(value);
        return;
      case "wordCounter.wordsPerMinute":
        if (typeof value === "number" && Number.isFinite(value)) {
          settings.wordCounter.wordsPerMinute = Math.round(
            Math.min(1000, Math.max(50, value)),
          );
        }
        return;
      case "wordCounter.fadeWhileTyping":
        settings.wordCounter.fadeWhileTyping = Boolean(value);
        return;

      case "styleCheck.enabled":
        settings.styleCheck.enabled = Boolean(value);
        return;
      case "styleCheck.checkFillers":
        settings.styleCheck.checkFillers = Boolean(value);
        return;
      case "styleCheck.checkCliches":
        settings.styleCheck.checkCliches = Boolean(value);
        return;
      case "styleCheck.checkRedundancies":
        settings.styleCheck.checkRedundancies = Boolean(value);
        return;
      case "styleCheck.checkRepeatedWords":
        settings.styleCheck.checkRepeatedWords = Boolean(value);
        return;

      default:
        this.assignProfileSettingValue(key, value);
    }
  }

  private assignProfileSettingValue(key: string, value: unknown): void {
    const dotIdx = key.indexOf(".");
    if (dotIdx === -1) return;
    const prefix = key.slice(0, dotIdx);
    const rest = key.slice(dotIdx + 1);
    const profile =
      prefix === "mobile"
        ? this.plugin.settings.mobile
        : this.plugin.settings.desktop;

    const typography: TypographyProfile = profile.typography;
    const typewriter: TypewriterProfile = profile.typewriter;

    switch (rest) {
      case "typography.enabled":
        typography.enabled = Boolean(value);
        return;
      case "typography.fontPreset":
        if (typeof value === "string") {
          typography.fontPreset = value as FontPreset;
        }
        return;
      case "typography.customFontFamily":
        if (typeof value === "string") {
          typography.customFontFamily = value.trim();
        }
        return;
      case "typography.fontSize":
        if (typeof value === "number" && Number.isFinite(value)) {
          typography.fontSize = Math.round(value);
        }
        return;
      case "typography.lineHeight":
        if (typeof value === "number" && Number.isFinite(value)) {
          typography.lineHeight = Number(value.toFixed(2));
        }
        return;
      case "typography.paragraphSpacing":
        if (typeof value === "number" && Number.isFinite(value)) {
          typography.paragraphSpacing = Number(value.toFixed(2));
        }
        return;
      case "typography.uniformTextSize":
        typography.uniformTextSize = Boolean(value);
        return;
      case "typography.maxCharsEnabled":
        typography.maxCharsEnabled = Boolean(value);
        return;
      case "typography.maxChars":
        if (typeof value === "number" && Number.isFinite(value)) {
          typography.maxChars = Math.round(value);
        }
        return;
      case "typography.horizontalPadding":
        if (typeof value === "number" && Number.isFinite(value)) {
          typography.horizontalPadding = Math.round(value);
        }
        return;
      case "typewriter.enabled":
        typewriter.enabled = Boolean(value);
        return;
      case "typewriter.offset":
        if (typeof value === "number" && Number.isFinite(value)) {
          typewriter.offset = Math.min(1, Math.max(0, value / 100));
        }
        return;
    }
  }

  private async resetProfile(profileKey: PlatformProfileKey): Promise<void> {
    const fresh = cloneDefaultSettings();
    if (profileKey === "mobile") {
      this.plugin.settings.mobile = fresh.mobile;
    } else {
      this.plugin.settings.desktop = fresh.desktop;
    }
    await this.plugin.saveSettings();
    this.plugin.focusManager?.refreshStyles();
    this.app.workspace.updateOptions();
    this.update();
    new Notice(`Reset ${profileKey} profile to default settings.`);
  }

  private async resetAllSettings(): Promise<void> {
    const manager = this.plugin.focusManager;
    const preservedEnabled = manager
      ? manager.isEnabled
      : this.plugin.settings.enabled;
    const fresh = cloneDefaultSettings();
    fresh.enabled = preservedEnabled;
    this.plugin.settings = fresh;
    await this.plugin.saveSettings();
    manager?.refreshStyles();
    this.app.workspace.updateOptions();
    this.update();
    new Notice("All Focused Writing settings restored to defaults.");
  }
}
