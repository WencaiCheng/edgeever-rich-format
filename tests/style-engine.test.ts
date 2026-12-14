import { describe, expect, test } from "bun:test";
import type { FormatFeature } from "../src/core/feature-registry";
import { buildDynamicFormatCss } from "../src/core/style-engine";
import { createDefaultFeatureRegistry } from "../src/features";

describe("style-engine and feature extensibility", () => {
  test("generates light and dark CSS rules for presets and custom hex colors", () => {
    const registry = createDefaultFeatureRegistry();
    const css = buildDynamicFormatCss(
      ["#eefmt?bg=yellow&fg=red", "#eefmt?bg=38bdf8&fg=e11d48"],
      registry,
      "soft",
    );

    expect(css).toContain('a[href="#eefmt?bg=yellow&fg=red"]');
    expect(css).toContain(":root.dark .ProseMirror a[href=\"#eefmt?bg=yellow&fg=red\"]");
    expect(css).toContain("color: #dc2626 !important");
    expect(css).toContain("color: #f87171 !important");
    expect(css).toContain("color: #e11d48 !important");
    expect(css).toContain("rgba(56, 189, 248, 0.72)");
  });

  test("supports underline-bar highlight visual style", () => {
    const registry = createDefaultFeatureRegistry();
    const css = buildDynamicFormatCss(["#eefmt?bg=yellow"], registry, "underline-bar");
    expect(css).toContain("linear-gradient(to top,");
  });

  test("ignores invalid or malicious format values safely", () => {
    const registry = createDefaultFeatureRegistry();
    const css = buildDynamicFormatCss(
      ["#eefmt?fg=expression(alert(1))", "https://evil.com"],
      registry,
      "soft",
    );
    expect(css).toBe("");
  });

  test("allows registering a future custom FormatFeature with zero core changes", () => {
    const registry = createDefaultFeatureRegistry();
    const underlineFeature: FormatFeature = {
      id: "text-underline",
      paramKey: "u",
      order: 30,
      kind: "enum",
      getLabel: () => "Underline",
      getClearLabel: () => "Remove underline",
      getValueLabel: (v) => v,
      getDefaultValue: () => "wavy",
      normalizeValue: (raw) => (raw === "solid" || raw === "wavy" ? raw : null),
      toCssDeclarations: (value) => [
        "text-decoration-line: underline !important",
        `text-decoration-style: ${value} !important`,
      ],
      resolveSwatchColor: () => "#2563eb",
    };

    registry.register(underlineFeature);
    const css = buildDynamicFormatCss(["#eefmt?fg=blue&u=wavy"], registry, "soft");
    expect(css).toContain("color: #1d4ed8 !important");
    expect(css).toContain("text-decoration-line: underline !important");
    expect(css).toContain("text-decoration-style: wavy !important");
  });
});
