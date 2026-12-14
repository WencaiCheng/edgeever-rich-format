import {
  FORMAT_HREF_PREFIX,
  isFormatHref,
  parseFormatHref,
} from "./format-codec";
import type {
  FormatFeatureRegistry,
  HighlightVisualStyle,
} from "./feature-registry";
import { PLUGIN_BASE_CSS } from "../styles/plugin-styles";

const BASE_STYLE_ATTR = "data-ee-rf-base-style";
const DYNAMIC_STYLE_ATTR = "data-ee-rf-dynamic-style";
const LINK_SELECTOR = `a[href^="${FORMAT_HREF_PREFIX}"]`;

/**
 * Escapes an attribute value inside a double-quoted CSS attribute selector.
 * Safe in both browsers (using `CSS.escape` if needed) and non-DOM test environments.
 */
export function escapeCssAttrValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/**
 * Generates pure CSS rules for a given set of `#eefmt?...` hrefs using the
 * registered FormatFeatures.
 *
 * Notice we NEVER mutate DOM element inline styles inside ProseMirror —
 * rendering exclusively via stylesheet rules prevents ProseMirror DOMObserver
 * reconciliation conflicts, preserves undo/redo, and supports custom hex
 * colors and dark/light mode automatically.
 */
export function buildDynamicFormatCss(
  hrefs: Iterable<string>,
  registry: FormatFeatureRegistry,
  highlightStyle: HighlightVisualStyle,
): string {
  const rules: string[] = [];
  const seen = new Set<string>();

  for (const rawHref of hrefs) {
    if (!isFormatHref(rawHref) || seen.has(rawHref)) continue;
    seen.add(rawHref);

    const payload = parseFormatHref(rawHref);
    if (!payload) continue;

    const lightDecls: string[] = [];
    const darkDecls: string[] = [];

    for (const [paramKey, rawValue] of Object.entries(payload)) {
      const feature = registry.getByParamKey(paramKey);
      if (!feature) continue;
      const normalized = feature.normalizeValue(rawValue);
      if (!normalized) continue;

      lightDecls.push(
        ...feature.toCssDeclarations(normalized, {
          appearance: "light",
          highlightStyle,
        }),
      );
      darkDecls.push(
        ...feature.toCssDeclarations(normalized, {
          appearance: "dark",
          highlightStyle,
        }),
      );
    }

    if (lightDecls.length === 0 && darkDecls.length === 0) continue;

    const escaped = escapeCssAttrValue(rawHref);
    const hasFg = Boolean(payload.fg);
    const hasBg = Boolean(payload.bg);

    const baseSelector = [
      `.ProseMirror a[href="${escaped}"]`,
      `.ProseMirror a[href="${escaped}"]:hover`,
      `.ProseMirror blockquote a[href="${escaped}"]`,
      `.ProseMirror blockquote a[href="${escaped}"]:hover`,
      `.edgeever-editor .ProseMirror a[href="${escaped}"]`,
      `.edgeever-editor .ProseMirror a[href="${escaped}"]:hover`,
      `.edgeever-editor[data-note-palette] .ProseMirror a[href="${escaped}"]`,
      `.edgeever-editor[data-note-palette] .ProseMirror a[href="${escaped}"]:hover`,
      `.edgeever-editor[data-editor-theme] .ProseMirror a[href="${escaped}"]`,
      `.edgeever-editor[data-editor-theme] .ProseMirror a[href="${escaped}"]:hover`,
      `:root[data-edgeever-extension-theme] .ProseMirror a[href="${escaped}"]`,
      `:root[data-edgeever-extension-theme] .ProseMirror a[href="${escaped}"]:hover`,
      `.markdown-content a[href="${escaped}"]`,
      `.markdown-content a[href="${escaped}"]:hover`,
      `.markdown-content blockquote a[href="${escaped}"]`,
      `.markdown-content blockquote a[href="${escaped}"]:hover`,
      `a[href="${escaped}"]`,
      `a[href="${escaped}"]:hover`,
    ].join(",\n");

    const darkSelector = [
      `:root.dark .ProseMirror a[href="${escaped}"]`,
      `:root.dark .ProseMirror a[href="${escaped}"]:hover`,
      `:root.dark .ProseMirror blockquote a[href="${escaped}"]`,
      `:root.dark .ProseMirror blockquote a[href="${escaped}"]:hover`,
      `:root.dark .edgeever-editor .ProseMirror a[href="${escaped}"]`,
      `:root.dark .edgeever-editor .ProseMirror a[href="${escaped}"]:hover`,
      `:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href="${escaped}"]`,
      `:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href="${escaped}"]:hover`,
      `:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href="${escaped}"]`,
      `:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href="${escaped}"]:hover`,
      `:root.dark[data-edgeever-extension-theme] .ProseMirror a[href="${escaped}"]`,
      `:root.dark[data-edgeever-extension-theme] .ProseMirror a[href="${escaped}"]:hover`,
      `:root.dark .markdown-content a[href="${escaped}"]`,
      `:root.dark .markdown-content a[href="${escaped}"]:hover`,
      `:root.dark .markdown-content blockquote a[href="${escaped}"]`,
      `:root.dark .markdown-content blockquote a[href="${escaped}"]:hover`,
      `:root.dark a[href="${escaped}"]`,
      `:root.dark a[href="${escaped}"]:hover`,
    ].join(",\n");

    if (lightDecls.length > 0) {
      rules.push(`${baseSelector} {\n  ${lightDecls.join(";\n  ")};\n}`);
    }
    if (darkDecls.length > 0) {
      rules.push(`${darkSelector} {\n  ${darkDecls.join(";\n  ")};\n}`);
    }

    // Ensure nested inline marks (bold, italic, inline code, strike) inside a formatted span
    // inherit the applied font color & let the highlight background show through cleanly.
    if (hasFg) {
      rules.push(
        `a[href="${escaped}"] :is(strong, b, em, i, s, del, code, span) {\n  color: inherit !important;\n}`,
      );
    }
    if (hasBg) {
      rules.push(
        `a[href="${escaped}"] code {\n  background-color: transparent !important;\n}`,
      );
    }
  }

  return rules.join("\n\n");
}

/**
 * Generates baseline CSS rules for every single-feature preset combination so
 * presets render immediately even before MutationObserver fires.
 */
export function collectPresetSeedHrefs(registry: FormatFeatureRegistry): string[] {
  const seeds: string[] = [];
  for (const feature of registry.list()) {
    if (!feature.presets) continue;
    for (const preset of feature.presets) {
      seeds.push(`${FORMAT_HREF_PREFIX}?${feature.paramKey}=${preset.id}`);
    }
  }
  return seeds;
}

export class DynamicStyleEngine {
  private baseStyleEl: HTMLStyleElement | null = null;
  private dynamicStyleEl: HTMLStyleElement | null = null;
  private observer: MutationObserver | null = null;
  private knownHrefs = new Set<string>();
  private highlightStyle: HighlightVisualStyle = "soft";
  private rafId: number | null = null;
  private disposed = false;

  constructor(private readonly registry: FormatFeatureRegistry) {}

  mount(highlightStyle: HighlightVisualStyle): void {
    if (typeof document === "undefined") return;
    this.disposed = false;
    this.highlightStyle = highlightStyle;

    // Inject base styles if EdgeEver didn't already inject styles.css (e.g., local dev mode)
    const hostStyleExists = Boolean(
      document.head.querySelector('style[data-edgeever-plugin-style="io.edgeever.rich-format"]'),
    );
    if (!hostStyleExists && !this.baseStyleEl) {
      const style = document.createElement("style");
      style.setAttribute(BASE_STYLE_ATTR, "true");
      style.textContent = PLUGIN_BASE_CSS;
      document.head.appendChild(style);
      this.baseStyleEl = style;
    }

    if (!this.dynamicStyleEl) {
      const style = document.createElement("style");
      style.setAttribute(DYNAMIC_STYLE_ATTR, "true");
      document.head.appendChild(style);
      this.dynamicStyleEl = style;
    }

    for (const seed of collectPresetSeedHrefs(this.registry)) {
      this.knownHrefs.add(seed);
    }

    this.scanAndRender(true);
    this.startObserver();
  }

  setHighlightStyle(highlightStyle: HighlightVisualStyle): void {
    if (this.highlightStyle === highlightStyle) return;
    this.highlightStyle = highlightStyle;
    this.renderSheet();
  }

  /** Pre-registers an href right when the user applies a custom color for zero-frame delay. */
  ensureHref(href: string | null | undefined): void {
    if (!href || !isFormatHref(href)) return;
    if (this.knownHrefs.has(href)) return;
    this.knownHrefs.add(href);
    this.renderSheet();
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    this.baseStyleEl?.remove();
    this.baseStyleEl = null;
    this.dynamicStyleEl?.remove();
    this.dynamicStyleEl = null;
    this.knownHrefs.clear();
  }

  private startObserver(): void {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed) return;
      this.scheduleScan();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href"],
    });
  }

  private scheduleScan(): void {
    if (this.rafId !== null) return;
    const schedule = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame
      : (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 16);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed) {
        this.scanAndRender(false);
      }
    });
  }

  private scanAndRender(forceRender: boolean): void {
    if (typeof document === "undefined") return;
    let added = false;
    const anchors = document.querySelectorAll<HTMLAnchorElement>(LINK_SELECTOR);
    for (const anchor of anchors) {
      const href = anchor.getAttribute("href");
      if (href && isFormatHref(href) && !this.knownHrefs.has(href)) {
        this.knownHrefs.add(href);
        added = true;
      }
    }
    if (forceRender || added) {
      this.renderSheet();
    }
  }

  private renderSheet(): void {
    if (!this.dynamicStyleEl) return;
    this.dynamicStyleEl.textContent = buildDynamicFormatCss(
      this.knownHrefs,
      this.registry,
      this.highlightStyle,
    );
  }
}
