import type { CodeBlockFormatEngine } from "../core/code-block-engine";
import { encodeFormatHref, type FormatPatch, type FormatPayload } from "../core/format-codec";
import { FormatHistoryManager } from "../core/format-history";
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

function restoreEditorFocus(): void {
  if (typeof document === "undefined") return;
  const editor = document.querySelector<HTMLElement>(".ProseMirror[contenteditable='true']");
  if (!editor) return;
  const active = document.activeElement;
  if (active === editor || (active && editor.contains(active))) return;
  try {
    editor.focus({ preventScroll: true });
  } catch {
    editor.focus();
  }
}

export class FormatController {
  public readonly history: FormatHistoryManager;

  constructor(
    private readonly context: PluginContext,
    public readonly registry: FormatFeatureRegistry,
    public readonly backend: EditorFormatBackend,
    public readonly store: PluginStateStore,
    public readonly styleEngine: DynamicStyleEngine,
    public readonly codeBlockEngine?: CodeBlockFormatEngine,
    history?: FormatHistoryManager,
  ) {
    this.history = history ?? new FormatHistoryManager();
  }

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
      const result = await this.history.runInternalMutation(() =>
        this.codeBlockEngine!.applyPatchToSelection(cbSel, { [feature.paramKey]: normalized }),
      );
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans,
          },
        });
      }
      await this.store.recordUsage(feature.id, normalized);
      restoreEditorFocus();
      return true;
    }

    // Pre-register CSS rule before modifying selection so custom colors render immediately.
    this.styleEngine.ensureHref(encodeFormatHref({ [feature.paramKey]: normalized }));

    const outcome = await this.history.runInternalMutation(() =>
      this.backend.applyPatch({ [feature.paramKey]: normalized }),
    );
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }

    if (
      outcome.changed
      && typeof outcome.beforeMarkdown === "string"
      && typeof outcome.afterMarkdown === "string"
      && outcome.beforeMarkdown !== outcome.afterMarkdown
    ) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown,
        },
      });
    }

    await this.store.recordUsage(feature.id, normalized);
    restoreEditorFocus();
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
      const result = await this.history.runInternalMutation(() =>
        this.codeBlockEngine!.applyPatchToSelection(cbSel, normalizedPatch),
      );
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans,
          },
        });
      }
      for (const item of recordList) {
        await this.store.recordUsage(item.feature.id, item.value);
      }
      restoreEditorFocus();
      return true;
    }

    const previewPayload: Record<string, string> = {};
    for (const [k, v] of Object.entries(normalizedPatch)) {
      if (typeof v === "string") previewPayload[k] = v;
    }
    this.styleEngine.ensureHref(encodeFormatHref(previewPayload));

    const outcome = await this.history.runInternalMutation(() =>
      this.backend.applyPatch(normalizedPatch),
    );
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }

    if (
      outcome.changed
      && typeof outcome.beforeMarkdown === "string"
      && typeof outcome.afterMarkdown === "string"
      && outcome.beforeMarkdown !== outcome.afterMarkdown
    ) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown,
        },
      });
    }

    for (const item of recordList) {
      await this.store.recordUsage(item.feature.id, item.value);
    }
    restoreEditorFocus();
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
      const result = await this.history.runInternalMutation(() =>
        this.codeBlockEngine!.applyPatchToSelection(cbSel, { [feature.paramKey]: null }),
      );
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans,
          },
        });
        restoreEditorFocus();
      } else if (!options?.silent) {
        this.context.ui.showNotice(messages.noStyledTextInSelection);
      }
      return result.changed;
    }

    const outcome = await this.history.runInternalMutation(() =>
      this.backend.applyPatch({ [feature.paramKey]: null }),
    );
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (!outcome.changed) {
      this.context.ui.showNotice(messages.noStyledTextInSelection);
      return false;
    }
    if (
      typeof outcome.beforeMarkdown === "string"
      && typeof outcome.afterMarkdown === "string"
      && outcome.beforeMarkdown !== outcome.afterMarkdown
    ) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown,
        },
      });
    }
    restoreEditorFocus();
    return true;
  }

  async clearAllSelectionFormats(options?: FormatActionOptions): Promise<boolean> {
    const messages = getMessages();

    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const result = await this.history.runInternalMutation(() =>
        this.codeBlockEngine!.applyPatchToSelection(cbSel, null),
      );
      if (!result.changed) {
        this.context.ui.showNotice(messages.noStyledTextInSelection);
        return false;
      }
      if (result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans,
          },
        });
      }
      this.context.ui.showNotice(messages.clearedSelectionStyles);
      restoreEditorFocus();
      return true;
    }

    const outcome = await this.history.runInternalMutation(() => this.backend.applyPatch(null));
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (!outcome.changed) {
      this.context.ui.showNotice(messages.noStyledTextInSelection);
      return false;
    }
    if (
      typeof outcome.beforeMarkdown === "string"
      && typeof outcome.afterMarkdown === "string"
      && outcome.beforeMarkdown !== outcome.afterMarkdown
    ) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown,
        },
      });
    }
    this.context.ui.showNotice(messages.clearedSelectionStyles);
    restoreEditorFocus();
    return true;
  }

  async stripCurrentNoteFormats(): Promise<boolean> {
    const messages = getMessages();
    const { mdOutcome, cbResult } = await this.history.runInternalMutation(async () => {
      const md = await this.backend.stripDocumentFormats();
      const cb = this.codeBlockEngine
        ? await this.codeBlockEngine.stripNoteFormats()
        : { count: 0, noteId: null, beforeSpans: [] };
      return { mdOutcome: md, cbResult: cb };
    });

    if (mdOutcome.status === "no-editor" && cbResult.count === 0) {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }

    const mdCount = mdOutcome.status === "stripped" ? mdOutcome.count : 0;
    const total = mdCount + cbResult.count;
    if (total === 0) {
      this.context.ui.showNotice(messages.noStyledTextInNote);
      return false;
    }

    const noteId =
      (mdOutcome.status === "stripped" ? mdOutcome.noteId : null)
      ?? cbResult.noteId
      ?? (mdOutcome.status === "unchanged" ? mdOutcome.noteId : null);

    if (noteId) {
      this.history.push({
        noteId,
        timestamp: Date.now(),
        ...(mdOutcome.status === "stripped"
          ? {
              markdown: {
                beforeMarkdown: mdOutcome.beforeMarkdown,
                afterMarkdown: mdOutcome.afterMarkdown,
              },
            }
          : {}),
        ...(cbResult.count > 0
          ? {
              codeBlock: {
                beforeSpans: cbResult.beforeSpans,
                afterSpans: [],
              },
            }
          : {}),
      });
    }

    this.context.ui.showNotice(messages.noteStylesCleared(total));
    restoreEditorFocus();
    return true;
  }

  async undoLastFormat(options?: { silent?: boolean }): Promise<boolean> {
    const messages = getMessages();
    const doc = await this.backend.getDocumentMarkdown();
    const noteId = doc?.noteId ?? this.history.getActiveNoteId();
    if (!noteId) {
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }

    const entry = this.history.peekUndo(noteId);
    if (!entry) {
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }

    const applied = await this.history.runInternalMutation(async () => {
      if (entry.markdown) {
        const restored = await this.backend.restoreDocumentMarkdown(
          noteId,
          entry.markdown.afterMarkdown,
          entry.markdown.beforeMarkdown,
        );
        if (!restored) return false;
      }
      if (entry.codeBlock && this.codeBlockEngine) {
        await this.codeBlockEngine.restoreNoteSpans(noteId, entry.codeBlock.beforeSpans);
      }
      return true;
    });

    if (!applied) {
      // Underlying document diverged outside plugin; discard stale entry cleanly.
      this.history.discardTopUndo(noteId);
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }

    this.history.commitUndoPop(noteId);
    restoreEditorFocus();
    return true;
  }

  async redoLastFormat(options?: { silent?: boolean }): Promise<boolean> {
    const messages = getMessages();
    const doc = await this.backend.getDocumentMarkdown();
    const noteId = doc?.noteId ?? this.history.getActiveNoteId();
    if (!noteId) {
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }

    const entry = this.history.peekRedo(noteId);
    if (!entry) {
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }

    const applied = await this.history.runInternalMutation(async () => {
      if (entry.markdown) {
        const restored = await this.backend.restoreDocumentMarkdown(
          noteId,
          entry.markdown.beforeMarkdown,
          entry.markdown.afterMarkdown,
        );
        if (!restored) return false;
      }
      if (entry.codeBlock && this.codeBlockEngine) {
        await this.codeBlockEngine.restoreNoteSpans(noteId, entry.codeBlock.afterSpans);
      }
      return true;
    });

    if (!applied) {
      this.history.discardTopRedo(noteId);
      if (!options?.silent) this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }

    this.history.commitRedoPop(noteId);
    restoreEditorFocus();
    return true;
  }
}
