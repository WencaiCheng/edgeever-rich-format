import type { CodeBlockFormatEngine } from "../core/code-block-engine";
import { encodeFormatHref, type FormatPatch, type FormatPayload } from "../core/format-codec";
import type { FormatFeature, FormatFeatureRegistry } from "../core/feature-registry";
import type { DynamicStyleEngine } from "../core/style-engine";
import type { EditorFormatBackend } from "../core/storage-adapter";
import type { PluginStateStore } from "../core/state-store";
import type { DomCodeBlockSelection } from "./dom-selection";
import { getMessages } from "../i18n";
import type { PluginContext } from "../types/edgeever-api";

export interface FormatActionOptions {
  silent?: boolean;
  /** Snapshotted DOM code-block selection (survives custom color input focus changes). */
  codeBlockSelection?: DomCodeBlockSelection | null;
}

export class FormatController {
  constructor(
    private readonly context: PluginContext,
    public readonly registry: FormatFeatureRegistry,
    public readonly backend: EditorFormatBackend,
    public readonly store: PluginStateStore,
    public readonly styleEngine: DynamicStyleEngine,
    public readonly codeBlockEngine?: CodeBlockFormatEngine,
  ) {}

  async inspectActiveSelection(
    codeBlockSelection?: DomCodeBlockSelection | null,
  ): Promise<FormatPayload> {
    const cbSel = codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      return this.codeBlockEngine.inspectSelection(cbSel);
    }
    const inspection = await this.backend.inspectSelection();
    return inspection.activeValues;
  }

  async applyFeatureValue(
    featureId: string,
    rawValue: string,
    options?: FormatActionOptions,
  ): Promise<boolean> {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature) return false;

    const normalized = feature.normalizeValue(rawValue);
    if (!normalized) return false;

    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      await this.codeBlockEngine.applyPatchToSelection(cbSel, { [feature.paramKey]: normalized });
      await this.store.recordUsage(feature.id, normalized);
      return true;
    }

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
    options?: FormatActionOptions,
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

    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      await this.codeBlockEngine.applyPatchToSelection(cbSel, normalizedPatch);
      for (const item of recordList) {
        await this.store.recordUsage(item.feature.id, item.value);
      }
      return true;
    }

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

  async clearFeature(featureId: string, options?: FormatActionOptions): Promise<boolean> {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature) return false;

    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const { changed } = await this.codeBlockEngine.applyPatchToSelection(cbSel, {
        [feature.paramKey]: null,
      });
      if (!changed && !options?.silent) {
        this.context.ui.showNotice(messages.noStyledTextInSelection);
      }
      return changed;
    }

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

  async clearAllSelectionFormats(options?: FormatActionOptions): Promise<boolean> {
    const messages = getMessages();

    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const { changed } = await this.codeBlockEngine.applyPatchToSelection(cbSel, null);
      if (!changed) {
        this.context.ui.showNotice(messages.noStyledTextInSelection);
        return false;
      }
      this.context.ui.showNotice(messages.clearedSelectionStyles);
      return true;
    }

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
    const mdOutcome = await this.backend.stripDocumentFormats();
    const cbCount = this.codeBlockEngine ? await this.codeBlockEngine.stripNoteFormats() : 0;

    if (mdOutcome.status === "no-editor" && cbCount === 0) {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }

    const mdCount = mdOutcome.status === "stripped" ? mdOutcome.count : 0;
    const total = mdCount + cbCount;
    if (total === 0) {
      this.context.ui.showNotice(messages.noStyledTextInNote);
      return false;
    }
    this.context.ui.showNotice(messages.noteStylesCleared(total));
    return true;
  }
}
