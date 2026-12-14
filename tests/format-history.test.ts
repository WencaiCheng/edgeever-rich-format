import { describe, expect, test } from "bun:test";
import { CodeBlockFormatEngine } from "../src/core/code-block-engine";
import { FormatHistoryManager } from "../src/core/format-history";
import { PluginStateStore } from "../src/core/state-store";
import { MarkdownFragmentBackend } from "../src/core/storage-adapter";
import { DynamicStyleEngine } from "../src/core/style-engine";
import { createDefaultFeatureRegistry } from "../src/features";
import { FormatController } from "../src/host/format-controller";
import type { PluginContext } from "../src/types/edgeever-api";

function createTestHarness(initialDoc: string, initialSelection: string) {
  let noteId = "note_1";
  let docMarkdown = initialDoc;
  let selectionMarkdown = initialSelection;
  const storage = new Map<string, unknown>();
  const notices: string[] = [];

  const context: PluginContext = {
    commands: { register: () => () => undefined },
    editor: {
      async getSelection() {
        return {
          noteId,
          from: 0,
          to: selectionMarkdown.length,
          empty: selectionMarkdown.length === 0,
          text: selectionMarkdown,
          contentMarkdown: selectionMarkdown,
        };
      },
      async getDocument() {
        return { noteId, contentMarkdown: docMarkdown, hasUnsavedChanges: false };
      },
      async replaceSelection(next) {
        docMarkdown = docMarkdown.replace(selectionMarkdown, next);
        selectionMarkdown = next;
      },
      async insertAtCursor(next) {
        docMarkdown += next;
      },
      async editMarkdown(edits) {
        for (const edit of [...edits].sort((a, b) => b.from - a.from)) {
          docMarkdown = docMarkdown.slice(0, edit.from) + edit.text + docMarkdown.slice(edit.to);
        }
        return { noteId, contentMarkdown: docMarkdown, hasUnsavedChanges: true };
      },
    },
    ui: {
      showNotice: (m) => notices.push(m),
      theme: { get: () => ({ appearance: "light" }) },
      panels: { register: () => () => undefined, open: () => undefined },
    },
    settings: {
      get: async () => null,
      set: async () => undefined,
      remove: async () => undefined,
    },
    storage: {
      get: async <T>(k: string) => (storage.get(k) as T) ?? null,
      set: async (k, v) => {
        storage.set(k, v);
      },
      remove: async (k) => {
        storage.delete(k);
      },
    },
    events: { on: () => () => undefined },
  };

  const registry = createDefaultFeatureRegistry();
  const store = new PluginStateStore(context);
  const backend = new MarkdownFragmentBackend(context);
  const styleEngine = new DynamicStyleEngine(registry);
  const history = new FormatHistoryManager();
  const codeBlockEngine = new CodeBlockFormatEngine(context, registry);
  const controller = new FormatController(
    context,
    registry,
    backend,
    store,
    styleEngine,
    codeBlockEngine,
    history,
  );

  return {
    controller,
    history,
    codeBlockEngine,
    notices,
    getDoc: () => docMarkdown,
    setDoc: (next: string) => {
      docMarkdown = next;
    },
    setNoteId: (next: string) => {
      noteId = next;
      history.setActiveNoteId(next);
    },
  };
}

describe("format undo & redo history", () => {
  test("undoes and redoes chained font color and highlight on Markdown text", async () => {
    const h = createTestHarness("前缀 重点文本 后缀", "重点文本");

    expect(await h.controller.applyFeatureValue("text-color", "red")).toBe(true);
    expect(h.getDoc()).toBe("前缀 [重点文本](#eefmt?fg=red) 后缀");
    expect(h.history.canUndoShortcut()).toBe(true);

    expect(await h.controller.applyFeatureValue("text-highlight", "yellow")).toBe(true);
    expect(h.getDoc()).toBe("前缀 [重点文本](#eefmt?bg=yellow&fg=red) 后缀");

    // 1st Undo -> removes highlight, restores red only
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(true);
    expect(h.getDoc()).toBe("前缀 [重点文本](#eefmt?fg=red) 后缀");

    // 2nd Undo -> removes red, restores original plain text
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(true);
    expect(h.getDoc()).toBe("前缀 重点文本 后缀");
    expect(h.history.canUndoShortcut()).toBe(false);

    // 1st Redo -> restores red
    expect(h.history.canRedoShortcut()).toBe(true);
    expect(await h.controller.redoLastFormat({ silent: true })).toBe(true);
    expect(h.getDoc()).toBe("前缀 [重点文本](#eefmt?fg=red) 后缀");

    // 2nd Redo -> restores red + yellow
    expect(await h.controller.redoLastFormat({ silent: true })).toBe(true);
    expect(h.getDoc()).toBe("前缀 [重点文本](#eefmt?bg=yellow&fg=red) 后缀");
  });

  test("undoes and redoes font color and highlight inside code blocks", async () => {
    const h = createTestHarness("```ts\nconst answer = 42;\n```", "");
    await h.codeBlockEngine.mount("soft");

    const codeSel = {
      codeElement: {} as HTMLElement,
      blockIndex: 0,
      blockText: "const answer = 42;",
      start: 6,
      end: 12,
      snippet: "answer",
    };

    expect(await h.controller.applyFeatureValue("text-color", "blue", { codeBlockSelection: codeSel })).toBe(true);
    expect(await h.controller.applyFeatureValue("text-highlight", "green", { codeBlockSelection: codeSel })).toBe(true);
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({ fg: "blue", bg: "green" });

    // 1st Undo -> back to blue only
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(true);
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({ fg: "blue" });

    // 2nd Undo -> cleared completely
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(true);
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({});

    // Redo -> restores blue, then blue + green
    expect(await h.controller.redoLastFormat({ silent: true })).toBe(true);
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({ fg: "blue" });
    expect(await h.controller.redoLastFormat({ silent: true })).toBe(true);
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({ fg: "blue", bg: "green" });

    h.codeBlockEngine.dispose();
  });

  test("undoes stripCurrentNoteFormats restoring both Markdown and code block styles together", async () => {
    const h = createTestHarness("段落 [高亮](#eefmt?fg=red)\n\n```js\nlet a = 1;\n```", "");
    await h.codeBlockEngine.mount("soft");

    const codeSel = {
      codeElement: {} as HTMLElement,
      blockIndex: 0,
      blockText: "let a = 1;",
      start: 4,
      end: 5,
      snippet: "a",
    };
    await h.controller.applyFeatureValue("text-highlight", "yellow", { codeBlockSelection: codeSel });

    expect(await h.controller.stripCurrentNoteFormats()).toBe(true);
    expect(h.getDoc()).toBe("段落 高亮\n\n```js\nlet a = 1;\n```");
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({});

    // Single Undo restores BOTH Markdown and code block styles!
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(true);
    expect(h.getDoc()).toBe("段落 [高亮](#eefmt?fg=red)\n\n```js\nlet a = 1;\n```");
    expect(await h.controller.inspectActiveSelection(codeSel)).toEqual({ bg: "yellow" });

    h.codeBlockEngine.dispose();
  });

  test("yields Ctrl/Cmd+Z to native editor after manual user edits and never overwrites diverged docs", async () => {
    const h = createTestHarness("hello world", "world");
    await h.controller.applyFeatureValue("text-color", "red");
    expect(h.history.canUndoShortcut()).toBe(true);

    // User types manually -> plugin shortcut interception suspends
    h.history.markManualEdit();
    expect(h.history.canUndoShortcut()).toBe(false);

    // Even if undo command is invoked explicitly after document diverged, do not clobber newer text
    h.setDoc("hello [world](#eefmt?fg=red) plus new typing");
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(false);
    expect(h.getDoc()).toBe("hello [world](#eefmt?fg=red) plus new typing");
  });

  test("isolates undo history per noteId", async () => {
    const h = createTestHarness("note one text", "text");
    await h.controller.applyFeatureValue("text-color", "red");
    expect(h.history.canUndoShortcut("note_1")).toBe(true);

    // Switch to another note -> note_1 undo is not triggered in note_2
    h.setNoteId("note_2");
    expect(h.history.canUndoShortcut()).toBe(false);
    expect(await h.controller.undoLastFormat({ silent: true })).toBe(false);
  });
});
