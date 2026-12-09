import { Menu, Notice, Plugin } from "obsidian";
import { createFocusHighlightExtension } from "./editor/focusHighlightPlugin";
import { createStyleCheckExtension } from "./editor/styleCheckPlugin";
import { createTypewriterExtension } from "./editor/typewriterPlugin";
import { FocusManager } from "./focusManager";
import { cloneDefaultSettings, migrateAndMergeSettings } from "./settings";
import { FocusedWritingSettingTab } from "./settingsTab";
import type { FocusedWritingSettings } from "./types";

export default class FocusedWritingPlugin extends Plugin {
  settings: FocusedWritingSettings = cloneDefaultSettings();
  focusManager: FocusManager | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    const manager = new FocusManager(
      this,
      () => this.settings,
      () => this.saveSettings(),
    );
    this.focusManager = manager;

    this.registerEditorExtension([
      createFocusHighlightExtension(manager),
      createTypewriterExtension(manager),
      createStyleCheckExtension(manager),
    ]);

    manager.initialize();

    const ribbonEl = this.addRibbonIcon(
      "feather",
      "Toggle focused writing",
      (evt: MouseEvent) => {
        if (evt.button === 2) {
          this.openQuickMenu(evt);
          return;
        }
        void manager.toggle();
      },
    );

    ribbonEl.addEventListener("contextmenu", (evt: MouseEvent) => {
      evt.preventDefault();
      this.openQuickMenu(evt);
    });

    this.addCommand({
      id: "toggle-focused-writing",
      name: "Toggle focused writing",
      callback: () => {
        void manager.toggle();
      },
    });

    this.addCommand({
      id: "cycle-focus-scope",
      name: "Cycle focus scope (sentence / paragraph / off)",
      callback: () => {
        void manager.cycleFocusScope();
      },
    });

    this.addCommand({
      id: "toggle-typewriter",
      name: "Toggle typewriter scrolling",
      callback: async () => {
        const profile = manager.getActiveProfile();
        profile.typewriter.enabled = !profile.typewriter.enabled;
        await this.saveSettings();
        manager.refreshStyles();
        this.app.workspace.updateOptions();
        new Notice(
          `Typewriter scrolling: ${profile.typewriter.enabled ? "On" : "Off"}`,
          1500,
        );
      },
    });

    this.addCommand({
      id: "toggle-word-counter",
      name: "Toggle word counter",
      callback: async () => {
        this.settings.wordCounter.enabled = !this.settings.wordCounter.enabled;
        await this.saveSettings();
        manager.refreshStyles();
        new Notice(
          `Word counter: ${this.settings.wordCounter.enabled ? "On" : "Off"}`,
          1500,
        );
      },
    });

    this.addCommand({
      id: "toggle-style-check",
      name: "Toggle style check",
      callback: async () => {
        this.settings.styleCheck.enabled = !this.settings.styleCheck.enabled;
        await this.saveSettings();
        manager.refreshStyles();
        this.app.workspace.updateOptions();
        new Notice(
          `Style check: ${this.settings.styleCheck.enabled ? "On" : "Off"}`,
          1500,
        );
      },
    });

    this.addCommand({
      id: "toggle-source-mode",
      name: "Toggle source mode while focused",
      callback: async () => {
        this.settings.editor.useSourceMode =
          !this.settings.editor.useSourceMode;
        await this.saveSettings();
        await manager.syncSourceModePreference();
        new Notice(
          `Source mode while focused: ${this.settings.editor.useSourceMode ? "On" : "Off"}`,
          1500,
        );
      },
    });

    this.addSettingTab(new FocusedWritingSettingTab(this.app, this));
  }

  onunload(): void {
    this.focusManager?.cleanup();
    this.focusManager = null;
  }

  async loadSettings(): Promise<void> {
    const raw = await this.loadData();
    this.settings = migrateAndMergeSettings(raw);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private openQuickMenu(evt: MouseEvent): void {
    const manager = this.focusManager;
    if (!manager) return;

    const menu = new Menu();
    menu.addItem((item) =>
      item
        .setTitle(
          manager.isEnabled
            ? "Exit focused writing"
            : "Enter focused writing",
        )
        .setIcon(manager.isEnabled ? "minimize-2" : "feather")
        .onClick(() => {
          void manager.toggle();
        }),
    );

    menu.addSeparator();

    menu.addItem((item) =>
      item
        .setTitle(`Cycle focus scope (${this.settings.focus.scope})`)
        .setIcon("scan")
        .onClick(() => {
          void manager.cycleFocusScope();
        }),
    );

    const typewriter = manager.getActiveTypewriter();
    menu.addItem((item) =>
      item
        .setTitle("Typewriter scrolling")
        .setIcon("align-vertical-distribute-center")
        .setChecked(typewriter.enabled)
        .onClick(async () => {
          typewriter.enabled = !typewriter.enabled;
          await this.saveSettings();
          manager.refreshStyles();
          this.app.workspace.updateOptions();
        }),
    );

    menu.addItem((item) =>
      item
        .setTitle("Word counter")
        .setIcon("hash")
        .setChecked(this.settings.wordCounter.enabled)
        .onClick(async () => {
          this.settings.wordCounter.enabled =
            !this.settings.wordCounter.enabled;
          await this.saveSettings();
          manager.refreshStyles();
        }),
    );

    menu.addItem((item) =>
      item
        .setTitle("Style check")
        .setIcon("sparkles")
        .setChecked(this.settings.styleCheck.enabled)
        .onClick(async () => {
          this.settings.styleCheck.enabled =
            !this.settings.styleCheck.enabled;
          await this.saveSettings();
          manager.refreshStyles();
          this.app.workspace.updateOptions();
        }),
    );

    menu.showAtMouseEvent(evt);
  }
}
