import {
  getTextColorPreset,
  hexTokenToCss,
  normalizeHexToken,
  TEXT_COLOR_PRESETS,
} from "../core/palettes";
import type { CssRenderContext, FormatFeature, PluginRuntimeConfig } from "../core/feature-registry";
import type { Messages } from "../i18n";

export const TEXT_COLOR_FEATURE_ID = "text-color";
export const TEXT_COLOR_PARAM_KEY = "fg";

export const textColorFeature: FormatFeature = {
  id: TEXT_COLOR_FEATURE_ID,
  paramKey: TEXT_COLOR_PARAM_KEY,
  order: 10,
  kind: "color",
  presets: TEXT_COLOR_PRESETS,

  getLabel(messages: Messages) {
    return messages.fontColor;
  },

  getClearLabel(messages: Messages) {
    return messages.clearFontColor;
  },

  getValueLabel(value: string, messages: Messages) {
    const preset = getTextColorPreset(value);
    if (preset) {
      return messages.colorNames[preset.id] ?? preset.id;
    }
    const hex = normalizeHexToken(value);
    return hex ? `#${hex.toUpperCase()}` : value;
  },

  getDefaultValue(config: PluginRuntimeConfig) {
    return this.normalizeValue(config.defaultTextColor) ?? "red";
  },

  normalizeValue(raw: string): string | null {
    const lowered = raw.trim().toLowerCase();
    if (!lowered) return null;
    if (getTextColorPreset(lowered)) return lowered;
    return normalizeHexToken(lowered);
  },

  toCssDeclarations(value: string, ctx: CssRenderContext): string[] {
    const preset = getTextColorPreset(value);
    if (preset) {
      const color = ctx.appearance === "dark" ? preset.dark : preset.light;
      return [`color: ${color} !important`];
    }
    const hex = normalizeHexToken(value);
    if (!hex) return [];
    return [`color: ${hexTokenToCss(hex)} !important`];
  },

  resolveSwatchColor(value: string, appearance: "light" | "dark"): string {
    const preset = getTextColorPreset(value);
    if (preset) {
      return appearance === "dark" ? preset.swatchDark : preset.swatchLight;
    }
    const hex = normalizeHexToken(value);
    return hex ? hexTokenToCss(hex) : "#dc2626";
  },
};
