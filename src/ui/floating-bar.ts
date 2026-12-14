import type { FormatController } from "../host/format-controller";
import type { ColorPopoverManager } from "./color-popover";
import { createFormatControlsGroup, type FormatControlsHandle } from "./control-factory";

/**
 * Selection-triggered floating formatting mini-bar.
 *
 * Works with ZERO dependence on EdgeEver's toolbar DOM structure — positioned
 * cleanly below the selected text so it never overlaps EdgeEver's built-in
 * BubbleMenu AI actions (which appear above the selection).
 */
export class SelectionFloatingBar {
  private barEl: HTMLDivElement | null = null;
  private controlsHandle: FormatControlsHandle | null = null;
  private enabled = true;
  private timer: number | null = null;
  private cleanupListeners: (() => void) | null = null;

  constructor(
    private readonly controller: FormatController,
    private readonly popover: ColorPopoverManager,
  ) {}

  mount(enabled: boolean): void {
    if (typeof document === "undefined") return;
    this.enabled = enabled;
    this.attachListeners();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.hide();
    }
  }

  syncIndicators(): void {
    this.controlsHandle?.syncIndicators();
  }

  hide(): void {
    if (this.barEl) {
      this.barEl.style.display = "none";
    }
  }

  dispose(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.cleanupListeners?.();
    this.cleanupListeners = null;
    this.barEl?.remove();
    this.barEl = null;
    this.controlsHandle = null;
  }

  private attachListeners(): void {
    const scheduleUpdate = () => {
      if (!this.enabled) {
        this.hide();
        return;
      }
      if (this.timer !== null) window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.timer = null;
        this.updateFromSelection();
      }, 60);
    };

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target;
      if (this.barEl && target instanceof Node && this.barEl.contains(target)) return;
      if (this.popover.containsTarget(target)) return;
      this.hide();
    };

    const onScroll = () => {
      if (!this.popover.isOpen()) {
        this.hide();
      }
    };

    document.addEventListener("selectionchange", scheduleUpdate);
    document.addEventListener("mouseup", scheduleUpdate);
    document.addEventListener("keyup", scheduleUpdate);
    document.addEventListener("mousedown", onMouseDown, true);
    window.addEventListener("scroll", onScroll, true);

    this.cleanupListeners = () => {
      document.removeEventListener("selectionchange", scheduleUpdate);
      document.removeEventListener("mouseup", scheduleUpdate);
      document.removeEventListener("keyup", scheduleUpdate);
      document.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }

  private updateFromSelection(): void {
    if (!this.enabled || typeof window === "undefined") {
      this.hide();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !sel.toString().trim()) {
      if (!this.popover.isOpen()) {
        this.hide();
      }
      return;
    }

    const range = sel.getRangeAt(0);
    const editorRoot = this.findEditableRichEditor(range.commonAncestorContainer);
    if (!editorRoot) {
      this.hide();
      return;
    }

    const rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      this.hide();
      return;
    }

    this.ensureBarMounted();
    if (!this.barEl) return;

    this.barEl.style.display = "inline-flex";
    const barWidth = this.barEl.offsetWidth || 136;
    const barHeight = this.barEl.offsetHeight || 36;
    const margin = 8;

    let left = rect.left + rect.width / 2 - barWidth / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - barWidth - margin));

    // Place below selection by default to avoid colliding with EdgeEver's BubbleMenu above.
    let top = rect.bottom + 8;
    if (top + barHeight > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - barHeight - 10);
    }

    this.barEl.style.left = `${Math.round(left)}px`;
    this.barEl.style.top = `${Math.round(top)}px`;
  }

  private findEditableRichEditor(node: Node): HTMLElement | null {
    const el = node instanceof HTMLElement ? node : node.parentElement;
    if (!el) return null;
    // Skip CodeMirror (Markdown source mode) or inputs/textareas
    if (el.closest(".cm-editor, textarea, input, .ee-rf-popover, .ee-rf-floating-bar")) {
      return null;
    }
    const proseMirror = el.closest<HTMLElement>(".ProseMirror[contenteditable='true']");
    if (proseMirror) return proseMirror;
    return el.closest<HTMLElement>("[contenteditable='true']");
  }

  private ensureBarMounted(): void {
    if (this.barEl) return;
    const bar = document.createElement("div");
    bar.className = "ee-rf-floating-bar";
    bar.dataset.eeRfFloatingBar = "true";
    bar.style.display = "none";

    const handle = createFormatControlsGroup(this.controller, this.popover, {
      includeDivider: false,
    });
    bar.appendChild(handle.element);
    document.body.appendChild(bar);

    this.barEl = bar;
    this.controlsHandle = handle;
  }
}
