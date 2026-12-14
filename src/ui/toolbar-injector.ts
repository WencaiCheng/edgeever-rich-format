import type { FormatController } from "../host/format-controller";
import type { ColorPopoverManager } from "./color-popover";
import { createFormatControlsGroup, type FormatControlsHandle } from "./control-factory";

const MOUNT_ATTR = "data-ee-rf-toolbar-mounted";

/**
 * Resiliently discovers EdgeEver's rich-text EditorToolbar and mounts the
 * formatting controls inside it.
 *
 * Designed to survive EdgeEver DOM updates:
 * - Uses ARIA `role="toolbar"` and structural heuristics rather than brittle
 *   hashed class names.
 * - Automatically hides/detaches when EdgeEver switches to Markdown source mode.
 * - Never throws if EdgeEver's toolbar layout changes in a future update —
 *   the floating selection bar, commands, and panel remain unaffected.
 */
export class EditorToolbarInjector {
  private observer: MutationObserver | null = null;
  private mountedHandles = new Map<HTMLElement, FormatControlsHandle>();
  private enabled = true;
  private rafId: number | null = null;
  private disposed = false;

  constructor(
    private readonly controller: FormatController,
    private readonly popover: ColorPopoverManager,
  ) {}

  mount(enabled: boolean): void {
    if (typeof document === "undefined") return;
    this.disposed = false;
    this.enabled = enabled;
    this.sync();
    this.startObserver();
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) {
      this.unmountAll();
    } else {
      this.sync();
    }
  }

  syncIndicators(): void {
    for (const handle of this.mountedHandles.values()) {
      handle.syncIndicators();
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    this.unmountAll();
  }

  private startObserver(): void {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed || !this.enabled) return;
      this.scheduleSync();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private scheduleSync(): void {
    if (this.rafId !== null) return;
    const schedule = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame
      : (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 32);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed && this.enabled) {
        this.sync();
      }
    });
  }

  private sync(): void {
    if (typeof document === "undefined") return;
    if (!this.enabled) {
      this.unmountAll();
      return;
    }

    // Prune handles whose host toolbar row was removed by React/note switching
    for (const [hostRow, handle] of this.mountedHandles.entries()) {
      if (!hostRow.isConnected || !this.isRichFormattingToolbarRow(hostRow)) {
        handle.element.remove();
        hostRow.removeAttribute(MOUNT_ATTR);
        this.mountedHandles.delete(hostRow);
      }
    }

    const toolbars = document.querySelectorAll<HTMLElement>('[role="toolbar"]');
    for (const toolbar of toolbars) {
      const row = this.findToolbarButtonRow(toolbar);
      if (!row || !this.isRichFormattingToolbarRow(row)) continue;
      if (this.mountedHandles.has(row)) continue;

      const handle = createFormatControlsGroup(this.controller, this.popover, {
        includeDivider: true,
      });
      handle.element.dataset.eeRfToolbarGroup = "true";

      // Insert right after the inline formatting buttons (Bold/Italic/Strike/Code)
      // when detectable, otherwise append cleanly at the end of the toolbar row.
      const insertAfter = this.findInlineFormatAnchor(row);
      if (insertAfter && insertAfter.parentElement === row) {
        insertAfter.insertAdjacentElement("afterend", handle.element);
      } else {
        row.appendChild(handle.element);
      }

      row.setAttribute(MOUNT_ATTR, "true");
      this.mountedHandles.set(row, handle);
    }
  }

  private findToolbarButtonRow(toolbar: HTMLElement): HTMLElement | null {
    // EdgeEver's EditorToolbar wraps its controls inside MemoEditorToolbarRow
    // (a flex row child containing multiple <button> elements).
    for (const child of Array.from(toolbar.children)) {
      if (!(child instanceof HTMLElement)) continue;
      const buttons = child.querySelectorAll("button");
      if (buttons.length >= 6) {
        return child;
      }
    }
    return null;
  }

  /**
   * Distinguishes EdgeEver's active Rich Text formatting toolbar from Markdown
   * source mode or unrelated toolbars (e.g. diagram/poster toolbars).
   */
  private isRichFormattingToolbarRow(row: HTMLElement): boolean {
    const toolbar = row.closest('[role="toolbar"]');
    if (!toolbar) return false;

    // Must sit in a view that currently hosts a rich-text ProseMirror editor
    // (or have enough standard rich-text buttons like Undo/Redo/Bold/Italic).
    const buttons = Array.from(row.querySelectorAll<HTMLButtonElement>("button")).filter(
      (btn) => !btn.closest('[data-ee-rf-toolbar-group="true"]'),
    );
    if (buttons.length < 8) return false;

    // Verify we are not inside a Markdown source mode view where formatting buttons disappear
    // and ensure a ProseMirror editor exists in the document.
    return Boolean(document.querySelector(".ProseMirror"));
  }

  private findInlineFormatAnchor(row: HTMLElement): HTMLElement | null {
    const buttons = Array.from(row.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.tagName === "BUTTON",
    );
    // Look for inline-code / strikethrough / italic / bold buttons by aria-label
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const label = (buttons[i].getAttribute("aria-label") || "").toLowerCase();
      if (
        label.includes("行内代码")
        || label.includes("inline code")
        || label.includes("删除线")
        || label.includes("strikethrough")
        || label.includes("粗体")
        || label.includes("bold")
      ) {
        return buttons[i];
      }
    }
    return null;
  }

  private unmountAll(): void {
    for (const [hostRow, handle] of this.mountedHandles.entries()) {
      handle.element.remove();
      hostRow.removeAttribute(MOUNT_ATTR);
    }
    this.mountedHandles.clear();
  }
}
