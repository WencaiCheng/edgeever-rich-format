import { describe, expect, test } from "bun:test";
import {
  applyPatchToCodeBlockSpans,
  buildCodeBlockHighlightCss,
  CodeBlockFormatEngine,
  payloadToHighlightName,
  resolveCodeBlockSpanOffsets,
} from "../src/core/code-block-engine";
import {
  transformMarkdownSelection,
  unwrapOuterBlockquotePrefix,
} from "../src/core/markdown-transformer";
import { buildDynamicFormatCss } from "../src/core/style-engine";
import { createDefaultFeatureRegistry } from "../src/features";
import { FormatController } from "../src/host/format-controller";
import { PluginStateStore } from "../src/core/state-store";
import { MarkdownFragmentBackend } from "../src/core/storage-adapter";
import { DynamicStyleEngine } from "../src/core/style-engine";
import type { PluginContext } from "../src/types/edgeever-api";

describe("blockquote & inline-code enhancements", () => {
  test("preserves trailing hard-break backslashes outside format brackets", () => {
    const hardBreak = "第一行引用\\\n第二行引用";
    const styled = transformMarkdownSelection(hardBreak, { fg: "red", bg: "yellow" });
    expect(styled).toBe(
      "[第一行引用](#eefmt?bg=yellow&fg=red)\\\n[第二行引用](#eefmt?bg=yellow&fg=red)",
    );
    expect(styled).not.toContain("\\]");
  });

  test("unwraps single outer blockquote prefix when selection is inside one blockquote", () => {
    const multiInsideQuote = "> 第一段引用\n>\n> 第二段引用";
    expect(unwrapOuterBlockquotePrefix(multiInsideQuote)).toBe("第一段引用\n\n第二段引用");

    const styled = transformMarkdownSelection(
      multiInsideQuote,
      { fg: "blue", bg: "amber" },
      { insideBlockquote: true },
    );
    expect(styled).toBe(
      "[第一段引用](#eefmt?bg=amber&fg=blue)\n\n[第二段引用](#eefmt?bg=amber&fg=blue)",
    );
  });

  test("keeps blockquote prefix when selection spans outside the blockquote", () => {
    const mixed = "普通段落\n\n> 引用段落";
    const styled = transformMarkdownSelection(
      mixed,
      { fg: "green" },
      { insideBlockquote: false },
    );
    expect(styled).toBe("[普通段落](#eefmt?fg=green)\n\n> [引用段落](#eefmt?fg=green)");
  });

  test("emits high-specificity blockquote and nested inline-code/bold CSS rules", () => {
    const registry = createDefaultFeatureRegistry();
    const css = buildDynamicFormatCss(["#eefmt?bg=yellow&fg=red"], registry, "soft");

    expect(css).toContain('.ProseMirror blockquote a[href="#eefmt?bg=yellow&fg=red"]');
    expect(css).toContain(':root.dark .ProseMirror blockquote a[href="#eefmt?bg=yellow&fg=red"]');
    expect(css).toContain('a[href="#eefmt?bg=yellow&fg=red"] :is(strong, b, em, i, s, del, code, span)');
    expect(css).toContain('a[href="#eefmt?bg=yellow&fg=red"] code');
  });
});

describe("code block color & highlight engine", () => {
  test("splits, merges, clears, and coalesces overlapping code block spans", () => {
    const code = "const greeting = 'hello world';";

    // 1. Apply red font color to "greeting = 'hello"
    const step1 = applyPatchToCodeBlockSpans([], 6, 23, 0, code, { fg: "red" });
    expect(step1.changed).toBe(true);
    expect(step1.nextSpans).toHaveLength(1);
    expect(step1.nextSpans[0].snippet).toBe("greeting = 'hello");
    expect(step1.nextSpans[0].payload).toEqual({ fg: "red" });

    // 2. Apply yellow highlight overlapping "[17, 29)" ("'hello world")
    const step2 = applyPatchToCodeBlockSpans(step1.nextSpans, 17, 29, 0, code, { bg: "yellow" });
    expect(step2.changed).toBe(true);
    expect(step2.nextSpans.map((s) => [s.start, s.end, s.payload])).toEqual([
      [6, 17, { fg: "red" }],
      [17, 23, { fg: "red", bg: "yellow" }],
      [23, 29, { bg: "yellow" }],
    ]);

    // 3. Clear red font color across [6, 23) -> [6,17) removed, [17,23) coalesces with [23,29)
    const step3 = applyPatchToCodeBlockSpans(step2.nextSpans, 6, 23, 0, code, { fg: null });
    expect(step3.changed).toBe(true);
    expect(step3.nextSpans.map((s) => [s.start, s.end, s.payload])).toEqual([
      [17, 29, { bg: "yellow" }],
    ]);

    // 4. Clear all on [17, 29) -> empty
    const step4 = applyPatchToCodeBlockSpans(step3.nextSpans, 17, 29, 0, code, null);
    expect(step4.changed).toBe(true);
    expect(step4.nextSpans).toHaveLength(0);
  });

  test("re-anchors code block spans when lines above are edited", () => {
    const original = "const a = 1;\nconst target = 42;\nconst b = target;";
    const start = original.indexOf("target");
    const step = applyPatchToCodeBlockSpans([], start, start + 6, 0, original, { fg: "blue" });
    const span = step.nextSpans[0];

    const edited = "// added header comment\n" + original;
    const resolved = resolveCodeBlockSpanOffsets(edited, span);
    expect(resolved).not.toBeNull();
    expect(edited.slice(resolved!.start, resolved!.end)).toBe("target");
    expect(resolved!.start).toBe(edited.indexOf("target"));
  });

  test("generates ::highlight() CSS for soft, vivid, and underline-bar styles in light & dark mode", () => {
    const registry = createDefaultFeatureRegistry();
    const payload = { fg: "red", bg: "yellow" };
    const name = payloadToHighlightName(payload)!;
    expect(name).toBe("ee-rf-cb-bg-yellow-fg-red");

    const softCss = buildCodeBlockHighlightCss([payload], registry, "soft");
    expect(softCss).toContain(`::highlight(${name})`);
    expect(softCss).toContain(`:root.dark ::highlight(${name})`);
    expect(softCss).toContain("color: #dc2626");
    expect(softCss).toContain("background-color: rgba(254, 240, 138, 0.82)");
    expect(softCss).not.toContain("!important");

    const underlineCss = buildCodeBlockHighlightCss([payload], registry, "underline-bar");
    expect(underlineCss).toContain("text-decoration-line: underline");
    expect(underlineCss).toContain("text-decoration-color:");
  });

  test("FormatController routes code block selections to CodeBlockFormatEngine and strips them with note cleanup", async () => {
    const storage = new Map<string, unknown>();
    const notices: string[] = [];
    let docMarkdown = "普通 [文本](#eefmt?fg=red)\n\n```ts\nconst x = 1;\n```";

    const context: PluginContext = {
      commands: { register: () => () => undefined },
      editor: {
        async getSelection() {
          return { noteId: "n1", from: 0, to: 0, empty: true, text: "", contentMarkdown: "" };
        },
        async getDocument() {
          return { noteId: "n1", contentMarkdown: docMarkdown, hasUnsavedChanges: false };
        },
        async replaceSelection() {},
        async insertAtCursor() {},
        async editMarkdown(edits) {
          for (const edit of [...edits].sort((a, b) => b.from - a.from)) {
            docMarkdown = docMarkdown.slice(0, edit.from) + edit.text + docMarkdown.slice(edit.to);
          }
          return { noteId: "n1", contentMarkdown: docMarkdown, hasUnsavedChanges: true };
        },
      },
      ui: {
        showNotice: (msg) => notices.push(msg),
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
    const codeBlockEngine = new CodeBlockFormatEngine(context, registry);
    await codeBlockEngine.mount("soft");

    const controller = new FormatController(
      context,
      registry,
      backend,
      store,
      styleEngine,
      codeBlockEngine,
    );

    const mockCodeSel = {
      codeElement: {} as HTMLElement,
      blockIndex: 0,
      blockText: "const x = 1;",
      start: 6,
      end: 7,
      snippet: "x",
    };

    // Apply font color + highlight to code block selection
    expect(await controller.applyFeatureValue("text-color", "red", { codeBlockSelection: mockCodeSel })).toBe(true);
    expect(await controller.applyFeatureValue("text-highlight", "yellow", { codeBlockSelection: mockCodeSel })).toBe(true);

    const active = await controller.inspectActiveSelection(mockCodeSel);
    expect(active).toEqual({ fg: "red", bg: "yellow" });

    // Strip all formats in current note -> clears both Markdown span (1) and code block span (1) = 2
    expect(await controller.stripCurrentNoteFormats()).toBe(true);
    expect(docMarkdown).toBe("普通 文本\n\n```ts\nconst x = 1;\n```");
    expect(await controller.inspectActiveSelection(mockCodeSel)).toEqual({});
    expect(notices[notices.length - 1]).toContain("2");

    codeBlockEngine.dispose();
  });
});
