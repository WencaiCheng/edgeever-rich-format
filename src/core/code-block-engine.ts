import {
  encodeFormatHref,
  mergeFormatPayload,
  type FormatPatch,
  type FormatPayload,
} from "./format-codec";
import type {
  FormatFeatureRegistry,
  HighlightVisualStyle,
} from "./feature-registry";
import {
  getHighlightColorPreset,
  hexToRgba,
  hexTokenToCss,
  normalizeHexToken,
} from "./palettes";
import {
  createRangeForOffsets,
  detectDomCodeBlockSelection,
  findEditorCodeBlocks,
  type DomCodeBlockSelection,
} from "../host/dom-selection";
import type { PluginContext } from "../types/edgeever-api";

export interface CodeBlockFormatSpan {
  blockIndex: number;
  blockHash: string;
  start: number;
  end: number;
  snippet: string;
  occurrence: number;
  payload: FormatPayload;
}

type StoredCodeBlockMap = Record<string, CodeBlockFormatSpan[]>;

const STORAGE_KEY_CODE_BLOCKS = "rich-format-codeblocks-v1";
const CODE_BLOCK_STYLE_ATTR = "data-ee-rf-codeblock-style";
const HIGHLIGHT_NAME_PREFIX = "ee-rf-cb-";

/** Deterministic FNV-1a 32-bit hash for resilient code block matching. */
export function hashCodeBlockText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/** Counts which 0-based occurrence of `snippet` starts at `start` in `blockText`. */
export function countSnippetOccurrence(
  blockText: string,
  start: number,
  snippet: string,
): number {
  if (!snippet) return 0;
  let occurrence = 0;
  let pos = 0;
  while (pos < start) {
    const idx = blockText.indexOf(snippet, pos);
    if (idx === -1 || idx >= start) break;
    occurrence += 1;
    pos = idx + 1;
  }
  return occurrence;
}

/**
 * Resolves a stored span's `[start, end)` inside the live `blockText`,
 * re-anchoring by `snippet` + `occurrence` if lines above were edited.
 */
export function resolveCodeBlockSpanOffsets(
  blockText: string,
  span: Pick<CodeBlockFormatSpan, "start" | "end" | "snippet" | "occurrence">,
): { start: number; end: number } | null {
  if (!span.snippet) return null;

  // Fast path: exact offsets still match the snippet
  if (
    span.start >= 0
    && span.end <= blockText.length
    && blockText.slice(span.start, span.end) === span.snippet
  ) {
    return { start: span.start, end: span.end };
  }

  // Re-anchor by snippet occurrences
  const matches: number[] = [];
  let pos = 0;
  while (pos <= blockText.length - span.snippet.length) {
    const idx = blockText.indexOf(span.snippet, pos);
    if (idx === -1) break;
    matches.push(idx);
    pos = idx + 1;
  }

  if (matches.length === 0) return null;
  if (span.occurrence >= 0 && span.occurrence < matches.length) {
    const matchedStart = matches[span.occurrence];
    return { start: matchedStart, end: matchedStart + span.snippet.length };
  }

  // Fallback: match closest to previous start offset
  let best = matches[0];
  let bestDist = Math.abs(best - span.start);
  for (const idx of matches) {
    const dist = Math.abs(idx - span.start);
    if (dist < bestDist) {
      best = idx;
      bestDist = dist;
    }
  }
  return { start: best, end: best + span.snippet.length };
}

/**
 * Pure interval algebra for applying or clearing a FormatPatch on a code block's
 * styled spans. Properly splits overlapping spans, merges payloads, drops empty
 * spans, and coalesces adjacent spans with identical payloads.
 */
export function applyPatchToCodeBlockSpans(
  existingSpans: readonly CodeBlockFormatSpan[],
  selectionStart: number,
  selectionEnd: number,
  blockIndex: number,
  blockText: string,
  patch: FormatPatch | null,
): { nextSpans: CodeBlockFormatSpan[]; changed: boolean } {
  if (selectionEnd <= selectionStart) {
    return { nextSpans: [...existingSpans], changed: false };
  }

  const blockHash = hashCodeBlockText(blockText);

  // Resolve all existing spans onto live offsets inside this code block
  const resolved: Array<{ start: number; end: number; payload: FormatPayload }> = [];
  for (const span of existingSpans) {
    const offsets = resolveCodeBlockSpanOffsets(blockText, span);
    if (!offsets) continue;
    resolved.push({
      start: offsets.start,
      end: offsets.end,
      payload: { ...span.payload },
    });
  }
  resolved.sort((a, b) => a.start - b.start || a.end - b.end);

  const pieces: Array<{ start: number; end: number; payload: FormatPayload }> = [];
  let cursor = selectionStart;

  for (const seg of resolved) {
    // Entirely before or after selection -> keep untouched
    if (seg.end <= selectionStart || seg.start >= selectionEnd) {
      pieces.push(seg);
      continue;
    }

    // Left remainder outside selection
    if (seg.start < selectionStart) {
      pieces.push({ start: seg.start, end: selectionStart, payload: { ...seg.payload } });
    }

    // Gap inside selection before this overlapping segment
    const overlapStart = Math.max(seg.start, selectionStart);
    if (patch !== null && overlapStart > cursor) {
      const gapPayload = mergeFormatPayload({}, patch);
      if (encodeFormatHref(gapPayload)) {
        pieces.push({ start: cursor, end: overlapStart, payload: gapPayload });
      }
    }

    // Overlapping middle segment
    const overlapEnd = Math.min(seg.end, selectionEnd);
    const mergedPayload = patch === null ? {} : mergeFormatPayload(seg.payload, patch);
    if (encodeFormatHref(mergedPayload)) {
      pieces.push({ start: overlapStart, end: overlapEnd, payload: mergedPayload });
    }

    cursor = Math.max(cursor, overlapEnd);

    // Right remainder outside selection
    if (seg.end > selectionEnd) {
      pieces.push({ start: selectionEnd, end: seg.end, payload: { ...seg.payload } });
    }
  }

  // Remaining uncovered tail inside selection
  if (patch !== null && cursor < selectionEnd) {
    const tailPayload = mergeFormatPayload({}, patch);
    if (encodeFormatHref(tailPayload)) {
      pieces.push({ start: cursor, end: selectionEnd, payload: tailPayload });
    }
  }

  pieces.sort((a, b) => a.start - b.start || a.end - b.end);

  // Coalesce adjacent spans with identical encoded payloads
  const coalesced: typeof pieces = [];
  for (const piece of pieces) {
    const prev = coalesced[coalesced.length - 1];
    if (
      prev
      && prev.end === piece.start
      && encodeFormatHref(prev.payload) === encodeFormatHref(piece.payload)
    ) {
      prev.end = piece.end;
    } else {
      coalesced.push({ ...piece });
    }
  }

  const nextSpans: CodeBlockFormatSpan[] = coalesced.map((seg) => {
    const snippet = blockText.slice(seg.start, seg.end);
    return {
      blockIndex,
      blockHash,
      start: seg.start,
      end: seg.end,
      snippet,
      occurrence: countSnippetOccurrence(blockText, seg.start, snippet),
      payload: seg.payload,
    };
  });

  const beforeSig = JSON.stringify(
    resolved.map((s) => [s.start, s.end, encodeFormatHref(s.payload)]),
  );
  const afterSig = JSON.stringify(
    nextSpans.map((s) => [s.start, s.end, encodeFormatHref(s.payload)]),
  );

  return {
    nextSpans,
    changed: beforeSig !== afterSig,
  };
}

/** Converts a canonical FormatPayload into a valid CSS Custom Highlight identifier. */
export function payloadToHighlightName(payload: FormatPayload): string | null {
  const encoded = encodeFormatHref(payload);
  if (!encoded) return null;
  const slug = encoded
    .replace(/^#eefmt\??/, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return slug ? `${HIGHLIGHT_NAME_PREFIX}${slug}` : null;
}

/**
 * Generates CSS `::highlight(ee-rf-cb-...)` rules (light + dark mode) obeying
 * the W3C CSS Custom Highlight API allowed property set (`color`,
 * `background-color`, `text-decoration`).
 */
export function buildCodeBlockHighlightCss(
  payloads: Iterable<FormatPayload>,
  registry: FormatFeatureRegistry,
  highlightStyle: HighlightVisualStyle,
): string {
  const rules: string[] = [];
  const seen = new Set<string>();

  for (const payload of payloads) {
    const name = payloadToHighlightName(payload);
    if (!name || seen.has(name)) continue;
    seen.add(name);

    const lightDecls: string[] = [];
    const darkDecls: string[] = [];

    for (const [paramKey, rawValue] of Object.entries(payload)) {
      const feature = registry.getByParamKey(paramKey);
      if (!feature) continue;
      const normalized = feature.normalizeValue(rawValue);
      if (!normalized) continue;

      if (feature.kind === "highlight") {
        // ::highlight() supports `background-color` and `text-decoration-*` (not linear-gradient/padding)
        lightDecls.push(...resolveHighlightPseudoDecls(normalized, "light", highlightStyle));
        darkDecls.push(...resolveHighlightPseudoDecls(normalized, "dark", highlightStyle));
      } else {
        // Strip `!important` and keep only spec-safe declarations for ::highlight()
        for (const decl of feature.toCssDeclarations(normalized, { appearance: "light", highlightStyle })) {
          const safe = sanitizeHighlightPseudoDecl(decl);
          if (safe) lightDecls.push(safe);
        }
        for (const decl of feature.toCssDeclarations(normalized, { appearance: "dark", highlightStyle })) {
          const safe = sanitizeHighlightPseudoDecl(decl);
          if (safe) darkDecls.push(safe);
        }
      }
    }

    if (lightDecls.length > 0) {
      rules.push(`::highlight(${name}) {\n  ${lightDecls.join(";\n  ")};\n}`);
    }
    if (darkDecls.length > 0) {
      rules.push(`:root.dark ::highlight(${name}) {\n  ${darkDecls.join(";\n  ")};\n}`);
    }
  }

  return rules.join("\n\n");
}

function resolveHighlightPseudoDecls(
  value: string,
  appearance: "light" | "dark",
  highlightStyle: HighlightVisualStyle,
): string[] {
  const preset = getHighlightColorPreset(value);
  let color: string | null = null;

  if (preset) {
    if (highlightStyle === "vivid") {
      color = appearance === "dark" ? (preset.vividDark ?? preset.dark) : (preset.vividLight ?? preset.light);
    } else {
      color = appearance === "dark" ? preset.dark : preset.light;
    }
  } else {
    const hex = normalizeHexToken(value);
    if (hex) {
      color = appearance === "dark"
        ? hexToRgba(hex, highlightStyle === "vivid" ? 0.5 : 0.36)
        : (highlightStyle === "vivid" ? hexTokenToCss(hex) : hexToRgba(hex, 0.72));
    }
  }

  if (!color) return [];

  if (highlightStyle === "underline-bar") {
    return [
      "text-decoration-line: underline",
      `text-decoration-color: ${color}`,
      "text-decoration-thickness: 3px",
      "text-underline-offset: 2px",
    ];
  }
  return [`background-color: ${color}`];
}

function sanitizeHighlightPseudoDecl(decl: string): string | null {
  const cleaned = decl.replace(/\s*!important\s*$/i, "").trim();
  if (/^(?:color|background-color|text-decoration(?:-[a-z]+)?|text-shadow)\s*:/i.test(cleaned)) {
    return cleaned;
  }
  return null;
}

interface HighlightRegistryLike {
  set(name: string, highlight: unknown): void;
  delete(name: string): boolean;
}

function getCssHighlights(): HighlightRegistryLike | null {
  if (typeof globalThis === "undefined") return null;
  const cssGlobal = (globalThis as { CSS?: { highlights?: HighlightRegistryLike } }).CSS;
  const HighlightCtor = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
  if (!cssGlobal?.highlights || typeof HighlightCtor !== "function") return null;
  return cssGlobal.highlights;
}

/**
 * Manages persistent font color & highlight color inside EdgeEver code blocks
 * using the zero-DOM-mutation CSS Custom Highlight API (`CSS.highlights`).
 */
export class CodeBlockFormatEngine {
  private storeMap: StoredCodeBlockMap = {};
  private styleEl: HTMLStyleElement | null = null;
  private activeHighlightNames = new Set<string>();
  private observer: MutationObserver | null = null;
  private rafId: number | null = null;
  private activeNoteId: string | null = null;
  private highlightStyle: HighlightVisualStyle = "soft";
  private disposed = false;
  private readonly onActiveNoteChange?: (noteId: string | null) => void;

  constructor(
    private readonly context: PluginContext,
    private readonly registry: FormatFeatureRegistry,
    options?: { onActiveNoteChange?: (noteId: string | null) => void },
  ) {
    this.onActiveNoteChange = options?.onActiveNoteChange;
  }

  async mount(highlightStyle: HighlightVisualStyle): Promise<void> {
    this.disposed = false;
    this.highlightStyle = highlightStyle;
    await this.loadFromStorage();

    if (typeof document !== "undefined") {
      if (!this.styleEl) {
        const style = document.createElement("style");
        style.setAttribute(CODE_BLOCK_STYLE_ATTR, "true");
        document.head.appendChild(style);
        this.styleEl = style;
      }
      this.startObserver();
      await this.syncActiveNoteFromEditor();
    }
  }

  setHighlightStyle(style: HighlightVisualStyle): void {
    if (this.highlightStyle === style) return;
    this.highlightStyle = style;
    this.renderActiveNoteHighlights();
  }

  detectSelection(): DomCodeBlockSelection | null {
    return detectDomCodeBlockSelection();
  }

  async inspectSelection(domSel: DomCodeBlockSelection): Promise<FormatPayload> {
    const noteId = await this.resolveActiveNoteId();
    if (!noteId) return {};
    const noteSpans = this.storeMap[noteId] ?? [];
    const blockHash = hashCodeBlockText(domSel.blockText);
    const matching = noteSpans.filter(
      (span) => span.blockHash === blockHash || span.blockIndex === domSel.blockIndex,
    );

    const overlapping: FormatPayload[] = [];
    for (const span of matching) {
      const resolved = resolveCodeBlockSpanOffsets(domSel.blockText, span);
      if (!resolved) continue;
      if (resolved.end > domSel.start && resolved.start < domSel.end) {
        overlapping.push(span.payload);
      }
    }

    if (overlapping.length === 0) return {};
    const shared: FormatPayload = {};
    for (const [k, v] of Object.entries(overlapping[0])) {
      if (overlapping.every((p) => p[k] === v)) {
        shared[k] = v;
      }
    }
    return shared;
  }

  getNoteSpans(noteId: string): CodeBlockFormatSpan[] {
    return (this.storeMap[noteId] ?? []).map((span) => ({
      ...span,
      payload: { ...span.payload },
    }));
  }

  async restoreNoteSpans(noteId: string, spans: readonly CodeBlockFormatSpan[]): Promise<void> {
    this.activeNoteId = noteId;
    if (spans.length === 0) {
      delete this.storeMap[noteId];
    } else {
      this.storeMap[noteId] = spans.map((span) => ({
        ...span,
        payload: { ...span.payload },
      }));
    }
    await this.saveToStorage();
    this.renderActiveNoteHighlights();
  }

  async applyPatchToSelection(
    domSel: DomCodeBlockSelection,
    patch: FormatPatch | null,
  ): Promise<{
    changed: boolean;
    noteId: string | null;
    beforeSpans: CodeBlockFormatSpan[];
    afterSpans: CodeBlockFormatSpan[];
  }> {
    const noteId = await this.resolveActiveNoteId();
    if (!noteId) return { changed: false, noteId: null, beforeSpans: [], afterSpans: [] };
    this.activeNoteId = noteId;

    const existingAll = this.getNoteSpans(noteId);
    const blockHash = hashCodeBlockText(domSel.blockText);

    const belongsToBlock = (span: CodeBlockFormatSpan) =>
      span.blockHash === blockHash
      || (span.blockIndex === domSel.blockIndex && resolveCodeBlockSpanOffsets(domSel.blockText, span) !== null);

    const otherBlockSpans = existingAll.filter((span) => !belongsToBlock(span));
    const thisBlockSpans = existingAll.filter(belongsToBlock);

    const { nextSpans, changed } = applyPatchToCodeBlockSpans(
      thisBlockSpans,
      domSel.start,
      domSel.end,
      domSel.blockIndex,
      domSel.blockText,
      patch,
    );

    if (!changed) {
      return { changed: false, noteId, beforeSpans: existingAll, afterSpans: existingAll };
    }

    const mergedAll = [...otherBlockSpans, ...nextSpans];
    if (mergedAll.length === 0) {
      delete this.storeMap[noteId];
    } else {
      this.storeMap[noteId] = mergedAll;
    }

    await this.saveToStorage();
    this.renderActiveNoteHighlights();
    return {
      changed: true,
      noteId,
      beforeSpans: existingAll,
      afterSpans: this.getNoteSpans(noteId),
    };
  }

  async stripNoteFormats(noteId?: string): Promise<{
    count: number;
    noteId: string | null;
    beforeSpans: CodeBlockFormatSpan[];
  }> {
    const targetId = noteId ?? (await this.resolveActiveNoteId());
    if (!targetId) return { count: 0, noteId: null, beforeSpans: [] };
    const existing = this.getNoteSpans(targetId);
    if (existing.length === 0) return { count: 0, noteId: targetId, beforeSpans: [] };

    const count = existing.length;
    delete this.storeMap[targetId];
    await this.saveToStorage();
    this.renderActiveNoteHighlights();
    return { count, noteId: targetId, beforeSpans: existing };
  }

  async syncActiveNoteFromEditor(): Promise<void> {
    if (this.disposed) return;
    const noteId = await this.resolveActiveNoteId();
    if (noteId !== this.activeNoteId) {
      this.activeNoteId = noteId;
      this.onActiveNoteChange?.(noteId);
    }
    this.renderActiveNoteHighlights();
  }

  renderActiveNoteHighlights(): void {
    if (this.disposed || typeof document === "undefined") return;
    const registry = getCssHighlights();

    // Clear previously registered plugin highlights before repopulating
    if (registry) {
      for (const name of this.activeHighlightNames) {
        registry.delete(name);
      }
    }
    this.activeHighlightNames.clear();

    if (!this.activeNoteId) {
      if (this.styleEl) this.styleEl.textContent = "";
      return;
    }

    const spans = this.storeMap[this.activeNoteId];
    if (!spans || spans.length === 0) {
      if (this.styleEl) this.styleEl.textContent = "";
      return;
    }

    const codeBlocks = findEditorCodeBlocks(document);
    if (codeBlocks.length === 0) {
      if (this.styleEl) this.styleEl.textContent = "";
      return;
    }

    const blockInfos = codeBlocks.map((el, index) => {
      const text = el.textContent ?? "";
      return { el, index, text, hash: hashCodeBlockText(text) };
    });

    const groupedRanges = new Map<string, { payload: FormatPayload; ranges: Range[] }>();

    for (const span of spans) {
      const targetBlock =
        blockInfos.find((b) => b.index === span.blockIndex && b.hash === span.blockHash)
        ?? blockInfos.find((b) => b.hash === span.blockHash)
        ?? blockInfos.find(
          (b) => b.index === span.blockIndex && resolveCodeBlockSpanOffsets(b.text, span) !== null,
        )
        ?? blockInfos.find((b) => resolveCodeBlockSpanOffsets(b.text, span) !== null);

      if (!targetBlock) continue;
      const offsets = resolveCodeBlockSpanOffsets(targetBlock.text, span);
      if (!offsets) continue;

      const range = createRangeForOffsets(targetBlock.el, offsets.start, offsets.end);
      if (!range) continue;

      const name = payloadToHighlightName(span.payload);
      if (!name) continue;

      let bucket = groupedRanges.get(name);
      if (!bucket) {
        bucket = { payload: span.payload, ranges: [] };
        groupedRanges.set(name, bucket);
      }
      bucket.ranges.push(range);
    }

    const HighlightCtor = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
    const activePayloads: FormatPayload[] = [];

    for (const [name, bucket] of groupedRanges.entries()) {
      if (bucket.ranges.length === 0) continue;
      activePayloads.push(bucket.payload);
      if (registry && typeof HighlightCtor === "function") {
        registry.set(name, new HighlightCtor(...bucket.ranges));
        this.activeHighlightNames.add(name);
      }
    }

    if (this.styleEl) {
      this.styleEl.textContent = buildCodeBlockHighlightCss(
        activePayloads,
        this.registry,
        this.highlightStyle,
      );
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    const registry = getCssHighlights();
    if (registry) {
      for (const name of this.activeHighlightNames) {
        registry.delete(name);
      }
    }
    this.activeHighlightNames.clear();
    this.styleEl?.remove();
    this.styleEl = null;
  }

  private startObserver(): void {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed) return;
      this.scheduleRefresh();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  private scheduleRefresh(): void {
    if (this.rafId !== null) return;
    const schedule = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame
      : (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 32);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed) {
        void this.syncActiveNoteFromEditor();
      }
    });
  }

  private async resolveActiveNoteId(): Promise<string | null> {
    try {
      const doc = await this.context.editor.getDocument();
      if (doc?.noteId) return doc.noteId;
    } catch {
      // Fall back to getSelection
    }
    try {
      const sel = await this.context.editor.getSelection();
      if (sel?.noteId) return sel.noteId;
    } catch {
      // Ignore
    }
    return this.activeNoteId;
  }

  private async loadFromStorage(): Promise<void> {
    try {
      const saved = await this.context.storage.get<StoredCodeBlockMap>(STORAGE_KEY_CODE_BLOCKS);
      if (saved && typeof saved === "object") {
        this.storeMap = { ...saved };
      }
    } catch {
      this.storeMap = {};
    }
  }

  private async saveToStorage(): Promise<void> {
    try {
      await this.context.storage.set(STORAGE_KEY_CODE_BLOCKS, this.storeMap);
    } catch {
      // Never block formatting actions on storage error.
    }
  }
}
