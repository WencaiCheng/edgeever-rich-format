import { TEXT_COLOR_FEATURE_ID, TEXT_HIGHLIGHT_FEATURE_ID } from "../features";
import type { FormatController } from "./format-controller";

/**
 * Installs optional keyboard shortcuts when editing inside EdgeEver's rich text editor:
 * - Alt+Shift+C: Apply quick/last font color
 * - Alt+Shift+H: Apply quick/last text highlight
 * - Alt+Shift+X: Clear font color & highlight on selection
 */
export function installFormatShortcuts(controller: FormatController): () => void {
  if (typeof document === "undefined") return () => undefined;

  const onKeyDown = (event: KeyboardEvent) => {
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

  document.addEventListener("keydown", onKeyDown, true);
  return () => {
    document.removeEventListener("keydown", onKeyDown, true);
  };
}
