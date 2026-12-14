import { TEXT_COLOR_FEATURE_ID, TEXT_HIGHLIGHT_FEATURE_ID } from "../features";
import type { FormatController } from "./format-controller";
import { getMessages } from "../i18n";
import { FORMAT_PANEL_ID } from "../ui/format-panel";
import type { PluginContext } from "../types/edgeever-api";

export function registerPluginCommands(
  context: PluginContext,
  controller: FormatController,
): () => void {
  const messages = getMessages();
  const disposers: Array<() => void> = [];

  disposers.push(
    context.commands.register({
      id: "open-format-panel",
      title: messages.openPalettePanel,
      async run() {
        await context.ui.panels.open(FORMAT_PANEL_ID);
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "apply-quick-font-color",
      title: messages.quickFontColorCmd,
      async run() {
        await controller.applyQuickFeature(TEXT_COLOR_FEATURE_ID);
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "apply-quick-highlight",
      title: messages.quickHighlightCmd,
      async run() {
        await controller.applyQuickFeature(TEXT_HIGHLIGHT_FEATURE_ID);
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "clear-selection-styles",
      title: messages.clearSelectionStyleCmd,
      async run() {
        await controller.clearAllSelectionFormats();
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "strip-note-styles",
      title: messages.stripNoteStylesCmd,
      async run() {
        await controller.stripCurrentNoteFormats();
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "undo-format",
      title: messages.undoFormatCmd,
      async run() {
        await controller.undoLastFormat();
      },
    }),
  );

  disposers.push(
    context.commands.register({
      id: "redo-format",
      title: messages.redoFormatCmd,
      async run() {
        await controller.redoLastFormat();
      },
    }),
  );

  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose();
      } catch {
        // Ignore cleanup errors.
      }
    }
  };
}
