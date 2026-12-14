import type { ColorPreset } from "./palettes";
import type { Messages } from "../i18n";

export type HighlightVisualStyle = "soft" | "vivid" | "underline-bar";

export interface PluginRuntimeConfig {
  uiMode: "toolbar-and-floating" | "toolbar-only" | "floating-only" | "commands-only";
  defaultTextColor: string;
  defaultHighlightColor: string;
  highlightStyle: HighlightVisualStyle;
  customColors: string[];
  enableShortcuts: boolean;
}

export interface CssRenderContext {
  appearance: "light" | "dark";
  highlightStyle: HighlightVisualStyle;
}

/**
 * Extensible formatting feature contract.
 *
 * To add a new inline format feature in the future (e.g. underline styles,
 * font size, pill badges, spoilers), implement this interface and register it
 * in `FormatFeatureRegistry`. The codec, CSS engine, toolbar, floating bar,
 * commands, and panel automatically pick it up.
 */
export interface FormatFeature {
  /** Unique feature ID, e.g. "text-color", "text-highlight". */
  readonly id: string;
  /** Short parameter key stored inside `#eefmt?<paramKey>=<value>`. */
  readonly paramKey: string;
  /** Display ordering in toolbars and panels. */
  readonly order: number;
  /** Feature UI category. */
  readonly kind: "color" | "highlight" | "toggle" | "enum";
  /** Preset palette items if this feature renders a color/swatch picker. */
  readonly presets?: readonly ColorPreset[];

  /** Localized label for this feature. */
  getLabel(messages: Messages): string;
  /** Localized tooltip / clear button label. */
  getClearLabel(messages: Messages): string;
  /** Localized name for a specific preset or custom hex value. */
  getValueLabel(value: string, messages: Messages): string;
  /** Default quick-apply value from plugin config. */
  getDefaultValue(config: PluginRuntimeConfig): string;

  /**
   * Validates and normalizes a raw value (preset ID or custom hex token).
   * Returns `null` if invalid (also protects against CSS injection).
   */
  normalizeValue(raw: string): string | null;

  /**
   * Resolves a normalized value into safe CSS declarations for light and dark
   * modes. Must NEVER include unvalidated user text.
   */
  toCssDeclarations(value: string, ctx: CssRenderContext): string[];

  /** Resolves a preview swatch CSS color for UI badges/indicators. */
  resolveSwatchColor(value: string, appearance: "light" | "dark"): string;
}

export class FormatFeatureRegistry {
  private readonly byId = new Map<string, FormatFeature>();
  private readonly byParamKey = new Map<string, FormatFeature>();

  register(feature: FormatFeature): this {
    if (this.byId.has(feature.id)) {
      throw new Error(`Duplicate format feature id: ${feature.id}`);
    }
    if (this.byParamKey.has(feature.paramKey)) {
      throw new Error(`Duplicate format paramKey: ${feature.paramKey}`);
    }
    this.byId.set(feature.id, feature);
    this.byParamKey.set(feature.paramKey, feature);
    return this;
  }

  unregister(featureId: string): boolean {
    const existing = this.byId.get(featureId);
    if (!existing) return false;
    this.byId.delete(featureId);
    this.byParamKey.delete(existing.paramKey);
    return true;
  }

  getById(featureId: string): FormatFeature | undefined {
    return this.byId.get(featureId);
  }

  getByParamKey(paramKey: string): FormatFeature | undefined {
    return this.byParamKey.get(paramKey);
  }

  list(): FormatFeature[] {
    return [...this.byId.values()].sort((a, b) => a.order - b.order);
  }
}
