import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
  EdgeEverPlugin,
  PluginCommand,
  PluginContext,
  PluginPanel,
  PluginSettingValue,
} from "../src/types/edgeever-api";

const ROOT = resolve(import.meta.dir, "..");

function createMockContext(initialSelection: string, initialDoc: string) {
  let selectionMarkdown = initialSelection;
  let documentMarkdown = initialDoc;
  const notices: string[] = [];
  const commands = new Map<string, PluginCommand>();
  const panels = new Map<string, PluginPanel>();
  const openedPanels: string[] = [];
  const storage = new Map<string, unknown>();
  const settings = new Map<string, PluginSettingValue>([
    ["ui_mode", "commands-only"],
    ["default_text_color", "red"],
    ["default_highlight_color", "yellow"],
    ["highlight_style", "soft"],
    ["custom_colors", "#e11d48, #0ea5e9"],
    ["enable_shortcuts", true],
  ]);

  const context: PluginContext = {
    commands: {
      register(command) {
        commands.set(command.id, command);
        return () => {
          commands.delete(command.id);
        };
      },
    },
    editor: {
      async getSelection() {
        return {
          noteId: "note_1",
          from: 0,
          to: selectionMarkdown.length,
          empty: selectionMarkdown.length === 0,
          text: selectionMarkdown,
          contentMarkdown: selectionMarkdown,
        };
      },
      async getDocument() {
        return {
          noteId: "note_1",
          contentMarkdown: documentMarkdown,
          hasUnsavedChanges: false,
        };
      },
      async replaceSelection(next) {
        selectionMarkdown = next;
      },
      async insertAtCursor(next) {
        selectionMarkdown += next;
      },
      async editMarkdown(edits) {
        let content = documentMarkdown;
        for (const edit of [...edits].sort((a, b) => b.from - a.from)) {
          content = content.slice(0, edit.from) + edit.text + content.slice(edit.to);
        }
        documentMarkdown = content;
        return { noteId: "note_1", contentMarkdown: documentMarkdown, hasUnsavedChanges: true };
      },
    },
    ui: {
      showNotice(msg) {
        notices.push(msg);
      },
      theme: {
        get: () => ({ appearance: "light" }),
      },
      panels: {
        register(panel) {
          panels.set(panel.id, panel);
          return () => {
            panels.delete(panel.id);
          };
        },
        open(id) {
          openedPanels.push(id);
        },
      },
    },
    settings: {
      async get(key) {
        return settings.get(key) ?? null;
      },
      async set(key, value) {
        settings.set(key, value);
      },
      async remove(key) {
        settings.delete(key);
      },
    },
    storage: {
      async get<T>(key: string) {
        return (storage.get(key) as T) ?? null;
      },
      async set(key, value) {
        storage.set(key, value);
      },
      async remove(key) {
        storage.delete(key);
      },
    },
    events: {
      on() {
        return () => undefined;
      },
    },
  };

  return {
    context,
    commands,
    panels,
    openedPanels,
    notices,
    getSelectionMarkdown: () => selectionMarkdown,
    getDocumentMarkdown: () => documentMarkdown,
  };
}

describe("built plugin bundle & manifest contract", () => {
  test("manifest.json conforms to EdgeEver Plugin API v2 structure", () => {
    const manifest = JSON.parse(readFileSync(resolve(ROOT, "manifest.json"), "utf8"));
    expect(manifest.type).toBe("plugin");
    expect(manifest.apiVersion).toBe("2");
    expect(manifest.settingsUi).toBe("host");
    expect(manifest.entry).toBe("./main.js");
    expect(manifest.platforms).toEqual(["web", "desktop"]);
    expect(Array.isArray(manifest.settings?.fields)).toBe(true);
    expect(manifest.settings.fields.length).toBeGreaterThan(0);
    expect(manifest.locales?.["zh-CN"]?.name).toBeTruthy();
  });

  test("bundled main.js activates, executes commands end-to-end, and cleans up cleanly", async () => {
    const mod = (await import(resolve(ROOT, "main.js"))) as { default: EdgeEverPlugin };
    expect(typeof mod.default?.activate).toBe("function");

    const mock = createMockContext(
      "需要重点标记的文本",
      "段落一 [测试](#eefmt?fg=red) 与 [链接](https://edgeever.com)",
    );

    const dispose = await mod.default.activate(mock.context);
    expect(mock.commands.has("open-format-panel")).toBe(true);
    expect(mock.commands.has("apply-quick-font-color")).toBe(true);
    expect(mock.commands.has("apply-quick-highlight")).toBe(true);
    expect(mock.commands.has("clear-selection-styles")).toBe(true);
    expect(mock.commands.has("strip-note-styles")).toBe(true);
    expect(mock.commands.has("undo-format")).toBe(true);
    expect(mock.commands.has("redo-format")).toBe(true);
    expect(mock.panels.has("rich-format-studio")).toBe(true);

    // Apply quick font color -> red
    await mock.commands.get("apply-quick-font-color")!.run();
    expect(mock.getSelectionMarkdown()).toBe("[需要重点标记的文本](#eefmt?fg=red)");

    // Add quick highlight -> yellow (preserves red)
    await mock.commands.get("apply-quick-highlight")!.run();
    expect(mock.getSelectionMarkdown()).toBe("[需要重点标记的文本](#eefmt?bg=yellow&fg=red)");

    // Clear selection styles -> back to plain text
    await mock.commands.get("clear-selection-styles")!.run();
    expect(mock.getSelectionMarkdown()).toBe("需要重点标记的文本");

    // Strip all note styles -> preserves real link
    await mock.commands.get("strip-note-styles")!.run();
    expect(mock.getDocumentMarkdown()).toBe("段落一 测试 与 [链接](https://edgeever.com)");

    // Open format studio panel
    await mock.commands.get("open-format-panel")!.run();
    expect(mock.openedPanels).toEqual(["rich-format-studio"]);

    // Deactivate cleans up all commands & panels
    if (typeof dispose === "function") dispose();
    expect(mock.commands.size).toBe(0);
    expect(mock.panels.size).toBe(0);
  });
});
