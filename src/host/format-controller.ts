import { encodeFormatHref, type FormatPatch } from "../core/format-codec";
import type { FormatFeature, FormatFeatureRegistry } from "../core/feature-registry";
import type { DynamicStyleEngine } from "../core/style-engine";
import type { EditorFormatBackend } from "../core/storage-adapter";
import type { PluginStateStore } from "../core/state-store";
import { getMessages } from "../i18n";
import type { PluginContext } from "../types/edgeever-api";

export class FormatController {
  constructor(
    private readonly context: PluginContext,
    public readonly registry: FormatFeatureRegistry,
    public readonly backend: EditorFormatBackend,
    public readonly store: PluginStateStore,
    public readonly styleEngine: DynamicStyleEngine,
  ) {}

  async applyFeatureValue(
    featureId: string,
    rawValue: string,
    options?: { silent?: boolean },
  ): Promise<boolean> {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature) return false;

    const normalized = feature.normalizeValue(rawValue);
    if (!normalized) return false;

    // Pre-register CSS rule before modifying selection so custom colors render immediately.
    this.styleEngine.ensureHref(encodeFormatHref({ [feature.paramKey]: normalized }));

    const outcome = await this.backend.applyPatch({ [feature.paramKey]: normalized });
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }

    await this.store.recordUsage(feature.id, normalized);
    return true;
  }

  async applyCombinedPatch(
    patch: FormatPatch,
    options?: { silent?: boolean },
  ): Promise<boolean> {
    const messages = getMessages();
    const normalizedPatch: FormatPatch = {};
    const recordList: Array<{ feature: FormatFeature; value: string }> = [];

    for (const [key, rawValue] of Object.entries(patch)) {
      if (rawValue === undefined) continue;
      const feature = this.registry.getByParamKey(key) ?? this.registry.getById(key);
      if (!feature) continue;
      if (rawValue === null) {
        normalizedPatch[feature.paramKey] = null;
      } else {
        const norm = feature.normalizeValue(rawValue);
        if (norm) {
          normalizedPatch[feature.paramKey] = norm;
          recordList.push({ feature, value: norm });
        }
      }
    }

    if (Object.keys(normalizedPatch).length === 0) return false;

    const previewPayload: Record<string, string> = {};
    for (const [k, v] of Object.entries(normalizedPatch)) {
      if (typeof v === "string") previewPayload[k] = v;
    }
    this.styleEngine.ensureHref(encodeFormatHref(previewPayload));

    const outcome = await this.backend.applyPatch(normalizedPatch);
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }

    for (const item of recordList) {
      await this.store.recordUsage(item.feature.id, item.value);
    }
    return true;
  }

  async applyQuickFeature(featureId: string): Promise<boolean> {
    const feature = this.registry.getById(featureId);
    if (!feature) return false;
    const fallback = feature.getDefaultValue(this.store.getConfig());
    const value = this.store.getLastValue(feature.id, fallback);
    return this.applyFeatureValue(feature.id, value);
  }

  async clearFeature(featureId: string): Promise<boolean> {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature) return false;

    const outcome = await this.backend.applyPatch({ [feature.paramKey]: null });
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (!outcome.changed) {
      this.context.ui.showNotice(messages.noStyledTextInSelection);
      return false;
    }
    return true;
  }

  async clearAllSelectionFormats(): Promise<boolean> {
    const messages = getMessages();
    const outcome = await this.backend.applyPatch(null);
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (!outcome.changed) {
      this.context.ui.showNotice(messages.noStyledTextInSelection);
      return false;
    }
    this.context.ui.showNotice(messages.clearedSelectionStyles);
    return true;
  }

  async stripCurrentNoteFormats(): Promise<boolean> {
    const messages = getMessages();
    const outcome = await this.backend.stripDocumentFormats();
    if (outcome.status === "no-editor") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (outcome.status === "unchanged") {
      this.context.ui.showNotice(messages.noStyledTextInNote);
      return false;
    }
    this.context.ui.showNotice(messages.noteStylesCleared(outcome.count));
    return true;
  }
}
