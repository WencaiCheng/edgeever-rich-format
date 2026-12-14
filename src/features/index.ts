import { FormatFeatureRegistry } from "../core/feature-registry";
import { textColorFeature } from "./text-color";
import { textHighlightFeature } from "./text-highlight";

export { textColorFeature, TEXT_COLOR_FEATURE_ID, TEXT_COLOR_PARAM_KEY } from "./text-color";
export { textHighlightFeature, TEXT_HIGHLIGHT_FEATURE_ID, TEXT_HIGHLIGHT_PARAM_KEY } from "./text-highlight";

/**
 * Registers all built-in formatting features.
 * Future features (e.g. underline, font-size, badge) can simply be added here
 * or registered dynamically on the returned registry instance.
 */
export function createDefaultFeatureRegistry(): FormatFeatureRegistry {
  const registry = new FormatFeatureRegistry();
  registry.register(textColorFeature);
  registry.register(textHighlightFeature);
  return registry;
}
