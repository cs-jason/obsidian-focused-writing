import { MarkdownView, setIcon, type WorkspaceLeaf } from "obsidian";
import type { FocusController, FocusScope } from "../types";
import { countWords, estimateReadingMinutes } from "../utils/wordCount";

interface DocumentMount {
  revealZoneEl: HTMLElement | null;
  mobilePillEl: HTMLElement | null;
  scopeBtnEl: HTMLButtonElement | null;
  wordCounterEl: HTMLElement | null;
}

const SCOPE_LABELS: Record<FocusScope, string> = {
  sentence: "Sentence",
  paragraph: "Paragraph",
  off: "Off",
};

const SCOPE_ICONS: Record<FocusScope, string> = {
  sentence: "scan",
  paragraph: "pilcrow",
  off: "eye-off",
};

export class FloatingControlsManager {
  private readonly mounts = new Map<Document, DocumentMount>();
  private readonly sessionBaselineByPath = new Map<string, number>();
  private wordCountTimer: number | null = null;

  constructor(
    private readonly controller: FocusController,
    private readonly getActiveMarkdownView: () => MarkdownView | null,
    private readonly onRevealControls: () => void,
  ) {}

  syncDocuments(documents: Iterable<Document>): void {
    const activeDocs = new Set(documents);

    for (const [doc] of this.mounts) {
      if (!activeDocs.has(doc)) {
        this.unmountDocument(doc);
      }
    }

    if (!this.controller.isEnabled) {
      this.unmountAll();
      this.sessionBaselineByPath.clear();
      return;
    }

    for (const doc of activeDocs) {
      this.syncDocument(doc);
    }

    this.updateWordCountNow();
  }

  refreshLabelsAndVisibility(documents: Iterable<Document>): void {
    this.syncDocuments(documents);
  }

  scheduleWordCountUpdate(): void {
    if (!this.controller.isEnabled || !this.controller.settings.wordCounter.enabled) {
      return;
    }
    if (this.wordCountTimer !== null) {
      window.clearTimeout(this.wordCountTimer);
    }
    this.wordCountTimer = window.setTimeout(() => {
      this.wordCountTimer = null;
      this.updateWordCountNow();
    }, 250);
  }

  handleLeafChange(leaf: WorkspaceLeaf | null): void {
    if (!this.controller.isEnabled) {
      return;
    }
    if (leaf && leaf.view instanceof MarkdownView) {
      this.ensureSessionBaseline(leaf.view);
    }
    this.updateWordCountNow();
  }

  destroy(): void {
    if (this.wordCountTimer !== null) {
      window.clearTimeout(this.wordCountTimer);
      this.wordCountTimer = null;
    }
    this.unmountAll();
    this.sessionBaselineByPath.clear();
  }

  private unmountAll(): void {
    for (const doc of Array.from(this.mounts.keys())) {
      this.unmountDocument(doc);
    }
  }

  private unmountDocument(doc: Document): void {
    const mount = this.mounts.get(doc);
    if (!mount) return;
    mount.revealZoneEl?.remove();
    mount.mobilePillEl?.remove();
    mount.wordCounterEl?.remove();
    this.mounts.delete(doc);
  }

  private syncDocument(doc: Document): void {
    const isMainDocument = doc === activeDocument;
    const { mobile, wordCounter, focus } = this.controller.settings;

    const shouldShowMobilePill =
      isMainDocument &&
      this.controller.isMobile &&
      mobile.ui.showFloatingExitPill &&
      (mobile.ui.hideViewHeader ||
        mobile.ui.hideNavbar ||
        mobile.ui.hideMobileToolbar);

    const shouldShowWordCounter = wordCounter.enabled;

    let mount = this.mounts.get(doc);
    if (!mount) {
      mount = {
        revealZoneEl: null,
        mobilePillEl: null,
        scopeBtnEl: null,
        wordCounterEl: null,
      };
      this.mounts.set(doc, mount);
    }

    const body = doc.body;
    if (!body) return;

    // Mobile reveal strip + pill
    if (shouldShowMobilePill) {
      if (!mount.revealZoneEl) {
        const revealZone = doc.createElement("div");
        revealZone.className = "focused-writing-mobile-reveal-zone";
        revealZone.setAttribute("aria-hidden", "true");
        revealZone.addEventListener("click", () => {
          this.onRevealControls();
        });
        body.appendChild(revealZone);
        mount.revealZoneEl = revealZone;
      }

      if (!mount.mobilePillEl) {
        const pill = doc.createElement("div");
        pill.className = "focused-writing-mobile-pill";
        pill.setAttribute("role", "toolbar");
        pill.setAttribute("aria-label", "Focused writing controls");

        const scopeBtn = doc.createElement("button");
        scopeBtn.type = "button";
        scopeBtn.className = "focused-writing-pill-btn focused-writing-pill-scope";
        scopeBtn.addEventListener("click", () => {
          this.onRevealControls();
          void this.controller.cycleFocusScope();
        });

        const exitBtn = doc.createElement("button");
        exitBtn.type = "button";
        exitBtn.className = "focused-writing-pill-btn focused-writing-pill-exit";
        exitBtn.setAttribute("aria-label", "Exit focused writing");
        setIcon(exitBtn, "x");
        exitBtn.addEventListener("click", () => {
          void this.controller.setEnabled(false);
        });

        pill.appendChild(scopeBtn);
        pill.appendChild(exitBtn);
        body.appendChild(pill);

        mount.mobilePillEl = pill;
        mount.scopeBtnEl = scopeBtn;
      }

      mount.mobilePillEl.classList.toggle(
        "focused-writing-mobile-pill--auto-fade",
        mobile.ui.autoFadeOnTyping,
      );

      if (mount.scopeBtnEl) {
        this.renderScopeButton(mount.scopeBtnEl, doc, focus.scope);
      }
    } else {
      mount.revealZoneEl?.remove();
      mount.revealZoneEl = null;
      mount.mobilePillEl?.remove();
      mount.mobilePillEl = null;
      mount.scopeBtnEl = null;
    }

    // Word counter pill
    if (shouldShowWordCounter) {
      if (!mount.wordCounterEl) {
        const counter = doc.createElement("div");
        counter.className = "focused-writing-word-counter";
        counter.setAttribute("role", "status");
        counter.setAttribute("aria-live", "off");
        counter.addEventListener("click", () => {
          this.onRevealControls();
        });
        body.appendChild(counter);
        mount.wordCounterEl = counter;
      }

      mount.wordCounterEl.classList.toggle(
        "focused-writing-word-counter--fade",
        wordCounter.fadeWhileTyping,
      );
      mount.wordCounterEl.classList.toggle(
        "focused-writing-word-counter--above-navbar",
        this.controller.isMobile && !mobile.ui.hideNavbar,
      );
      mount.wordCounterEl.classList.toggle(
        "focused-writing-word-counter--above-toolbar",
        this.controller.isMobile && !mobile.ui.hideMobileToolbar,
      );
    } else {
      mount.wordCounterEl?.remove();
      mount.wordCounterEl = null;
    }
  }

  private renderScopeButton(
    btn: HTMLButtonElement,
    doc: Document,
    scope: FocusScope,
  ): void {
    btn.empty();
    const iconSpan = doc.createElement("span");
    iconSpan.className = "focused-writing-pill-icon";
    setIcon(iconSpan, SCOPE_ICONS[scope]);
    const labelSpan = doc.createElement("span");
    labelSpan.className = "focused-writing-pill-label";
    labelSpan.textContent = SCOPE_LABELS[scope];
    btn.appendChild(iconSpan);
    btn.appendChild(labelSpan);
    btn.setAttribute("aria-label", `Focus scope: ${SCOPE_LABELS[scope]} (tap to cycle)`);
  }

  private ensureSessionBaseline(view: MarkdownView): number {
    const key = view.file?.path ?? "__untitled__";
    const existing = this.sessionBaselineByPath.get(key);
    if (existing !== undefined) {
      return existing;
    }
    const initialCount = countWords(view.editor.getValue());
    this.sessionBaselineByPath.set(key, initialCount);
    return initialCount;
  }

  private updateWordCountNow(): void {
    if (!this.controller.isEnabled || !this.controller.settings.wordCounter.enabled) {
      return;
    }

    const view = this.getActiveMarkdownView();
    let text = "";

    if (view) {
      const content = view.editor.getValue();
      const words = countWords(content);
      const wc = this.controller.settings.wordCounter;
      const parts: string[] = [`${words} ${words === 1 ? "word" : "words"}`];

      if (wc.showReadingTime) {
        const mins = estimateReadingMinutes(words, wc.wordsPerMinute);
        parts.push(`${mins} min`);
      }

      if (wc.showSessionWords) {
        const baseline = this.ensureSessionBaseline(view);
        const delta = words - baseline;
        if (delta > 0) {
          parts.push(`+${delta}`);
        } else if (delta < 0) {
          parts.push(`${delta}`);
        }
      }

      text = parts.join(" · ");
    }

    for (const mount of this.mounts.values()) {
      if (!mount.wordCounterEl) continue;
      if (!text) {
        mount.wordCounterEl.classList.add("focused-writing-word-counter--hidden");
      } else {
        mount.wordCounterEl.classList.remove("focused-writing-word-counter--hidden");
        mount.wordCounterEl.textContent = text;
      }
    }
  }
}
