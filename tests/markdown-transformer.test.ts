import { describe, expect, test } from "bun:test";
import {
  inspectSelectionFormats,
  stripAllFormatsInMarkdown,
  transformMarkdownSelection,
} from "../src/core/markdown-transformer";

describe("markdown-transformer", () => {
  test("applies font color, adds highlight, clears color, then unwraps to plain text", () => {
    const step1 = transformMarkdownSelection("重点内容", { fg: "red" });
    expect(step1).toBe("[重点内容](#eefmt?fg=red)");

    const step2 = transformMarkdownSelection(step1, { bg: "yellow" });
    expect(step2).toBe("[重点内容](#eefmt?bg=yellow&fg=red)");

    const step3 = transformMarkdownSelection(step2, { fg: null });
    expect(step3).toBe("[重点内容](#eefmt?bg=yellow)");

    const step4 = transformMarkdownSelection(step3, { bg: null });
    expect(step4).toBe("重点内容");
  });

  test("preserves nested inline Markdown marks", () => {
    const styled = transformMarkdownSelection("**加粗** 和 *斜体* 以及 `code`", { fg: "blue" });
    expect(styled).toBe("[**加粗** 和 *斜体* 以及 `code`](#eefmt?fg=blue)");
  });

  test("merges partial formatted spans and coalesces identical adjacent spans", () => {
    const mixed = "前缀 [重点](#eefmt?fg=red) 后缀";
    const highlighted = transformMarkdownSelection(mixed, { bg: "yellow" });
    expect(highlighted).toBe(
      "[前缀 ](#eefmt?bg=yellow)[重点](#eefmt?bg=yellow&fg=red)[ 后缀](#eefmt?bg=yellow)",
    );

    const unified = transformMarkdownSelection(highlighted, { fg: "blue", bg: null });
    expect(unified).toBe("[前缀 重点 后缀](#eefmt?fg=blue)");
  });

  test("protects real links, note links, images, and inline code from nested links", () => {
    const input = "访问 [EdgeEver](https://edgeever.com) 或 [关联笔记](#memo=abc) 与 ![图](a.png) 结尾";
    const styled = transformMarkdownSelection(input, { fg: "green" });
    expect(styled).toBe(
      "[访问 ](#eefmt?fg=green)[EdgeEver](https://edgeever.com)[ 或 ](#eefmt?fg=green)[关联笔记](#memo=abc)[ 与 ](#eefmt?fg=green)![图](a.png)[ 结尾](#eefmt?fg=green)",
    );
  });

  test("handles multi-block selections while preserving Markdown block syntax and skipping code fences", () => {
    const multi = [
      "## 标题",
      "",
      "- 列表项一",
      "- [ ] 待办任务",
      "> 引用内容",
      "",
      "```ts",
      "const x = 1;",
      "```",
      "",
      "---",
    ].join("\n");

    const styled = transformMarkdownSelection(multi, { bg: "cyan" });
    expect(styled).toBe(
      [
        "## [标题](#eefmt?bg=cyan)",
        "",
        "- [列表项一](#eefmt?bg=cyan)",
        "- [ ] [待办任务](#eefmt?bg=cyan)",
        "> [引用内容](#eefmt?bg=cyan)",
        "",
        "```ts",
        "const x = 1;",
        "```",
        "",
        "---",
      ].join("\n"),
    );
  });

  test("escapes raw brackets in plain text so Markdown links remain valid", () => {
    const styled = transformMarkdownSelection("数组 a[0] 的值", { fg: "purple" });
    expect(styled).toBe("[数组 a\\[0\\] 的值](#eefmt?fg=purple)");
  });

  test("inspects active format attributes across selection", () => {
    const single = inspectSelectionFormats("[文本](#eefmt?bg=yellow&fg=red)");
    expect(single.hasFormattedSpans).toBe(true);
    expect(single.activeValues).toEqual({ bg: "yellow", fg: "red" });

    const partialShared = inspectSelectionFormats("[A](#eefmt?bg=yellow&fg=red) [B](#eefmt?bg=yellow&fg=blue)");
    expect(partialShared.activeValues).toEqual({ bg: "yellow" });
  });

  test("strips all plugin formats across a document while skipping code blocks and real links", () => {
    const doc = [
      "普通 [红色](#eefmt?fg=red) 和 [双样式](#eefmt?bg=yellow&fg=blue)",
      "保留 [真实链接](https://example.com) 与 `[行内代码](#eefmt?fg=red)`",
      "```markdown",
      "[代码块中不清理](#eefmt?fg=red)",
      "```",
    ].join("\n");

    const result = stripAllFormatsInMarkdown(doc);
    expect(result.strippedCount).toBe(2);
    expect(result.markdown).toBe(
      [
        "普通 红色 和 双样式",
        "保留 [真实链接](https://example.com) 与 `[行内代码](#eefmt?fg=red)`",
        "```markdown",
        "[代码块中不清理](#eefmt?fg=red)",
        "```",
      ].join("\n"),
    );
  });
});
