import {
  MarkdownView,
  Notice,
  Platform,
  type App,
  type Plugin,
  type WorkspaceLeaf,
} from "obsidian";
import {
  CSS_CLASSES,
  CSS_VARS,
  DEVICE_ENABLED_STORAGE_KEY,
  TYPING_IDLE_DELAY_MS,
} from "./constants";
import { getProfileForPlatform, resolveFontFamily } from "./settings";
import type {
  ActiveDeviceProfile,
  FocusController,
  FocusScope,
  FocusedWritingSettings,
  TypewriterProfile,
  TypographyProfile,
} from "./types";
import { FloatingControlsManager } from "./ui/floatingControls";

interface SavedLeafMode {
  mode: string | undefined;
  source: boolean | undefined;
}

type LocalStorageCapableApp = App & {
  appId?: string;
};

const ALL_MANAGED_BODY_CLASSES: string[] = [
  CSS_CLASSES.enabled,
  CSS_CLASSES.typing,
  CSS_CLASSES.hideRibbon,
  CSS_CLASSES.hideTabs,
  CSS_CLASSES.hideStatusBar,
  CSS_CLASSES.hideFileHeader,
  CSS_CLASSES.hideSideDockLeft,
  CSS_CLASSES.hideSideDockRight,
  CSS_CLASSES.revealHeaderOnHover,
  CSS_CLASSES.mobileHideViewHeader,
  CSS_CLASSES.mobileHideNavbar,
  CSS_CLASSES.mobileHideToolbar,
  CSS_CLASSES.hideTitle,
  CSS_CLASSES.hideProperties,
  CSS_CLASSES.hideGutters,
  CSS_CLASSES.hideBacklinks,
  CSS_CLASSES.hideScrollbars,
  CSS_CLASSES.textScaling,
  CSS_CLASSES.uniformText,
  CSS_CLASSES.maxChars,
  CSS_CLASSES.typewriter,
  CSS_CLASSES.accentCaret,
  CSS_CLASSES.hangingSyntax,
  CSS_CLASSES.muteSyntax,
  CSS_CLASSES.focusSentence,
  CSS_CLASSES.focusParagraph,
  CSS_CLASSES.smoothTransition,
];

const ALL_MANAGED_CSS_VARS: string[] = [
  CSS_VARS.dimmedOpacity,
  CSS_VARS.fontSize,
  CSS_VARS.fontFamily,
  CSS_VARS.lineHeight,
  CSS_VARS.paragraphSpacing,
  CSS_VARS.maxChars,
  CSS_VARS.paddingX,
  CSS_VARS.typewriterOffset,
  CSS_VARS.caretColor,
];

export class FocusManager implements FocusController {
  private enabled = false;
  private readonly documents = new Set<Document>();
  private readonly savedLeafModes = new WeakMap<WorkspaceLeaf, SavedLeafMode>();
  private readonly trackedLeaves = new Set<WorkspaceLeaf>();
  private readonly floatingControls: FloatingControlsManager;
  private typingTimerId: number | null = null;
  private readonly onMouseMoveBound = (evt: MouseEvent) => {
    if (!this.enabled || this.isMobile) return;
    if (evt.clientY <= 48) {
      this.revealControls();
    }
  };

  constructor(
    private readonly plugin: Plugin,
    private readonly getSettings: () => FocusedWritingSettings,
    private readonly saveSettings: () => Promise<void>,
  ) {
    this.floatingControls = new FloatingControlsManager(
      this,
      () => this.plugin.app.workspace.getActiveViewOfType(MarkdownView),
      () => this.revealControls(),
    );
  }

  get settings(): FocusedWritingSettings {
    return this.getSettings();
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  get isMobile(): boolean {
    return Platform.isMobile;
  }

  getActiveProfile(): ActiveDeviceProfile {
    return getProfileForPlatform(this.settings, this.isMobile);
  }

  getActiveTypography(): TypographyProfile {
    return this.getActiveProfile().typography;
  }

  getActiveTypewriter(): TypewriterProfile {
    return this.getActiveProfile().typewriter;
  }

  initialize(): void {
    this.documents.add(document);
    this.attachDocumentListeners(document);

    this.plugin.registerEvent(
      this.plugin.app.workspace.on("window-open", (_win, windowObj) => {
        const doc = windowObj.document;
        this.documents.add(doc);
        this.attachDocumentListeners(doc);
        if (this.enabled) {
          this.syncDocumentState(doc);
          this.floatingControls.syncDocuments(this.documents);
        }
      }),
    );

    this.plugin.registerEvent(
      this.plugin.app.workspace.on("window-close", (_win, windowObj) => {
        const doc = windowObj.document;
        this.detachDocumentListeners(doc);
        this.clearDocumentState(doc);
        this.documents.delete(doc);
        this.floatingControls.syncDocuments(this.documents);
      }),
    );

    this.plugin.registerEvent(
      this.plugin.app.workspace.on("active-leaf-change", (leaf) => {
        if (!this.enabled) return;
        if (this.settings.editor.useSourceMode && leaf) {
          void this.applySourceModeToLeaf(leaf);
        }
        this.floatingControls.handleLeafChange(leaf);
      }),
    );

    this.plugin.registerEvent(
      this.plugin.app.workspace.on("editor-change", () => {
        if (!this.enabled) return;
        this.floatingControls.scheduleWordCountUpdate();
      }),
    );

    this.enabled = this.loadInitialEnabledState();
    if (this.enabled) {
      this.activate();
    }
  }

  async toggle(): Promise<void> {
    await this.setEnabled(!this.enabled);
  }

  async setEnabled(next: boolean): Promise<void> {
    if (this.enabled === next) {
      return;
    }
    this.enabled = next;

    if (this.settings.rememberStatePerDevice) {
      this.saveDeviceEnabledState(next);
    } else {
      this.settings.enabled = next;
      await this.saveSettings();
    }

    if (next) {
      this.activate();
    } else {
      await this.deactivate();
    }

    this.plugin.app.workspace.updateOptions();
  }

  async cycleFocusScope(): Promise<FocusScope> {
    const order: FocusScope[] = ["sentence", "paragraph", "off"];
    const current = this.settings.focus.scope;
    const next = order[(order.indexOf(current) + 1) % order.length];
    this.settings.focus.scope = next;
    await this.saveSettings();
    this.refreshStyles();
    this.plugin.app.workspace.updateOptions();

    const label =
      next === "sentence"
        ? "Sentence"
        : next === "paragraph"
          ? "Paragraph"
          : "Off";
    new Notice(`Focus highlight: ${label}`, 1500);
    return next;
  }

  notifyTypingActivity(): void {
    if (!this.enabled) return;
    for (const doc of this.documents) {
      doc.body?.classList.add(CSS_CLASSES.typing);
    }
    if (this.typingTimerId !== null) {
      window.clearTimeout(this.typingTimerId);
    }
    this.typingTimerId = window.setTimeout(() => {
      this.typingTimerId = null;
      this.revealControls();
    }, TYPING_IDLE_DELAY_MS);
  }

  revealControls(): void {
    if (this.typingTimerId !== null) {
      window.clearTimeout(this.typingTimerId);
      this.typingTimerId = null;
    }
    for (const doc of this.documents) {
      doc.body?.classList.remove(CSS_CLASSES.typing);
    }
  }

  refreshStyles(): void {
    if (!this.enabled) {
      for (const doc of this.documents) {
        this.clearDocumentState(doc);
      }
      this.floatingControls.syncDocuments(this.documents);
      return;
    }

    for (const doc of this.documents) {
      this.syncDocumentState(doc);
    }
    this.floatingControls.refreshLabelsAndVisibility(this.documents);
  }

  async syncSourceModePreference(): Promise<void> {
    if (!this.enabled) return;
    if (this.settings.editor.useSourceMode) {
      const activeLeaf = this.plugin.app.workspace.activeLeaf;
      if (activeLeaf) {
        await this.applySourceModeToLeaf(activeLeaf);
      }
    } else {
      await this.restoreAllLeafModes();
    }
  }

  cleanup(): void {
    if (this.typingTimerId !== null) {
      window.clearTimeout(this.typingTimerId);
      this.typingTimerId = null;
    }
    this.floatingControls.destroy();

    for (const doc of this.documents) {
      this.detachDocumentListeners(doc);
      this.clearDocumentState(doc);
    }
    this.documents.clear();

    if (Platform.isDesktop && document.fullscreenElement) {
      void document.exitFullscreen?.();
    }

    void this.restoreAllLeafModes();
    this.enabled = false;
  }

  private activate(): void {
    for (const doc of this.documents) {
      this.syncDocumentState(doc);
    }

    this.floatingControls.syncDocuments(this.documents);

    if (Platform.isDesktop && this.settings.desktop.ui.fullScreen) {
      void document.body.requestFullscreen?.().catch(() => {
        // Ignore fullscreen permission rejections on platforms that disallow programmatic fullscreen
      });
    }

    if (this.settings.editor.useSourceMode) {
      const activeLeaf = this.plugin.app.workspace.activeLeaf;
      if (activeLeaf) {
        void this.applySourceModeToLeaf(activeLeaf);
      }
    }
  }

  private async deactivate(): Promise<void> {
    this.revealControls();
    this.floatingControls.syncDocuments(this.documents);

    for (const doc of this.documents) {
      this.clearDocumentState(doc);
    }

    if (Platform.isDesktop && document.fullscreenElement) {
      try {
        await document.exitFullscreen?.();
      } catch {
        // Ignore fullscreen exit errors
      }
    }

    await this.restoreAllLeafModes();
  }

  private attachDocumentListeners(doc: Document): void {
    doc.addEventListener("mousemove", this.onMouseMoveBound, { passive: true });
  }

  private detachDocumentListeners(doc: Document): void {
    doc.removeEventListener("mousemove", this.onMouseMoveBound);
  }

  private syncDocumentState(doc: Document): void {
    const body = doc.body;
    if (!body) return;

    this.clearDocumentState(doc);

    const profile = this.getActiveProfile();
    const { typography, typewriter } = profile;
    const { focus, editor } = this.settings;

    body.classList.add(CSS_CLASSES.enabled);

    if (this.isMobile) {
      const ui = this.settings.mobile.ui;
      if (ui.hideViewHeader) body.classList.add(CSS_CLASSES.mobileHideViewHeader);
      if (ui.hideNavbar) body.classList.add(CSS_CLASSES.mobileHideNavbar);
      if (ui.hideMobileToolbar) body.classList.add(CSS_CLASSES.mobileHideToolbar);
      if (ui.hideTitle) body.classList.add(CSS_CLASSES.hideTitle);
    } else {
      const ui = this.settings.desktop.ui;
      if (ui.hideRibbon) body.classList.add(CSS_CLASSES.hideRibbon);
      if (ui.hideTabs) body.classList.add(CSS_CLASSES.hideTabs);
      if (ui.hideStatusBar) body.classList.add(CSS_CLASSES.hideStatusBar);
      if (ui.hideFileHeader) body.classList.add(CSS_CLASSES.hideFileHeader);
      if (ui.hideTitle) body.classList.add(CSS_CLASSES.hideTitle);
      if (ui.hideSideDockLeft) body.classList.add(CSS_CLASSES.hideSideDockLeft);
      if (ui.hideSideDockRight) {
        body.classList.add(CSS_CLASSES.hideSideDockRight);
      }
      if (ui.revealHeaderOnHover && (ui.hideTabs || ui.hideFileHeader)) {
        body.classList.add(CSS_CLASSES.revealHeaderOnHover);
      }
    }

    if (editor.hideProperties) body.classList.add(CSS_CLASSES.hideProperties);
    if (editor.hideGutters) body.classList.add(CSS_CLASSES.hideGutters);
    if (editor.hideBacklinks) body.classList.add(CSS_CLASSES.hideBacklinks);
    if (editor.hideScrollbars) body.classList.add(CSS_CLASSES.hideScrollbars);

    if (editor.accentCaret) body.classList.add(CSS_CLASSES.accentCaret);
    if (editor.hangingMarkdownSyntax) {
      body.classList.add(CSS_CLASSES.hangingSyntax);
    }
    if (editor.muteMarkdownSyntax) body.classList.add(CSS_CLASSES.muteSyntax);

    if (typography.enabled) {
      body.classList.add(CSS_CLASSES.textScaling);
      if (typography.uniformTextSize) {
        body.classList.add(CSS_CLASSES.uniformText);
      }
    }

    if (typography.maxCharsEnabled) {
      body.classList.add(CSS_CLASSES.maxChars);
    }

    if (typewriter.enabled) {
      body.classList.add(CSS_CLASSES.typewriter);
    }

    if (focus.scope === "sentence") {
      body.classList.add(CSS_CLASSES.focusSentence);
    } else if (focus.scope === "paragraph") {
      body.classList.add(CSS_CLASSES.focusParagraph);
    }

    if (focus.smoothTransition) {
      body.classList.add(CSS_CLASSES.smoothTransition);
    }

    const cssVars: Record<string, string> = {
      [CSS_VARS.dimmedOpacity]: String(focus.dimmedOpacity),
      [CSS_VARS.fontSize]: `${typography.fontSize}px`,
      [CSS_VARS.fontFamily]: resolveFontFamily(typography),
      [CSS_VARS.lineHeight]: String(typography.lineHeight),
      [CSS_VARS.paragraphSpacing]: `${typography.paragraphSpacing}em`,
      [CSS_VARS.maxChars]: `${typography.maxChars}ch`,
      [CSS_VARS.paddingX]: `${typography.horizontalPadding}px`,
      [CSS_VARS.typewriterOffset]: String(typewriter.offset),
      [CSS_VARS.caretColor]: editor.accentCaretColor,
    };

    for (const [name, value] of Object.entries(cssVars)) {
      body.style.setProperty(name, value);
    }
  }

  private clearDocumentState(doc: Document): void {
    const body = doc.body;
    if (!body) return;

    body.classList.remove(...ALL_MANAGED_BODY_CLASSES);
    for (const prop of ALL_MANAGED_CSS_VARS) {
      body.style.removeProperty(prop);
    }
  }

  private async applySourceModeToLeaf(leaf: WorkspaceLeaf): Promise<void> {
    const viewState = leaf.getViewState();
    if (viewState.type !== "markdown") {
      return;
    }

    const state = (viewState.state ?? {}) as Record<string, unknown>;
    const prevMode = typeof state.mode === "string" ? state.mode : undefined;
    const prevSource =
      typeof state.source === "boolean" ? state.source : undefined;

    if (!this.savedLeafModes.has(leaf)) {
      this.savedLeafModes.set(leaf, {
        mode: prevMode,
        source: prevSource,
      });
      this.trackedLeaves.add(leaf);
    }

    if (prevMode !== "source" || prevSource !== true) {
      await leaf.setViewState({
        ...viewState,
        state: {
          ...state,
          mode: "source",
          source: true,
        },
      });
    }
  }

  private async restoreAllLeafModes(): Promise<void> {
    const liveLeaves = new Set<WorkspaceLeaf>();
    this.plugin.app.workspace.iterateAllLeaves((leaf) => {
      liveLeaves.add(leaf);
    });

    const leavesToRestore = Array.from(this.trackedLeaves);
    this.trackedLeaves.clear();

    for (const leaf of leavesToRestore) {
      const saved = this.savedLeafModes.get(leaf);
      this.savedLeafModes.delete(leaf);

      if (!saved || !liveLeaves.has(leaf)) {
        continue;
      }

      const viewState = leaf.getViewState();
      if (viewState.type !== "markdown") {
        continue;
      }

      const currentState = (viewState.state ?? {}) as Record<string, unknown>;
      const nextState: Record<string, unknown> = { ...currentState };

      if (saved.mode !== undefined) {
        nextState.mode = saved.mode;
      }
      if (saved.source !== undefined) {
        nextState.source = saved.source;
      } else {
        delete nextState.source;
      }

      await leaf.setViewState({
        ...viewState,
        state: nextState,
      });
    }
  }

  private loadInitialEnabledState(): boolean {
    if (!this.settings.rememberStatePerDevice) {
      return this.settings.enabled;
    }

    const stored = this.loadDeviceEnabledState();
    if (stored !== null) {
      return stored;
    }
    return this.settings.enabled;
  }

  private loadDeviceEnabledState(): boolean | null {
    const safeApp = this.plugin.app as LocalStorageCapableApp;
    try {
      if (typeof safeApp.loadLocalStorage === "function") {
        const val = safeApp.loadLocalStorage(DEVICE_ENABLED_STORAGE_KEY);
        if (typeof val === "boolean") {
          return val;
        }
        return null;
      }

      const storageKey = `${safeApp.appId ?? "default"}-${DEVICE_ENABLED_STORAGE_KEY}`;
      const raw = window.localStorage.getItem(storageKey);
      if (raw === "true") return true;
      if (raw === "false") return false;
    } catch {
      // Ignore storage read issues in restricted environments
    }
    return null;
  }

  private saveDeviceEnabledState(value: boolean): void {
    const safeApp = this.plugin.app as LocalStorageCapableApp;
    try {
      if (typeof safeApp.saveLocalStorage === "function") {
        safeApp.saveLocalStorage(DEVICE_ENABLED_STORAGE_KEY, value);
        return;
      }

      const storageKey = `${safeApp.appId ?? "default"}-${DEVICE_ENABLED_STORAGE_KEY}`;
      window.localStorage.setItem(storageKey, String(value));
    } catch {
      // Ignore storage write issues
    }
  }
}
