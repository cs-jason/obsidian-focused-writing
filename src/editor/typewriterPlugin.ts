import { Transaction } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { CSS_VARS } from "../constants";
import type { FocusController } from "../types";

const ALLOWED_USER_EVENT_RE = /^(select|input|delete|undo|redo)(\..+)?$/;
const POINTER_SELECT_RE = /^select\.pointer$/;
const TYPING_USER_EVENT_RE = /^(input|delete)(\..+)?$/;
const SCROLL_DEADZONE_PX = 4;
const TOUCH_RESUME_DELAY_MS = 180;
const WHEEL_RESUME_DELAY_MS = 200;

interface TypewriterMetrics {
  bottomPadding: number;
  scrollOffset: number;
  activeLineOffset: number;
}

function isMarkdownEditorView(view: EditorView): boolean {
  if (view.dom.closest(".table-cell-wrapper")) {
    return false;
  }
  return Boolean(view.dom.closest(".markdown-source-view"));
}

class TypewriterViewPlugin {
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;
  private visualViewport: VisualViewport | null = null;
  private userScrollPaused = false;
  private isTouchDown = false;
  private resumeTimerId: number | null = null;
  private lastBottomPadding: number | null = null;

  private readonly onResizeBound = () => {
    if (this.isActive()) {
      this.scheduleSync(true);
    }
  };

  private readonly onTouchStartBound = () => {
    this.isTouchDown = true;
    this.pauseUserScroll();
  };

  private readonly onTouchMoveBound = () => {
    this.isTouchDown = true;
    this.pauseUserScroll();
  };

  private readonly onTouchEndBound = () => {
    this.isTouchDown = false;
    this.scheduleResumeUserScroll(TOUCH_RESUME_DELAY_MS);
  };

  private readonly onWheelBound = () => {
    this.pauseUserScroll();
    this.scheduleResumeUserScroll(WHEEL_RESUME_DELAY_MS);
  };

  constructor(
    private readonly controller: FocusController,
    private readonly view: EditorView,
  ) {
    this.onLoad();
  }

  private onLoad(): void {
    const scroller = this.view.scrollDOM;
    this.resizeObserver = new ResizeObserver(this.onResizeBound);
    this.resizeObserver.observe(scroller);

    const win = this.view.dom.ownerDocument.defaultView;
    if (win?.visualViewport) {
      this.visualViewport = win.visualViewport;
      this.visualViewport.addEventListener("resize", this.onResizeBound);
      this.visualViewport.addEventListener("scroll", this.onResizeBound);
    }

    scroller.addEventListener("touchstart", this.onTouchStartBound, {
      passive: true,
    });
    scroller.addEventListener("touchmove", this.onTouchMoveBound, {
      passive: true,
    });
    scroller.addEventListener("touchend", this.onTouchEndBound, {
      passive: true,
    });
    scroller.addEventListener("touchcancel", this.onTouchEndBound, {
      passive: true,
    });
    scroller.addEventListener("wheel", this.onWheelBound, { passive: true });

    this.onReconfigured();
  }

  destroy(): void {
    this.destroyed = true;

    if (this.resumeTimerId !== null) {
      window.clearTimeout(this.resumeTimerId);
      this.resumeTimerId = null;
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.visualViewport) {
      this.visualViewport.removeEventListener("resize", this.onResizeBound);
      this.visualViewport.removeEventListener("scroll", this.onResizeBound);
      this.visualViewport = null;
    }

    const scroller = this.view.scrollDOM;
    scroller.removeEventListener("touchstart", this.onTouchStartBound);
    scroller.removeEventListener("touchmove", this.onTouchMoveBound);
    scroller.removeEventListener("touchend", this.onTouchEndBound);
    scroller.removeEventListener("touchcancel", this.onTouchEndBound);
    scroller.removeEventListener("wheel", this.onWheelBound);

    this.clearBottomPadding();
  }

  update(update: ViewUpdate): void {
    if (!isMarkdownEditorView(this.view)) {
      return;
    }

    let reconfigured = false;
    const userEvents: string[] = [];

    for (const tr of update.transactions) {
      if (tr.reconfigured) {
        reconfigured = true;
      }
      const userEvent = tr.annotation(Transaction.userEvent);
      if (userEvent !== undefined) {
        userEvents.push(userEvent);
      }
    }

    if (reconfigured) {
      this.onReconfigured();
    }

    if (!this.controller.isEnabled) {
      return;
    }

    const hasTyping = userEvents.some((ev) => TYPING_USER_EVENT_RE.test(ev));
    if (hasTyping) {
      this.controller.notifyTypingActivity();
      this.userScrollPaused = false;
      this.isTouchDown = false;
      if (this.resumeTimerId !== null) {
        window.clearTimeout(this.resumeTimerId);
        this.resumeTimerId = null;
      }
    }

    if (!this.isActive() || userEvents.length === 0) {
      return;
    }

    const shouldRecenter = userEvents.every(
      (ev) => ALLOWED_USER_EVENT_RE.test(ev) && !POINTER_SELECT_RE.test(ev),
    );
    if (shouldRecenter && !this.userScrollPaused && !this.isTouchDown) {
      this.scheduleSync(false);
    }
  }

  private isActive(): boolean {
    return (
      !this.destroyed &&
      this.controller.isEnabled &&
      this.controller.getActiveTypewriter().enabled &&
      isMarkdownEditorView(this.view)
    );
  }

  private onReconfigured(): void {
    if (!this.isActive()) {
      this.clearBottomPadding();
      return;
    }
    this.scheduleSync(true);
  }

  private pauseUserScroll(): void {
    this.userScrollPaused = true;
    if (this.resumeTimerId !== null) {
      window.clearTimeout(this.resumeTimerId);
      this.resumeTimerId = null;
    }
  }

  private scheduleResumeUserScroll(delayMs: number): void {
    if (this.resumeTimerId !== null) {
      window.clearTimeout(this.resumeTimerId);
    }
    this.resumeTimerId = window.setTimeout(() => {
      this.resumeTimerId = null;
      if (!this.isTouchDown) {
        this.userScrollPaused = false;
      }
    }, delayMs);
  }

  private scheduleSync(updatePadding: boolean): void {
    this.view.requestMeasure({
      key: updatePadding
        ? "FocusedWritingTypewriterExternal"
        : "FocusedWritingTypewriterTyping",
      read: () => this.measureMetrics(),
      write: (metrics) => {
        if (!metrics || this.destroyed || !this.isActive()) {
          return;
        }
        const doc = this.view.dom.ownerDocument;
        const win = doc.defaultView ?? window;
        win.requestAnimationFrame(() => {
          if (this.destroyed || !this.isActive()) {
            return;
          }
          if (updatePadding) {
            this.applyBottomPadding(metrics.bottomPadding);
          }
          if (!this.userScrollPaused && !this.isTouchDown) {
            const delta = Math.abs(
              metrics.activeLineOffset - metrics.scrollOffset,
            );
            if (delta > SCROLL_DEADZONE_PX) {
              this.recenter(metrics.scrollOffset);
            }
          }
        });
      },
    });
  }

  private measureMetrics(): TypewriterMetrics | null {
    if (this.destroyed) {
      return null;
    }

    const head = this.view.state.selection.main.head;
    const coords = this.view.coordsAtPos(head);
    if (!coords) {
      return null;
    }

    const scroller = this.view.scrollDOM;
    const scrollerRect = scroller.getBoundingClientRect();
    if (scrollerRect.height <= 0) {
      return null;
    }

    const doc = this.view.dom.ownerDocument;
    const win = doc.defaultView;

    let visibleTop = scrollerRect.top;
    let visibleBottom = scrollerRect.bottom;

    if (win?.visualViewport) {
      const vv = win.visualViewport;
      const vvTop = vv.offsetTop;
      const vvBottom = vv.offsetTop + vv.height;
      visibleTop = Math.max(visibleTop, vvTop);
      visibleBottom = Math.min(visibleBottom, vvBottom);
    }

    // Account for visible mobile editing toolbar overlaying the bottom of the screen
    if (this.controller.isMobile) {
      const toolbar = doc.querySelector<HTMLElement>(".mobile-toolbar");
      if (toolbar && win) {
        const style = win.getComputedStyle(toolbar);
        if (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          style.opacity !== "0"
        ) {
          const toolbarRect = toolbar.getBoundingClientRect();
          if (
            toolbarRect.height > 0 &&
            toolbarRect.top < visibleBottom &&
            toolbarRect.bottom > visibleTop
          ) {
            visibleBottom = Math.min(visibleBottom, toolbarRect.top);
          }
        }
      }
    }

    const effectiveHeight = Math.max(0, visibleBottom - visibleTop);
    if (effectiveHeight <= 0) {
      return null;
    }

    const lineHeight = this.resolveLineHeight(coords.bottom - coords.top);
    const ratio = this.controller.getActiveTypewriter().offset;
    const targetWithinVisible = effectiveHeight * ratio;
    const desiredTopRelativeToScroller =
      visibleTop - scrollerRect.top + targetWithinVisible;

    const activeLineOffset = coords.top - scrollerRect.top;
    const scrollOffset =
      activeLineOffset < 0
        ? 0
        : scroller.scrollTop + activeLineOffset < desiredTopRelativeToScroller
          ? Math.min(
              desiredTopRelativeToScroller,
              scroller.scrollTop + activeLineOffset,
            )
          : desiredTopRelativeToScroller;

    const bottomPadding = Math.max(
      0,
      Math.round(
        scroller.clientHeight - desiredTopRelativeToScroller - lineHeight,
      ),
    );

    return {
      bottomPadding,
      scrollOffset: Math.max(0, scrollOffset),
      activeLineOffset,
    };
  }

  private resolveLineHeight(coordsHeight: number): number {
    const activeLine = this.view.contentDOM.querySelector(".cm-active.cm-line");
    if (activeLine) {
      const win = this.view.dom.ownerDocument.defaultView ?? window;
      const raw = win.getComputedStyle(activeLine).lineHeight;
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.max(parsed, coordsHeight);
      }
    }
    return coordsHeight > 0 ? coordsHeight : 24;
  }

  private recenter(yMargin: number): void {
    const head = this.view.state.selection.main.head;
    const effect = EditorView.scrollIntoView(head, {
      y: "start",
      yMargin,
    });
    this.view.dispatch(this.view.state.update({ effects: effect }));
  }

  private applyBottomPadding(px: number): void {
    if (this.lastBottomPadding === px) {
      return;
    }
    this.lastBottomPadding = px;
    this.view.dom.style.setProperty(CSS_VARS.bottomPadding, `${px}px`);
  }

  private clearBottomPadding(): void {
    if (this.lastBottomPadding === null) {
      return;
    }
    this.lastBottomPadding = null;
    this.view.dom.style.removeProperty(CSS_VARS.bottomPadding);
  }
}

export function createTypewriterExtension(controller: FocusController) {
  return ViewPlugin.define((view) => new TypewriterViewPlugin(controller, view));
}
