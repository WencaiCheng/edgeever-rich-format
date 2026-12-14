import {
  getHighlightColorPreset,
  hexTokenToCss,
  hexToRgba,
  HIGHLIGHT_COLOR_PRESETS,
  normalizeHexToken,
} from "../core/palettes";
import type { CssRenderContext, FormatFeature, PluginRuntimeConfig } from "../core/feature-registry";
import type { Messages } from "../i18n";

export const TEXT_HIGHLIGHT_FEATURE_ID = "text-highlight";
export const TEXT_HIGHLIGHT_PARAM_KEY = "bg";

export const textHighlightFeature: FormatFeature = {
  id: TEXT_HIGHLIGHT_FEATURE_ID,
  paramKey: TEXT_HIGHLIGHT_PARAM_KEY,
  order: 20,
  kind: "highlight",
  presets: HIGHLIGHT_COLOR_PRESETS,

  getLabel(messages: Messages) {
    return messages.highlightColor;
  },

  getClearLabel(messages: Messages) {
    return messages.clearHighlight;
  },

  getValueLabel(value: string, messages: Messages) {
    const preset = getHighlightColorPreset(value);
    if (preset) {
      return messages.highlightNames[preset.id] ?? preset.id;
    }
    const hex = normalizeHexToken(value);
    return hex ? `#${hex.toUpperCase()}` : value;
  },

  getDefaultValue(config: PluginRuntimeConfig) {
    return this.normalizeValue(config.defaultHighlightColor) ?? "yellow";
  },

  normalizeValue(raw: string): string | null {
    const lowered = raw.trim().toLowerCase();
    if (!lowered) return null;
    if (getHighlightColorPreset(lowered)) return lowered;
    return normalizeHexToken(lowered);
  },

  toCssDeclarations(value: string, ctx: CssRenderContext): string[] {
    const preset = getHighlightColorPreset(value);
    let bgColor: string | null = null;

    if (preset) {
      if (ctx.highlightStyle === "vivid") {
        bgColor = ctx.appearance === "dark"
          ? (preset.vividDark ?? preset.dark)
          : (preset.vividLight ?? preset.light);
      } else {
        bgColor = ctx.appearance === "dark" ? preset.dark : preset.light;
      }
    } else {
      const hex = normalizeHexToken(value);
      if (hex) {
        if (ctx.appearance === "dark") {
          bgColor = hexToRgba(hex, ctx.highlightStyle === "vivid" ? 0.48 : 0.34);
        } else {
          bgColor = ctx.highlightStyle === "vivid"
            ? hexTokenToCss(hex)
            : (hexToRgba(hex, 0.72) ?? hexTokenToCss(hex));
        }
      }
    }

    if (!bgColor) return [];

    if (ctx.highlightStyle === "underline-bar") {
      return [
        `background: linear-gradient(to top, ${bgColor} 42%, transparent 42%) !important`,
        "padding: 0 0.14em !important",
        "border-radius: 0.15em !important",
        "-webkit-box-decoration-break: clone",
        "box-decoration-break: clone",
      ];
    }

    return [
      `background-color: ${bgColor} !important`,
      "padding: 0.04em 0.24em !important",
      "border-radius: 0.25em !important",
      "-webkit-box-decoration-break: clone",
      "box-decoration-break: clone",
    ];
  },

  resolveSwatchColor(value: string, appearance: "light" | "dark"): string {
    const preset = getHighlightColorPreset(value);
    if (preset) {
      return appearance === "dark" ? preset.swatchDark : preset.swatchLight;
    }
    const hex = normalizeHexToken(value);
    return hex ? hexTokenToCss(hex) : "#fef08a";
  },
};
