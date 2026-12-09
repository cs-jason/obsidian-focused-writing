import {
  Notice,
  Platform,
  PluginSettingTab,
  Setting,
  type App,
} from "obsidian";
import { FONT_PRESET_LABELS } from "./constants";
import type FocusedWritingPlugin from "./main";
import { cloneDefaultSettings } from "./settings";
import type {
  FocusScope,
  FontPreset,
  PlatformProfileKey,
  TypewriterProfile,
  TypographyProfile,
} from "./types";

export class FocusedWritingSettingTab extends PluginSettingTab {
  private selectedProfile: PlatformProfileKey;

  constructor(
    app: App,
    private readonly plugin: FocusedWritingPlugin,
  ) {
    super(app, plugin);
    this.selectedProfile = Platform.isMobile ? "mobile" : "desktop";
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("focused-writing-settings");

    const settings = this.plugin.settings;
    const manager = this.plugin.focusManager;
    const currentDeviceKey: PlatformProfileKey = Platform.isMobile
      ? "mobile"
      : "desktop";

    // General state
    new Setting(containerEl)
      .setName("Enable focused writing")
      .setDesc("Toggle distraction-free writing mode on this device.")
      .addToggle((toggle) =>
        toggle
          .setValue(manager ? manager.isEnabled : settings.enabled)
          .onChange(async (value) => {
            if (manager) {
              await manager.setEnabled(value);
            } else {
              settings.enabled = value;
              await this.plugin.saveSettings();
            }
          }),
      );

    new Setting(containerEl)
      .setName("Remember active state per device")
      .setDesc(
        "Keep focused mode toggled independently on desktop and mobile when syncing your vault.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(settings.rememberStatePerDevice)
          .onChange(async (value) => {
            settings.rememberStatePerDevice = value;
            if (!value && manager) {
              settings.enabled = manager.isEnabled;
            }
            await this.plugin.saveSettings();
          }),
      );

    // Profile Switcher
    const switcherWrap = containerEl.createDiv({
      cls: "focused-writing-profile-switcher",
    });

    const switcherLabel = switcherWrap.createDiv({
      cls: "focused-writing-profile-switcher-label",
    });
    switcherLabel.setText(
      "Platform profile (configure desktop and mobile independently):",
    );

    const buttonGroup = switcherWrap.createDiv({
      cls: "focused-writing-profile-tabs",
    });

    const profiles: Array<{ key: PlatformProfileKey; label: string }> = [
      {
        key: "desktop",
        label:
          currentDeviceKey === "desktop" ? "Desktop (this device)" : "Desktop",
      },
      {
        key: "mobile",
        label:
          currentDeviceKey === "mobile" ? "Mobile (this device)" : "Mobile",
      },
    ];

    for (const item of profiles) {
      const btn = buttonGroup.createEl("button", {
        text: item.label,
        cls: "focused-writing-profile-tab",
      });
      btn.type = "button";
      if (this.selectedProfile === item.key) {
        btn.addClass("is-active");
      }
      btn.addEventListener("click", () => {
        this.selectedProfile = item.key;
        this.display();
      });
    }

    const activeProfile =
      this.selectedProfile === "mobile" ? settings.mobile : settings.desktop;

    // UI Chrome section for selected profile
    new Setting(containerEl)
      .setName(
        this.selectedProfile === "mobile"
          ? "Mobile interface"
          : "Desktop interface",
      )
      .setHeading();

    if (this.selectedProfile === "desktop") {
      const ui = settings.desktop.ui;

      new Setting(containerEl)
        .setName("Hide ribbon")
        .setDesc("Hide the left application ribbon while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideRibbon).onChange(async (value) => {
            ui.hideRibbon = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide tabs")
        .setDesc("Hide the workspace tab header bar while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideTabs).onChange(async (value) => {
            ui.hideTabs = value;
            await this.saveAndRefresh();
            this.display();
          }),
        );

      new Setting(containerEl)
        .setName("Hide status bar")
        .setDesc("Hide the bottom status bar while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideStatusBar).onChange(async (value) => {
            ui.hideStatusBar = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide file header")
        .setDesc("Hide the note title header bar while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideFileHeader).onChange(async (value) => {
            ui.hideFileHeader = value;
            await this.saveAndRefresh();
            this.display();
          }),
        );

      if (ui.hideTabs || ui.hideFileHeader) {
        new Setting(containerEl)
          .setName("Reveal top bar on hover")
          .setDesc(
            "Smoothly reveal hidden tabs and file header when hovering near the top edge.",
          )
          .addToggle((toggle) =>
            toggle
              .setValue(ui.revealHeaderOnHover)
              .onChange(async (value) => {
                ui.revealHeaderOnHover = value;
                await this.saveAndRefresh();
              }),
          );
      }

      new Setting(containerEl)
        .setName("Hide inline title")
        .setDesc("Hide the inline title at the top of documents while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideTitle).onChange(async (value) => {
            ui.hideTitle = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide left sidebar")
        .setDesc("Hide the left side dock while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideSideDockLeft).onChange(async (value) => {
            ui.hideSideDockLeft = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide right sidebar")
        .setDesc("Hide the right side dock while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideSideDockRight).onChange(async (value) => {
            ui.hideSideDockRight = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Enter fullscreen")
        .setDesc("Enter OS fullscreen when focused writing activates.")
        .addToggle((toggle) =>
          toggle.setValue(ui.fullScreen).onChange(async (value) => {
            ui.fullScreen = value;
            await this.plugin.saveSettings();
          }),
        );
    } else {
      const ui = settings.mobile.ui;

      new Setting(containerEl)
        .setName("Hide top bar")
        .setDesc("Hide the mobile view header while preserving safe-area inset.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideViewHeader).onChange(async (value) => {
            ui.hideViewHeader = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide bottom navigation bar")
        .setDesc("Hide the mobile navigation bar while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideNavbar).onChange(async (value) => {
            ui.hideNavbar = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Hide mobile editing toolbar")
        .setDesc(
          "Hide the formatting toolbar above the mobile keyboard while focused.",
        )
        .addToggle((toggle) =>
          toggle.setValue(ui.hideMobileToolbar).onChange(async (value) => {
            ui.hideMobileToolbar = value;
            await this.saveAndRefresh();
            this.app.workspace.updateOptions();
          }),
        );

      new Setting(containerEl)
        .setName("Hide inline title")
        .setDesc("Hide the inline title at the top of documents while focused.")
        .addToggle((toggle) =>
          toggle.setValue(ui.hideTitle).onChange(async (value) => {
            ui.hideTitle = value;
            await this.saveAndRefresh();
          }),
        );

      new Setting(containerEl)
        .setName("Show floating exit & focus pill")
        .setDesc(
          "Display a subtle top-right pill to cycle focus scope or exit when mobile bars are hidden.",
        )
        .addToggle((toggle) =>
          toggle.setValue(ui.showFloatingExitPill).onChange(async (value) => {
            ui.showFloatingExitPill = value;
            await this.saveAndRefresh();
            this.display();
          }),
        );

      if (ui.showFloatingExitPill) {
        new Setting(containerEl)
          .setName("Fade floating pill while typing")
          .setDesc(
            "Fade the floating pill out while typing; tap the top edge to bring it back.",
          )
          .addToggle((toggle) =>
            toggle.setValue(ui.autoFadeOnTyping).onChange(async (value) => {
              ui.autoFadeOnTyping = value;
              await this.saveAndRefresh();
            }),
          );
      }
    }

    // Typography & Layout section
    this.renderTypographySection(containerEl, activeProfile.typography);

    // Typewriter section
    this.renderTypewriterSection(containerEl, activeProfile.typewriter);

    new Setting(containerEl).addButton((btn) =>
      btn
        .setButtonText(
          `Reset ${this.selectedProfile} profile to defaults`,
        )
        .onClick(async () => {
          const fresh = cloneDefaultSettings();
          if (this.selectedProfile === "mobile") {
            settings.mobile = fresh.mobile;
          } else {
            settings.desktop = fresh.desktop;
          }
          await this.saveAndRefresh(true);
          this.display();
          new Notice(
            `Reset ${this.selectedProfile} profile to default settings.`,
          );
        }),
    );

    // Focus Highlighting section
    new Setting(containerEl).setName("Focus highlighting").setHeading();

    new Setting(containerEl)
      .setName("Focus scope")
      .setDesc("Choose what stays highlighted while the rest of the note dims.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("sentence", "Sentence")
          .addOption("paragraph", "Paragraph")
          .addOption("off", "Off")
          .setValue(settings.focus.scope)
          .onChange(async (value) => {
            settings.focus.scope = value as FocusScope;
            await this.saveAndRefresh(true);
          }),
      );

    new Setting(containerEl)
      .setName("Inactive text opacity")
      .setDesc("Opacity of dimmed text outside the active sentence or paragraph.")
      .addSlider((slider) =>
        slider
          .setLimits(5, 100, 5)
          .setValue(Math.round(settings.focus.dimmedOpacity * 100))
          .setDynamicTooltip()
          .onChange(async (value) => {
            settings.focus.dimmedOpacity = value / 100;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Smooth opacity transition")
      .setDesc(
        "Animate opacity changes smoothly when moving between sentences or paragraphs.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(settings.focus.smoothTransition)
          .onChange(async (value) => {
            settings.focus.smoothTransition = value;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Ignored abbreviations")
      .setDesc(
        "Comma-separated abbreviations that do not end a sentence (e.g., Mr., Dr., e.g., i.e.).",
      )
      .addText((text) =>
        text
          .setPlaceholder("Mr., Mrs., Dr., e.g., i.e.")
          .setValue(settings.focus.ignoredAbbreviations.join(", "))
          .onChange(async (value) => {
            settings.focus.ignoredAbbreviations = value
              .split(",")
              .map((part) => part.trim())
              .filter((part) => part.length > 0);
            await this.saveAndRefresh(true);
          }),
      );

    // Editor & iA Writer Polish section
    new Setting(containerEl).setName("Editor & iA Writer polish").setHeading();

    new Setting(containerEl)
      .setName("Switch to source mode")
      .setDesc(
        "Automatically use Markdown source mode while focused and restore your previous view mode on exit.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.useSourceMode)
          .onChange(async (value) => {
            settings.editor.useSourceMode = value;
            await this.plugin.saveSettings();
            await manager?.syncSourceModePreference();
          }),
      );

    new Setting(containerEl)
      .setName("Hide YAML properties")
      .setDesc("Hide the note frontmatter/properties box while focused.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.hideProperties)
          .onChange(async (value) => {
            settings.editor.hideProperties = value;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Hide editor gutters")
      .setDesc("Hide line numbers and fold arrows while focused.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.hideGutters)
          .onChange(async (value) => {
            settings.editor.hideGutters = value;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Hide embedded backlinks")
      .setDesc("Hide the in-note backlinks footer while focused.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.hideBacklinks)
          .onChange(async (value) => {
            settings.editor.hideBacklinks = value;
            await this.saveAndRefresh();
          }),
        );

    new Setting(containerEl)
      .setName("Hide scrollbars")
      .setDesc("Hide editor scrollbars while preserving scroll gestures.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.hideScrollbars)
          .onChange(async (value) => {
            settings.editor.hideScrollbars = value;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Accent cursor color")
      .setDesc("Use an iA Writer-style accent insertion cursor.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.accentCaret)
          .onChange(async (value) => {
            settings.editor.accentCaret = value;
            await this.saveAndRefresh();
            this.display();
          }),
      );

    if (settings.editor.accentCaret) {
      new Setting(containerEl)
        .setName("Cursor color")
        .setDesc("Hex or CSS color for the accent cursor.")
        .addText((text) =>
          text
            .setPlaceholder("#00b3ff")
            .setValue(settings.editor.accentCaretColor)
            .onChange(async (value) => {
              const trimmed = value.trim();
              if (trimmed && !/[;{}]/.test(trimmed)) {
                settings.editor.accentCaretColor = trimmed;
                await this.saveAndRefresh();
              }
            }),
        );
    }

    new Setting(containerEl)
      .setName("Mute Markdown syntax")
      .setDesc("Soften #, **, and link punctuation tokens for calmer prose.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.muteMarkdownSyntax)
          .onChange(async (value) => {
            settings.editor.muteMarkdownSyntax = value;
            await this.saveAndRefresh();
          }),
      );

    new Setting(containerEl)
      .setName("Hanging Markdown syntax")
      .setDesc(
        "Outdent heading hashes and list markers into the left margin on wide screens.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(settings.editor.hangingMarkdownSyntax)
          .onChange(async (value) => {
            settings.editor.hangingMarkdownSyntax = value;
            await this.saveAndRefresh();
          }),
      );

    // Word Counter section
    new Setting(containerEl).setName("Word counter").setHeading();

    new Setting(containerEl)
      .setName("Show floating word counter")
      .setDesc("Display a minimal corner counter while focused.")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.wordCounter.enabled)
          .onChange(async (value) => {
            settings.wordCounter.enabled = value;
            await this.saveAndRefresh();
            this.display();
          }),
      );

    if (settings.wordCounter.enabled) {
      new Setting(containerEl)
        .setName("Show reading time")
        .setDesc("Include estimated reading time alongside word count.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.wordCounter.showReadingTime)
            .onChange(async (value) => {
              settings.wordCounter.showReadingTime = value;
              await this.saveAndRefresh();
            }),
        );

      new Setting(containerEl)
        .setName("Show session words")
        .setDesc("Include words added since entering focused writing.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.wordCounter.showSessionWords)
            .onChange(async (value) => {
              settings.wordCounter.showSessionWords = value;
              await this.saveAndRefresh();
            }),
        );

      new Setting(containerEl)
        .setName("Reading speed (WPM)")
        .setDesc("Words per minute used to estimate reading time.")
        .addSlider((slider) =>
          slider
            .setLimits(100, 400, 25)
            .setValue(settings.wordCounter.wordsPerMinute)
            .setDynamicTooltip()
            .onChange(async (value) => {
              settings.wordCounter.wordsPerMinute = value;
              await this.saveAndRefresh();
            }),
        );

      new Setting(containerEl)
        .setName("Fade counter while typing")
        .setDesc("Fade the word counter out while typing and show it on pause.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.wordCounter.fadeWhileTyping)
            .onChange(async (value) => {
              settings.wordCounter.fadeWhileTyping = value;
              await this.saveAndRefresh();
            }),
        );
    }

    // Style Check section
    new Setting(containerEl).setName("Style check").setHeading();

    new Setting(containerEl)
      .setName("Highlight style issues")
      .setDesc(
        "Subtly underline filler words, clichés, redundancies, and repeated words offline.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(settings.styleCheck.enabled)
          .onChange(async (value) => {
            settings.styleCheck.enabled = value;
            await this.saveAndRefresh(true);
            this.display();
          }),
      );

    if (settings.styleCheck.enabled) {
      new Setting(containerEl)
        .setName("Filler words & hedges")
        .setDesc("Flag qualifiers like really, just, actually, basically.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.styleCheck.checkFillers)
            .onChange(async (value) => {
              settings.styleCheck.checkFillers = value;
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Clichés")
        .setDesc("Flag common overused phrases.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.styleCheck.checkCliches)
            .onChange(async (value) => {
              settings.styleCheck.checkCliches = value;
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Redundant phrases")
        .setDesc("Flag wordy phrases like in order to or past history.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.styleCheck.checkRedundancies)
            .onChange(async (value) => {
              settings.styleCheck.checkRedundancies = value;
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Repeated consecutive words")
        .setDesc("Flag accidental duplicates like 'the the'.")
        .addToggle((toggle) =>
          toggle
            .setValue(settings.styleCheck.checkRepeatedWords)
            .onChange(async (value) => {
              settings.styleCheck.checkRepeatedWords = value;
              await this.saveAndRefresh(true);
            }),
        );
    }

    // Reset all
    new Setting(containerEl).setName("Reset").setHeading();

    new Setting(containerEl)
      .setName("Reset all settings")
      .setDesc("Restore all desktop, mobile, focus, and editor preferences.")
      .addButton((btn) =>
        btn
          .setButtonText("Reset everything")
          .setWarning()
          .onClick(async () => {
            const preservedEnabled = manager
              ? manager.isEnabled
              : settings.enabled;
            const fresh = cloneDefaultSettings();
            fresh.enabled = preservedEnabled;
            this.plugin.settings = fresh;
            await this.saveAndRefresh(true);
            this.display();
            new Notice("All Focused Writing settings restored to defaults.");
          }),
      );
  }

  private renderTypographySection(
    containerEl: HTMLElement,
    typography: TypographyProfile,
  ): void {
    new Setting(containerEl).setName("Typography & layout").setHeading();

    new Setting(containerEl)
      .setName("Enable custom typography")
      .setDesc(
        "Override theme font, size, and spacing while focused writing is active.",
      )
      .addToggle((toggle) =>
        toggle.setValue(typography.enabled).onChange(async (value) => {
          typography.enabled = value;
          await this.saveAndRefresh(true);
          this.display();
        }),
      );

    if (typography.enabled) {
      new Setting(containerEl)
        .setName("Font preset")
        .setDesc(
          "Includes bundled iA Writer fonts that work automatically on mobile and desktop.",
        )
        .addDropdown((dropdown) => {
          (Object.keys(FONT_PRESET_LABELS) as FontPreset[]).forEach((key) => {
            dropdown.addOption(key, FONT_PRESET_LABELS[key]);
          });
          dropdown.setValue(typography.fontPreset).onChange(async (value) => {
            typography.fontPreset = value as FontPreset;
            await this.saveAndRefresh(true);
            this.display();
          });
        });

      if (typography.fontPreset === "custom") {
        new Setting(containerEl)
          .setName("Custom font family")
          .setDesc("CSS font-family value (e.g., Georgia, serif).")
          .addText((text) =>
            text
              .setPlaceholder("e.g., Georgia, serif")
              .setValue(typography.customFontFamily)
              .onChange(async (value) => {
                typography.customFontFamily = value.trim();
                await this.saveAndRefresh(true);
              }),
          );
      }

      new Setting(containerEl)
        .setName("Font size")
        .setDesc("Editor font size in pixels while focused.")
        .addSlider((slider) =>
          slider
            .setLimits(12, 48, 1)
            .setValue(typography.fontSize)
            .setDynamicTooltip()
            .onChange(async (value) => {
              typography.fontSize = value;
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Line height")
        .setDesc("Line spacing multiplier for focused prose.")
        .addSlider((slider) =>
          slider
            .setLimits(1.1, 2.4, 0.05)
            .setValue(typography.lineHeight)
            .setDynamicTooltip()
            .onChange(async (value) => {
              typography.lineHeight = Number(value.toFixed(2));
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Paragraph spacing")
        .setDesc("Extra breathing room below paragraphs (in em).")
        .addSlider((slider) =>
          slider
            .setLimits(0, 1.5, 0.05)
            .setValue(typography.paragraphSpacing)
            .setDynamicTooltip()
            .onChange(async (value) => {
              typography.paragraphSpacing = Number(value.toFixed(2));
              await this.saveAndRefresh(true);
            }),
        );

      new Setting(containerEl)
        .setName("Uniform heading & title size")
        .setDesc(
          "Keep headings and the inline title the same size as body text.",
        )
        .addToggle((toggle) =>
          toggle
            .setValue(typography.uniformTextSize)
            .onChange(async (value) => {
              typography.uniformTextSize = value;
              await this.saveAndRefresh(true);
            }),
        );
    }

    new Setting(containerEl)
      .setName("Limit line width")
      .setDesc("Center text inside a readable column width.")
      .addToggle((toggle) =>
        toggle.setValue(typography.maxCharsEnabled).onChange(async (value) => {
          typography.maxCharsEnabled = value;
          await this.saveAndRefresh(true);
          this.display();
        }),
      );

    if (typography.maxCharsEnabled) {
      new Setting(containerEl)
        .setName("Max characters per line")
        .setDesc("Maximum column width in ch units (clamped on narrow phones).")
        .addSlider((slider) =>
          slider
            .setLimits(40, 120, 2)
            .setValue(typography.maxChars)
            .setDynamicTooltip()
            .onChange(async (value) => {
              typography.maxChars = value;
              await this.saveAndRefresh(true);
            }),
        );
    }

    new Setting(containerEl)
      .setName("Horizontal margins")
      .setDesc("Left and right editor padding in pixels.")
      .addSlider((slider) =>
        slider
          .setLimits(0, 80, 4)
          .setValue(typography.horizontalPadding)
          .setDynamicTooltip()
          .onChange(async (value) => {
            typography.horizontalPadding = value;
            await this.saveAndRefresh(true);
          }),
      );
  }

  private renderTypewriterSection(
    containerEl: HTMLElement,
    typewriter: TypewriterProfile,
  ): void {
    new Setting(containerEl).setName("Typewriter scrolling").setHeading();

    new Setting(containerEl)
      .setName("Enable typewriter scrolling")
      .setDesc(
        "Keep the active line anchored vertically while typing (keyboard-aware on mobile).",
      )
      .addToggle((toggle) =>
        toggle.setValue(typewriter.enabled).onChange(async (value) => {
          typewriter.enabled = value;
          await this.saveAndRefresh(true);
          this.display();
        }),
      );

    if (typewriter.enabled) {
      new Setting(containerEl)
        .setName("Cursor vertical position")
        .setDesc("Vertical anchor of the active line (0% = top, 50% = center).")
        .addSlider((slider) =>
          slider
            .setLimits(0, 100, 5)
            .setValue(Math.round(typewriter.offset * 100))
            .setDynamicTooltip()
            .onChange(async (value) => {
              typewriter.offset = value / 100;
              await this.saveAndRefresh(true);
            }),
        );
    }
  }

  private async saveAndRefresh(updateEditorOptions = false): Promise<void> {
    await this.plugin.saveSettings();
    this.plugin.focusManager?.refreshStyles();
    if (updateEditorOptions) {
      this.app.workspace.updateOptions();
    }
  }
}
