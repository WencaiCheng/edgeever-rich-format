import { TEXT_COLOR_FEATURE_ID, TEXT_HIGHLIGHT_FEATURE_ID } from "../features";
import type { FormatController } from "./format-controller";

function isNonEditorInputTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest(".cm-editor")) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.closest("input, textarea, select"));
}

function isUndoShortcut(event: KeyboardEvent): boolean {
  const mod = event.metaKey || event.ctrlKey;
  return mod && !event.altKey && !event.shiftKey && event.code === "KeyZ";
}

function isRedoShortcut(event: KeyboardEvent): boolean {
  if (event.altKey) return false;
  if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.code === "KeyZ") {
    return true;
  }
  return event.ctrlKey && !event.metaKey && !event.shiftKey && event.code === "KeyY";
}

/**
 * Installs formatting shortcuts AND seamless Undo/Redo shortcut integration:
 *
 * Always active (in rich-text editor):
 * - Cmd/Ctrl+Z: Undo the latest plugin font-color / highlight / clear action
 *   (across paragraphs, blockquotes, inline code, and code blocks) when it is
 *   the most recent edit; otherwise lets EdgeEver's native ProseMirror undo run.
 * - Cmd+Shift+Z / Ctrl+Shift+Z / Ctrl+Y: Redo an undone plugin format action.
 *
 * Optional (controlled by `enable_shortcuts` setting):
 * - Alt+Shift+C: Apply quick/last font color
 * - Alt+Shift+H: Apply quick/last text highlight
 * - Alt+Shift+X: Clear font color & highlight on selection
 */
export function installFormatShortcuts(controller: FormatController): () => void {
  if (typeof document === "undefined") return () => undefined;

  const onManualInput = (event: Event) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !target.closest(".ProseMirror")) return;
    controller.history.markManualEdit();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing) return;

    // 1. Undo / Redo integration (always enabled, never hijacks inputs/CodeMirror)
    if (!isNonEditorInputTarget(event.target) && document.querySelector(".ProseMirror")) {
      if (isUndoShortcut(event) && controller.history.canUndoShortcut()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        void controller.undoLastFormat({ silent: true });
        return;
      }
      if (isRedoShortcut(event) && controller.history.canRedoShortcut()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        void controller.redoLastFormat({ silent: true });
        return;
      }
    }

    // 2. Optional quick-format shortcuts (Alt+Shift+C / H / X)
    if (!controller.store.getConfig().enableShortcuts) return;
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;

    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !target.closest(".ProseMirror, [contenteditable='true']")) return;

    const code = event.code;
    if (code === "KeyC") {
      event.preventDefault();
      void controller.applyQuickFeature(TEXT_COLOR_FEATURE_ID);
    } else if (code === "KeyH") {
      event.preventDefault();
      void controller.applyQuickFeature(TEXT_HIGHLIGHT_FEATURE_ID);
    } else if (code === "KeyX") {
      event.preventDefault();
      void controller.clearAllSelectionFormats();
    }
  };

  document.addEventListener("beforeinput", onManualInput, true);
  document.addEventListener("paste", onManualInput, true);
  document.addEventListener("drop", onManualInput, true);
  document.addEventListener("keydown", onKeyDown, true);

  return () => {
    document.removeEventListener("beforeinput", onManualInput, true);
    document.removeEventListener("paste", onManualInput, true);
    document.removeEventListener("drop", onManualInput, true);
    document.removeEventListener("keydown", onKeyDown, true);
  };
}
