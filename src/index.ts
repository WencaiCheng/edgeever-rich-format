import { CodeBlockFormatEngine } from "./core/code-block-engine";
import { FormatHistoryManager } from "./core/format-history";
import { PluginStateStore } from "./core/state-store";
import { resolveEditorFormatBackend } from "./core/storage-adapter";
import { DynamicStyleEngine } from "./core/style-engine";
import { createDefaultFeatureRegistry } from "./features";
import { installFormatLinkClickGuard } from "./host/click-guard";
import { registerPluginCommands } from "./host/commands";
import { FormatController } from "./host/format-controller";
import { installFormatShortcuts } from "./host/shortcuts";
import type { EdgeEverPlugin, PluginContext } from "./types/edgeever-api";
import { ColorPopoverManager } from "./ui/color-popover";
import { SelectionFloatingBar } from "./ui/floating-bar";
import { registerFormatStudioPanel } from "./ui/format-panel";
import { EditorToolbarInjector } from "./ui/toolbar-injector";

const plugin: EdgeEverPlugin = {
  async activate(context: PluginContext) {
    const disposers: Array<() => void> = [];

    const registry = createDefaultFeatureRegistry();
    const store = new PluginStateStore(context);
    const backend = resolveEditorFormatBackend(context);
    const styleEngine = new DynamicStyleEngine(registry);
    const history = new FormatHistoryManager();
    const codeBlockEngine = new CodeBlockFormatEngine(context, registry, {
      onActiveNoteChange: (noteId) => {
        history.setActiveNoteId(noteId);
      },
    });
    const controller = new FormatController(
      context,
      registry,
      backend,
      store,
      styleEngine,
      codeBlockEngine,
      history,
    );

    await store.load();

    // 1. Mount zero-DOM-mutation CSS rendering engines (inline + code block) & click guard
    styleEngine.mount(store.getConfig().highlightStyle);
    disposers.push(() => styleEngine.dispose());

    await codeBlockEngine.mount(store.getConfig().highlightStyle);
    disposers.push(() => codeBlockEngine.dispose());
    disposers.push(() => history.clearAll());

    disposers.push(installFormatLinkClickGuard());

    // 2. Register official EdgeEver API v2 Panel & Commands (always works across updates)
    disposers.push(registerFormatStudioPanel(context, controller));
    disposers.push(registerPluginCommands(context, controller));

    // 3. Mount resilient UI helpers (Editor Toolbar + Selection Floating Bar + Shortcuts)
    const popover = new ColorPopoverManager(controller);
    disposers.push(() => popover.close());

    const toolbarInjector = new EditorToolbarInjector(controller, popover);
    const floatingBar = new SelectionFloatingBar(controller, popover);

    const applyUiMode = () => {
      const { uiMode, highlightStyle } = store.getConfig();
      styleEngine.setHighlightStyle(highlightStyle);
      codeBlockEngine.setHighlightStyle(highlightStyle);
      toolbarInjector.setEnabled(uiMode === "toolbar-and-floating" || uiMode === "toolbar-only");
      floatingBar.setEnabled(uiMode === "toolbar-and-floating" || uiMode === "floating-only");
      toolbarInjector.syncIndicators();
      floatingBar.syncIndicators();
    };

    const initialMode = store.getConfig().uiMode;
    toolbarInjector.mount(initialMode === "toolbar-and-floating" || initialMode === "toolbar-only");
    floatingBar.mount(initialMode === "toolbar-and-floating" || initialMode === "floating-only");
    disposers.push(() => toolbarInjector.dispose());
    disposers.push(() => floatingBar.dispose());

    disposers.push(installFormatShortcuts(controller));
    disposers.push(store.subscribe(applyUiMode));

    // 4. Subscribe to EdgeEver host events (settings, light/dark theme, note lifecycle)
    disposers.push(
      context.events.on("settings.changed", () => {
        void store.reloadConfig();
      }),
    );

    disposers.push(
      context.events.on("theme.changed", (payload) => {
        if (payload && (payload.appearance === "dark" || payload.appearance === "light")) {
          store.setAppearance(payload.appearance);
        }
      }),
    );

    disposers.push(
      context.events.on("note.updated", () => {
        void codeBlockEngine.syncActiveNoteFromEditor();
      }),
    );

    disposers.push(
      context.events.on("note.created", () => {
        void codeBlockEngine.syncActiveNoteFromEditor();
      }),
    );

    disposers.push(
      context.events.on("note.deleted", ({ noteId }) => {
        if (noteId) {
          history.clearNote(noteId);
          void codeBlockEngine.stripNoteFormats(noteId);
        }
      }),
    );

    return () => {
      for (const dispose of disposers.reverse()) {
        try {
          dispose();
        } catch {
          // Ensure all resources clean up safely even if one disposer throws.
        }
      }
    };
  },
};

export default plugin;
