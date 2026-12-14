// src/core/format-codec.ts
var FORMAT_HREF_PREFIX = "#eefmt";
var FORMAT_HREF_QUERY_PREFIX = "#eefmt?";
var SAFE_KEY_PATTERN = /^[a-z][a-z0-9_-]{0,15}$/;
var SAFE_VALUE_PATTERN = /^[a-z0-9_-]{1,32}$/i;
function isFormatHref(href) {
  if (typeof href !== "string")
    return false;
  const trimmed = href.trim();
  return trimmed === FORMAT_HREF_PREFIX || trimmed.startsWith(FORMAT_HREF_QUERY_PREFIX);
}
function parseFormatHref(href) {
  if (!isFormatHref(href))
    return null;
  const trimmed = href.trim();
  if (trimmed === FORMAT_HREF_PREFIX)
    return {};
  const query = trimmed.slice(FORMAT_HREF_QUERY_PREFIX.length);
  if (!query)
    return {};
  const payload = {};
  for (const part of query.split("&")) {
    if (!part)
      continue;
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0)
      continue;
    const rawKey = decodeSafe(part.slice(0, eqIndex)).toLowerCase();
    const rawVal = decodeSafe(part.slice(eqIndex + 1));
    if (!SAFE_KEY_PATTERN.test(rawKey) || !SAFE_VALUE_PATTERN.test(rawVal))
      continue;
    payload[rawKey] = rawVal.toLowerCase();
  }
  return payload;
}
function encodeFormatHref(payload) {
  const entries = Object.entries(payload).filter(([key, val]) => SAFE_KEY_PATTERN.test(key) && SAFE_VALUE_PATTERN.test(val)).sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0)
    return null;
  const query = entries.map(([key, val]) => `${key}=${val.toLowerCase()}`).join("&");
  return `${FORMAT_HREF_QUERY_PREFIX}${query}`;
}
function mergeFormatPayload(existing, patch) {
  const next = { ...existing ?? {} };
  for (const [key, value] of Object.entries(patch)) {
    const normalizedKey = key.toLowerCase();
    if (!SAFE_KEY_PATTERN.test(normalizedKey))
      continue;
    if (value === null) {
      delete next[normalizedKey];
    } else if (typeof value === "string" && SAFE_VALUE_PATTERN.test(value)) {
      next[normalizedKey] = value.toLowerCase();
    }
  }
  return next;
}
function decodeSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// src/core/palettes.ts
var TEXT_COLOR_PRESETS = [
  { id: "red", light: "#dc2626", dark: "#f87171", swatchLight: "#dc2626", swatchDark: "#f87171" },
  { id: "orange", light: "#ea580c", dark: "#fb923c", swatchLight: "#ea580c", swatchDark: "#fb923c" },
  { id: "amber", light: "#b45309", dark: "#fbbf24", swatchLight: "#d97706", swatchDark: "#fbbf24" },
  { id: "green", light: "#15803d", dark: "#4ade80", swatchLight: "#16a34a", swatchDark: "#4ade80" },
  { id: "teal", light: "#0f766e", dark: "#2dd4bf", swatchLight: "#0d9488", swatchDark: "#2dd4bf" },
  { id: "blue", light: "#1d4ed8", dark: "#60a5fa", swatchLight: "#2563eb", swatchDark: "#60a5fa" },
  { id: "indigo", light: "#4338ca", dark: "#818cf8", swatchLight: "#4f46e5", swatchDark: "#818cf8" },
  { id: "purple", light: "#7e22ce", dark: "#c084fc", swatchLight: "#9333ea", swatchDark: "#c084fc" },
  { id: "pink", light: "#be185d", dark: "#f472b6", swatchLight: "#db2777", swatchDark: "#f472b6" },
  { id: "gray", light: "#64748b", dark: "#94a3b8", swatchLight: "#64748b", swatchDark: "#94a3b8" }
];
var HIGHLIGHT_COLOR_PRESETS = [
  {
    id: "yellow",
    light: "rgba(254, 240, 138, 0.82)",
    dark: "rgba(234, 179, 8, 0.34)",
    vividLight: "#fef08a",
    vividDark: "rgba(234, 179, 8, 0.52)",
    swatchLight: "#fef08a",
    swatchDark: "#ca8a04"
  },
  {
    id: "amber",
    light: "rgba(254, 215, 170, 0.82)",
    dark: "rgba(249, 115, 22, 0.32)",
    vividLight: "#fed7aa",
    vividDark: "rgba(249, 115, 22, 0.5)",
    swatchLight: "#fed7aa",
    swatchDark: "#ea580c"
  },
  {
    id: "red",
    light: "rgba(254, 202, 202, 0.8)",
    dark: "rgba(239, 68, 68, 0.32)",
    vividLight: "#fecaca",
    vividDark: "rgba(239, 68, 68, 0.5)",
    swatchLight: "#fecaca",
    swatchDark: "#dc2626"
  },
  {
    id: "pink",
    light: "rgba(251, 207, 232, 0.8)",
    dark: "rgba(236, 72, 153, 0.32)",
    vividLight: "#fbcfe8",
    vividDark: "rgba(236, 72, 153, 0.5)",
    swatchLight: "#fbcfe8",
    swatchDark: "#db2777"
  },
  {
    id: "purple",
    light: "rgba(233, 213, 255, 0.82)",
    dark: "rgba(168, 85, 247, 0.32)",
    vividLight: "#e9d5ff",
    vividDark: "rgba(168, 85, 247, 0.5)",
    swatchLight: "#e9d5ff",
    swatchDark: "#9333ea"
  },
  {
    id: "blue",
    light: "rgba(191, 219, 254, 0.82)",
    dark: "rgba(59, 130, 246, 0.34)",
    vividLight: "#bfdbfe",
    vividDark: "rgba(59, 130, 246, 0.52)",
    swatchLight: "#bfdbfe",
    swatchDark: "#2563eb"
  },
  {
    id: "cyan",
    light: "rgba(165, 243, 252, 0.8)",
    dark: "rgba(6, 182, 212, 0.32)",
    vividLight: "#a5f3fc",
    vividDark: "rgba(6, 182, 212, 0.5)",
    swatchLight: "#a5f3fc",
    swatchDark: "#0891b2"
  },
  {
    id: "green",
    light: "rgba(187, 247, 208, 0.82)",
    dark: "rgba(34, 197, 94, 0.32)",
    vividLight: "#bbf7d0",
    vividDark: "rgba(34, 197, 94, 0.5)",
    swatchLight: "#bbf7d0",
    swatchDark: "#16a34a"
  },
  {
    id: "lime",
    light: "rgba(217, 249, 157, 0.82)",
    dark: "rgba(132, 204, 22, 0.32)",
    vividLight: "#d9f99d",
    vividDark: "rgba(132, 204, 22, 0.5)",
    swatchLight: "#d9f99d",
    swatchDark: "#65a30d"
  },
  {
    id: "gray",
    light: "rgba(226, 232, 240, 0.88)",
    dark: "rgba(148, 163, 184, 0.28)",
    vividLight: "#cbd5e1",
    vividDark: "rgba(148, 163, 184, 0.44)",
    swatchLight: "#e2e8f0",
    swatchDark: "#64748b"
  }
];
var TEXT_PRESET_MAP = new Map(TEXT_COLOR_PRESETS.map((p) => [p.id, p]));
var HIGHLIGHT_PRESET_MAP = new Map(HIGHLIGHT_COLOR_PRESETS.map((p) => [p.id, p]));
function getTextColorPreset(id) {
  return TEXT_PRESET_MAP.get(id.toLowerCase());
}
function getHighlightColorPreset(id) {
  return HIGHLIGHT_PRESET_MAP.get(id.toLowerCase());
}
function normalizeHexToken(raw) {
  const cleaned = raw.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(cleaned)) {
    return cleaned.split("").map((ch) => ch + ch).join("");
  }
  if (/^[0-9a-f]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}
function hexTokenToCss(hexToken) {
  return `#${hexToken}`;
}
function hexToRgba(hexToken, alpha) {
  const norm = normalizeHexToken(hexToken);
  if (!norm)
    return null;
  const r = Number.parseInt(norm.slice(0, 2), 16);
  const g = Number.parseInt(norm.slice(2, 4), 16);
  const b = Number.parseInt(norm.slice(4, 6), 16);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}
function parseCustomColorsSetting(raw) {
  if (!raw || typeof raw !== "string")
    return [];
  const seen = new Set;
  const result = [];
  for (const token of raw.split(/[\s,;]+/)) {
    if (!token)
      continue;
    const normalized = normalizeHexToken(token);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
      if (result.length >= 24)
        break;
    }
  }
  return result;
}

// src/host/dom-selection.ts
function findEditorCodeBlocks(root = document) {
  const editor = root.querySelector(".ProseMirror");
  if (!editor)
    return [];
  const seen = new Set;
  const result = [];
  const candidates = editor.querySelectorAll(".edgeever-code-source, pre");
  for (const el of candidates) {
    const owner = el.closest(".edgeever-code-source") ?? el.closest("pre") ?? el;
    if (owner.closest(".edgeever-mermaid-preview, [data-note-properties]"))
      continue;
    const codeInner = owner.querySelector(":scope > code") ?? owner;
    if (seen.has(codeInner))
      continue;
    seen.add(codeInner);
    result.push(codeInner);
  }
  return result;
}
function computeOffsetsInContainer(container, range) {
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
    return null;
  }
  try {
    const startRange = document.createRange();
    startRange.setStart(container, 0);
    startRange.setEnd(range.startContainer, range.startOffset);
    const start = startRange.toString().length;
    const endRange = document.createRange();
    endRange.setStart(container, 0);
    endRange.setEnd(range.endContainer, range.endOffset);
    const end = endRange.toString().length;
    if (end <= start)
      return null;
    return { start, end };
  } catch {
    return null;
  }
}
function createRangeForOffsets(container, start, end) {
  if (typeof document === "undefined" || start < 0 || end <= start)
    return null;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let startNode = null;
  let startNodeOffset = 0;
  let endNode = null;
  let endNodeOffset = 0;
  let current = walker.nextNode();
  while (current) {
    const len = current.data.length;
    const nextOffset = offset + len;
    if (!startNode && start >= offset && start <= nextOffset) {
      if (start < nextOffset || len === 0) {
        startNode = current;
        startNodeOffset = start - offset;
      }
    }
    if (startNode && end >= offset && end <= nextOffset) {
      endNode = current;
      endNodeOffset = end - offset;
      break;
    }
    offset = nextOffset;
    current = walker.nextNode();
  }
  if (!startNode || !endNode)
    return null;
  try {
    const range = document.createRange();
    range.setStart(startNode, startNodeOffset);
    range.setEnd(endNode, endNodeOffset);
    return range;
  } catch {
    return null;
  }
}
function detectDomCodeBlockSelection() {
  if (typeof window === "undefined" || typeof document === "undefined")
    return null;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0)
    return null;
  const range = sel.getRangeAt(0);
  const ancestor = range.commonAncestorContainer;
  const el = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
  if (!el)
    return null;
  if (el.closest(".cm-editor"))
    return null;
  const proseMirror = el.closest(".ProseMirror");
  if (!proseMirror)
    return null;
  const codeBlockHost = el.closest(".edgeever-code-source, pre");
  if (!codeBlockHost || !proseMirror.contains(codeBlockHost))
    return null;
  const codeBlocks = findEditorCodeBlocks(document);
  const codeElement = codeBlockHost.querySelector(":scope > code") ?? codeBlockHost;
  const blockIndex = codeBlocks.indexOf(codeElement);
  if (blockIndex === -1)
    return null;
  const offsets = computeOffsetsInContainer(codeElement, range);
  if (!offsets)
    return null;
  const blockText = codeElement.textContent ?? "";
  const snippet = blockText.slice(offsets.start, offsets.end);
  if (!snippet)
    return null;
  return {
    codeElement,
    blockIndex,
    blockText,
    start: offsets.start,
    end: offsets.end,
    snippet
  };
}
function isDomSelectionInsideSingleBlockquote() {
  if (typeof window === "undefined" || typeof document === "undefined")
    return false;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0)
    return false;
  const range = sel.getRangeAt(0);
  const ancestor = range.commonAncestorContainer;
  const el = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
  if (!el)
    return false;
  const proseMirror = el.closest(".ProseMirror");
  if (!proseMirror)
    return false;
  const blockquote = el.closest("blockquote");
  return Boolean(blockquote && proseMirror.contains(blockquote));
}

// src/core/code-block-engine.ts
var STORAGE_KEY_CODE_BLOCKS = "rich-format-codeblocks-v1";
var CODE_BLOCK_STYLE_ATTR = "data-ee-rf-codeblock-style";
var HIGHLIGHT_NAME_PREFIX = "ee-rf-cb-";
function hashCodeBlockText(text) {
  let hash = 2166136261;
  for (let i = 0;i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
function countSnippetOccurrence(blockText, start, snippet) {
  if (!snippet)
    return 0;
  let occurrence = 0;
  let pos = 0;
  while (pos < start) {
    const idx = blockText.indexOf(snippet, pos);
    if (idx === -1 || idx >= start)
      break;
    occurrence += 1;
    pos = idx + 1;
  }
  return occurrence;
}
function resolveCodeBlockSpanOffsets(blockText, span) {
  if (!span.snippet)
    return null;
  if (span.start >= 0 && span.end <= blockText.length && blockText.slice(span.start, span.end) === span.snippet) {
    return { start: span.start, end: span.end };
  }
  const matches = [];
  let pos = 0;
  while (pos <= blockText.length - span.snippet.length) {
    const idx = blockText.indexOf(span.snippet, pos);
    if (idx === -1)
      break;
    matches.push(idx);
    pos = idx + 1;
  }
  if (matches.length === 0)
    return null;
  if (span.occurrence >= 0 && span.occurrence < matches.length) {
    const matchedStart = matches[span.occurrence];
    return { start: matchedStart, end: matchedStart + span.snippet.length };
  }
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
function applyPatchToCodeBlockSpans(existingSpans, selectionStart, selectionEnd, blockIndex, blockText, patch) {
  if (selectionEnd <= selectionStart) {
    return { nextSpans: [...existingSpans], changed: false };
  }
  const blockHash = hashCodeBlockText(blockText);
  const resolved = [];
  for (const span of existingSpans) {
    const offsets = resolveCodeBlockSpanOffsets(blockText, span);
    if (!offsets)
      continue;
    resolved.push({
      start: offsets.start,
      end: offsets.end,
      payload: { ...span.payload }
    });
  }
  resolved.sort((a, b) => a.start - b.start || a.end - b.end);
  const pieces = [];
  let cursor = selectionStart;
  for (const seg of resolved) {
    if (seg.end <= selectionStart || seg.start >= selectionEnd) {
      pieces.push(seg);
      continue;
    }
    if (seg.start < selectionStart) {
      pieces.push({ start: seg.start, end: selectionStart, payload: { ...seg.payload } });
    }
    const overlapStart = Math.max(seg.start, selectionStart);
    if (patch !== null && overlapStart > cursor) {
      const gapPayload = mergeFormatPayload({}, patch);
      if (encodeFormatHref(gapPayload)) {
        pieces.push({ start: cursor, end: overlapStart, payload: gapPayload });
      }
    }
    const overlapEnd = Math.min(seg.end, selectionEnd);
    const mergedPayload = patch === null ? {} : mergeFormatPayload(seg.payload, patch);
    if (encodeFormatHref(mergedPayload)) {
      pieces.push({ start: overlapStart, end: overlapEnd, payload: mergedPayload });
    }
    cursor = Math.max(cursor, overlapEnd);
    if (seg.end > selectionEnd) {
      pieces.push({ start: selectionEnd, end: seg.end, payload: { ...seg.payload } });
    }
  }
  if (patch !== null && cursor < selectionEnd) {
    const tailPayload = mergeFormatPayload({}, patch);
    if (encodeFormatHref(tailPayload)) {
      pieces.push({ start: cursor, end: selectionEnd, payload: tailPayload });
    }
  }
  pieces.sort((a, b) => a.start - b.start || a.end - b.end);
  const coalesced = [];
  for (const piece of pieces) {
    const prev = coalesced[coalesced.length - 1];
    if (prev && prev.end === piece.start && encodeFormatHref(prev.payload) === encodeFormatHref(piece.payload)) {
      prev.end = piece.end;
    } else {
      coalesced.push({ ...piece });
    }
  }
  const nextSpans = coalesced.map((seg) => {
    const snippet = blockText.slice(seg.start, seg.end);
    return {
      blockIndex,
      blockHash,
      start: seg.start,
      end: seg.end,
      snippet,
      occurrence: countSnippetOccurrence(blockText, seg.start, snippet),
      payload: seg.payload
    };
  });
  const beforeSig = JSON.stringify(resolved.map((s) => [s.start, s.end, encodeFormatHref(s.payload)]));
  const afterSig = JSON.stringify(nextSpans.map((s) => [s.start, s.end, encodeFormatHref(s.payload)]));
  return {
    nextSpans,
    changed: beforeSig !== afterSig
  };
}
function payloadToHighlightName(payload) {
  const encoded = encodeFormatHref(payload);
  if (!encoded)
    return null;
  const slug = encoded.replace(/^#eefmt\??/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return slug ? `${HIGHLIGHT_NAME_PREFIX}${slug}` : null;
}
function buildCodeBlockHighlightCss(payloads, registry, highlightStyle) {
  const rules = [];
  const seen = new Set;
  for (const payload of payloads) {
    const name = payloadToHighlightName(payload);
    if (!name || seen.has(name))
      continue;
    seen.add(name);
    const lightDecls = [];
    const darkDecls = [];
    for (const [paramKey, rawValue] of Object.entries(payload)) {
      const feature = registry.getByParamKey(paramKey);
      if (!feature)
        continue;
      const normalized = feature.normalizeValue(rawValue);
      if (!normalized)
        continue;
      if (feature.kind === "highlight") {
        lightDecls.push(...resolveHighlightPseudoDecls(normalized, "light", highlightStyle));
        darkDecls.push(...resolveHighlightPseudoDecls(normalized, "dark", highlightStyle));
      } else {
        for (const decl of feature.toCssDeclarations(normalized, { appearance: "light", highlightStyle })) {
          const safe = sanitizeHighlightPseudoDecl(decl);
          if (safe)
            lightDecls.push(safe);
        }
        for (const decl of feature.toCssDeclarations(normalized, { appearance: "dark", highlightStyle })) {
          const safe = sanitizeHighlightPseudoDecl(decl);
          if (safe)
            darkDecls.push(safe);
        }
      }
    }
    if (lightDecls.length > 0) {
      rules.push(`::highlight(${name}) {
  ${lightDecls.join(`;
  `)};
}`);
    }
    if (darkDecls.length > 0) {
      rules.push(`:root.dark ::highlight(${name}) {
  ${darkDecls.join(`;
  `)};
}`);
    }
  }
  return rules.join(`

`);
}
function resolveHighlightPseudoDecls(value, appearance, highlightStyle) {
  const preset = getHighlightColorPreset(value);
  let color = null;
  if (preset) {
    if (highlightStyle === "vivid") {
      color = appearance === "dark" ? preset.vividDark ?? preset.dark : preset.vividLight ?? preset.light;
    } else {
      color = appearance === "dark" ? preset.dark : preset.light;
    }
  } else {
    const hex = normalizeHexToken(value);
    if (hex) {
      color = appearance === "dark" ? hexToRgba(hex, highlightStyle === "vivid" ? 0.5 : 0.36) : highlightStyle === "vivid" ? hexTokenToCss(hex) : hexToRgba(hex, 0.72);
    }
  }
  if (!color)
    return [];
  if (highlightStyle === "underline-bar") {
    return [
      "text-decoration-line: underline",
      `text-decoration-color: ${color}`,
      "text-decoration-thickness: 3px",
      "text-underline-offset: 2px"
    ];
  }
  return [`background-color: ${color}`];
}
function sanitizeHighlightPseudoDecl(decl) {
  const cleaned = decl.replace(/\s*!important\s*$/i, "").trim();
  if (/^(?:color|background-color|text-decoration(?:-[a-z]+)?|text-shadow)\s*:/i.test(cleaned)) {
    return cleaned;
  }
  return null;
}
function getCssHighlights() {
  if (typeof globalThis === "undefined")
    return null;
  const cssGlobal = globalThis.CSS;
  const HighlightCtor = globalThis.Highlight;
  if (!cssGlobal?.highlights || typeof HighlightCtor !== "function")
    return null;
  return cssGlobal.highlights;
}

class CodeBlockFormatEngine {
  context;
  registry;
  storeMap = {};
  styleEl = null;
  activeHighlightNames = new Set;
  observer = null;
  rafId = null;
  activeNoteId = null;
  highlightStyle = "soft";
  disposed = false;
  onActiveNoteChange;
  constructor(context, registry, options) {
    this.context = context;
    this.registry = registry;
    this.onActiveNoteChange = options?.onActiveNoteChange;
  }
  async mount(highlightStyle) {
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
  setHighlightStyle(style) {
    if (this.highlightStyle === style)
      return;
    this.highlightStyle = style;
    this.renderActiveNoteHighlights();
  }
  detectSelection() {
    return detectDomCodeBlockSelection();
  }
  async inspectSelection(domSel) {
    const noteId = await this.resolveActiveNoteId();
    if (!noteId)
      return {};
    const noteSpans = this.storeMap[noteId] ?? [];
    const blockHash = hashCodeBlockText(domSel.blockText);
    const matching = noteSpans.filter((span) => span.blockHash === blockHash || span.blockIndex === domSel.blockIndex);
    const overlapping = [];
    for (const span of matching) {
      const resolved = resolveCodeBlockSpanOffsets(domSel.blockText, span);
      if (!resolved)
        continue;
      if (resolved.end > domSel.start && resolved.start < domSel.end) {
        overlapping.push(span.payload);
      }
    }
    if (overlapping.length === 0)
      return {};
    const shared = {};
    for (const [k, v] of Object.entries(overlapping[0])) {
      if (overlapping.every((p) => p[k] === v)) {
        shared[k] = v;
      }
    }
    return shared;
  }
  getNoteSpans(noteId) {
    return (this.storeMap[noteId] ?? []).map((span) => ({
      ...span,
      payload: { ...span.payload }
    }));
  }
  async restoreNoteSpans(noteId, spans) {
    this.activeNoteId = noteId;
    if (spans.length === 0) {
      delete this.storeMap[noteId];
    } else {
      this.storeMap[noteId] = spans.map((span) => ({
        ...span,
        payload: { ...span.payload }
      }));
    }
    await this.saveToStorage();
    this.renderActiveNoteHighlights();
  }
  async applyPatchToSelection(domSel, patch) {
    const noteId = await this.resolveActiveNoteId();
    if (!noteId)
      return { changed: false, noteId: null, beforeSpans: [], afterSpans: [] };
    this.activeNoteId = noteId;
    const existingAll = this.getNoteSpans(noteId);
    const blockHash = hashCodeBlockText(domSel.blockText);
    const belongsToBlock = (span) => span.blockHash === blockHash || span.blockIndex === domSel.blockIndex && resolveCodeBlockSpanOffsets(domSel.blockText, span) !== null;
    const otherBlockSpans = existingAll.filter((span) => !belongsToBlock(span));
    const thisBlockSpans = existingAll.filter(belongsToBlock);
    const { nextSpans, changed } = applyPatchToCodeBlockSpans(thisBlockSpans, domSel.start, domSel.end, domSel.blockIndex, domSel.blockText, patch);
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
      afterSpans: this.getNoteSpans(noteId)
    };
  }
  async stripNoteFormats(noteId) {
    const targetId = noteId ?? await this.resolveActiveNoteId();
    if (!targetId)
      return { count: 0, noteId: null, beforeSpans: [] };
    const existing = this.getNoteSpans(targetId);
    if (existing.length === 0)
      return { count: 0, noteId: targetId, beforeSpans: [] };
    const count = existing.length;
    delete this.storeMap[targetId];
    await this.saveToStorage();
    this.renderActiveNoteHighlights();
    return { count, noteId: targetId, beforeSpans: existing };
  }
  async syncActiveNoteFromEditor() {
    if (this.disposed)
      return;
    const noteId = await this.resolveActiveNoteId();
    if (noteId !== this.activeNoteId) {
      this.activeNoteId = noteId;
      this.onActiveNoteChange?.(noteId);
    }
    this.renderActiveNoteHighlights();
  }
  renderActiveNoteHighlights() {
    if (this.disposed || typeof document === "undefined")
      return;
    const registry = getCssHighlights();
    if (registry) {
      for (const name of this.activeHighlightNames) {
        registry.delete(name);
      }
    }
    this.activeHighlightNames.clear();
    if (!this.activeNoteId) {
      if (this.styleEl)
        this.styleEl.textContent = "";
      return;
    }
    const spans = this.storeMap[this.activeNoteId];
    if (!spans || spans.length === 0) {
      if (this.styleEl)
        this.styleEl.textContent = "";
      return;
    }
    const codeBlocks = findEditorCodeBlocks(document);
    if (codeBlocks.length === 0) {
      if (this.styleEl)
        this.styleEl.textContent = "";
      return;
    }
    const blockInfos = codeBlocks.map((el, index) => {
      const text = el.textContent ?? "";
      return { el, index, text, hash: hashCodeBlockText(text) };
    });
    const groupedRanges = new Map;
    for (const span of spans) {
      const targetBlock = blockInfos.find((b) => b.index === span.blockIndex && b.hash === span.blockHash) ?? blockInfos.find((b) => b.hash === span.blockHash) ?? blockInfos.find((b) => b.index === span.blockIndex && resolveCodeBlockSpanOffsets(b.text, span) !== null) ?? blockInfos.find((b) => resolveCodeBlockSpanOffsets(b.text, span) !== null);
      if (!targetBlock)
        continue;
      const offsets = resolveCodeBlockSpanOffsets(targetBlock.text, span);
      if (!offsets)
        continue;
      const range = createRangeForOffsets(targetBlock.el, offsets.start, offsets.end);
      if (!range)
        continue;
      const name = payloadToHighlightName(span.payload);
      if (!name)
        continue;
      let bucket = groupedRanges.get(name);
      if (!bucket) {
        bucket = { payload: span.payload, ranges: [] };
        groupedRanges.set(name, bucket);
      }
      bucket.ranges.push(range);
    }
    const HighlightCtor = globalThis.Highlight;
    const activePayloads = [];
    for (const [name, bucket] of groupedRanges.entries()) {
      if (bucket.ranges.length === 0)
        continue;
      activePayloads.push(bucket.payload);
      if (registry && typeof HighlightCtor === "function") {
        registry.set(name, new HighlightCtor(...bucket.ranges));
        this.activeHighlightNames.add(name);
      }
    }
    if (this.styleEl) {
      this.styleEl.textContent = buildCodeBlockHighlightCss(activePayloads, this.registry, this.highlightStyle);
    }
  }
  dispose() {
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
  startObserver() {
    if (typeof MutationObserver === "undefined" || !document.body)
      return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed)
        return;
      this.scheduleRefresh();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
  scheduleRefresh() {
    if (this.rafId !== null)
      return;
    const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => window.setTimeout(() => cb(Date.now()), 32);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed) {
        this.syncActiveNoteFromEditor();
      }
    });
  }
  async resolveActiveNoteId() {
    try {
      const doc = await this.context.editor.getDocument();
      if (doc?.noteId)
        return doc.noteId;
    } catch {}
    try {
      const sel = await this.context.editor.getSelection();
      if (sel?.noteId)
        return sel.noteId;
    } catch {}
    return this.activeNoteId;
  }
  async loadFromStorage() {
    try {
      const saved = await this.context.storage.get(STORAGE_KEY_CODE_BLOCKS);
      if (saved && typeof saved === "object") {
        this.storeMap = { ...saved };
      }
    } catch {
      this.storeMap = {};
    }
  }
  async saveToStorage() {
    try {
      await this.context.storage.set(STORAGE_KEY_CODE_BLOCKS, this.storeMap);
    } catch {}
  }
}

// src/core/format-history.ts
var MAX_HISTORY_PER_NOTE = 50;
function cloneSpans(spans) {
  return spans.map((span) => ({
    ...span,
    payload: { ...span.payload }
  }));
}
function cloneEntry(entry) {
  return {
    noteId: entry.noteId,
    timestamp: entry.timestamp,
    ...entry.markdown ? { markdown: { ...entry.markdown } } : {},
    ...entry.codeBlock ? {
      codeBlock: {
        beforeSpans: cloneSpans(entry.codeBlock.beforeSpans),
        afterSpans: cloneSpans(entry.codeBlock.afterSpans)
      }
    } : {}
  };
}

class FormatHistoryManager {
  stacks = new Map;
  activeNoteId = null;
  internalMutationDepth = 0;
  setActiveNoteId(noteId) {
    this.activeNoteId = noteId;
  }
  getActiveNoteId() {
    return this.activeNoteId;
  }
  isInternalMutation() {
    return this.internalMutationDepth > 0;
  }
  async runInternalMutation(fn) {
    this.internalMutationDepth += 1;
    try {
      return await fn();
    } finally {
      this.internalMutationDepth = Math.max(0, this.internalMutationDepth - 1);
    }
  }
  push(entry) {
    if (!entry.markdown && !entry.codeBlock)
      return;
    this.activeNoteId = entry.noteId;
    const stack = this.getOrCreateStack(entry.noteId);
    stack.undo.push(cloneEntry(entry));
    if (stack.undo.length > MAX_HISTORY_PER_NOTE) {
      stack.undo.shift();
    }
    stack.redo = [];
    stack.supersededByManualEdit = false;
  }
  markManualEdit(noteId) {
    if (this.internalMutationDepth > 0)
      return;
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId)
      return;
    const stack = this.stacks.get(targetId);
    if (!stack)
      return;
    stack.supersededByManualEdit = true;
    stack.redo = [];
  }
  canUndoShortcut(noteId) {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId)
      return false;
    const stack = this.stacks.get(targetId);
    return Boolean(stack && !stack.supersededByManualEdit && stack.undo.length > 0);
  }
  canRedoShortcut(noteId) {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId)
      return false;
    const stack = this.stacks.get(targetId);
    return Boolean(stack && !stack.supersededByManualEdit && stack.redo.length > 0);
  }
  peekUndo(noteId) {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId)
      return null;
    const stack = this.stacks.get(targetId);
    if (!stack || stack.undo.length === 0)
      return null;
    return stack.undo[stack.undo.length - 1];
  }
  peekRedo(noteId) {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId)
      return null;
    const stack = this.stacks.get(targetId);
    if (!stack || stack.redo.length === 0)
      return null;
    return stack.redo[stack.redo.length - 1];
  }
  commitUndoPop(noteId) {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.undo.length === 0)
      return null;
    const entry = stack.undo.pop();
    stack.redo.push(entry);
    stack.supersededByManualEdit = false;
    return entry;
  }
  commitRedoPop(noteId) {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.redo.length === 0)
      return null;
    const entry = stack.redo.pop();
    stack.undo.push(entry);
    stack.supersededByManualEdit = false;
    return entry;
  }
  discardTopUndo(noteId) {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.undo.length === 0)
      return;
    stack.undo.pop();
  }
  discardTopRedo(noteId) {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.redo.length === 0)
      return;
    stack.redo.pop();
  }
  clearNote(noteId) {
    this.stacks.delete(noteId);
    if (this.activeNoteId === noteId) {
      this.activeNoteId = null;
    }
  }
  clearAll() {
    this.stacks.clear();
    this.activeNoteId = null;
  }
  getOrCreateStack(noteId) {
    let stack = this.stacks.get(noteId);
    if (!stack) {
      stack = { undo: [], redo: [], supersededByManualEdit: false };
      this.stacks.set(noteId, stack);
    }
    return stack;
  }
}

// src/core/state-store.ts
var STORAGE_KEY_STATE = "rich-format-state-v1";
var MAX_RECENT_PER_FEATURE = 8;
var DEFAULT_CONFIG = {
  uiMode: "toolbar-and-floating",
  defaultTextColor: "red",
  defaultHighlightColor: "yellow",
  highlightStyle: "soft",
  customColors: [],
  enableShortcuts: true
};

class PluginStateStore {
  context;
  config = { ...DEFAULT_CONFIG };
  userState = {
    lastValues: {},
    recentByFeature: {}
  };
  appearance = "light";
  listeners = new Set;
  constructor(context) {
    this.context = context;
  }
  getConfig() {
    return this.config;
  }
  getAppearance() {
    return this.appearance;
  }
  setAppearance(appearance) {
    if (this.appearance === appearance)
      return;
    this.appearance = appearance;
    this.emit();
  }
  getLastValue(featureId, fallback) {
    return this.userState.lastValues[featureId] || fallback;
  }
  getRecentValues(featureId) {
    return this.userState.recentByFeature[featureId] ?? [];
  }
  async recordUsage(featureId, value) {
    this.userState.lastValues[featureId] = value;
    const prev = this.userState.recentByFeature[featureId] ?? [];
    const next = [value, ...prev.filter((v) => v !== value)].slice(0, MAX_RECENT_PER_FEATURE);
    this.userState.recentByFeature[featureId] = next;
    this.emit();
    try {
      await this.context.storage.set(STORAGE_KEY_STATE, this.userState);
    } catch {}
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  async load() {
    await Promise.all([this.reloadConfig(), this.loadPersistedState(), this.detectTheme()]);
    this.emit();
  }
  async reloadConfig() {
    const [uiMode, defaultTextColor, defaultHighlightColor, highlightStyle, customColors, enableShortcuts] = await Promise.all([
      this.safeSetting("ui_mode"),
      this.safeSetting("default_text_color"),
      this.safeSetting("default_highlight_color"),
      this.safeSetting("highlight_style"),
      this.safeSetting("custom_colors"),
      this.safeSetting("enable_shortcuts")
    ]);
    const resolvedUiMode = uiMode === "toolbar-and-floating" || uiMode === "toolbar-only" || uiMode === "floating-only" || uiMode === "commands-only" ? uiMode : DEFAULT_CONFIG.uiMode;
    const resolvedHighlightStyle = highlightStyle === "soft" || highlightStyle === "vivid" || highlightStyle === "underline-bar" ? highlightStyle : DEFAULT_CONFIG.highlightStyle;
    this.config = {
      uiMode: resolvedUiMode,
      defaultTextColor: typeof defaultTextColor === "string" && defaultTextColor.trim() ? defaultTextColor.trim() : DEFAULT_CONFIG.defaultTextColor,
      defaultHighlightColor: typeof defaultHighlightColor === "string" && defaultHighlightColor.trim() ? defaultHighlightColor.trim() : DEFAULT_CONFIG.defaultHighlightColor,
      highlightStyle: resolvedHighlightStyle,
      customColors: parseCustomColorsSetting(typeof customColors === "string" ? customColors : ""),
      enableShortcuts: typeof enableShortcuts === "boolean" ? enableShortcuts : DEFAULT_CONFIG.enableShortcuts
    };
    this.emit();
  }
  async loadPersistedState() {
    try {
      const saved = await this.context.storage.get(STORAGE_KEY_STATE);
      if (saved && typeof saved === "object") {
        this.userState = {
          lastValues: saved.lastValues && typeof saved.lastValues === "object" ? { ...saved.lastValues } : {},
          recentByFeature: saved.recentByFeature && typeof saved.recentByFeature === "object" ? { ...saved.recentByFeature } : {}
        };
      }
    } catch {}
  }
  async detectTheme() {
    try {
      const state = await this.context.ui.theme?.get();
      if (state && (state.appearance === "dark" || state.appearance === "light")) {
        this.appearance = state.appearance;
        return;
      }
    } catch {}
    if (typeof document !== "undefined") {
      this.appearance = document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
  }
  async safeSetting(key) {
    try {
      return await this.context.settings.get(key);
    } catch {
      return null;
    }
  }
  emit() {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {}
    }
  }
}

// src/core/markdown-transformer.ts
var BLOCK_PREFIX_REGEX = /^(\s*(?:(?:>\s*)+)?(?:#{1,6}\s+|(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?))(.*)$/;
var HORIZONTAL_RULE_REGEX = /^\s*(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})\s*$/;
var FENCE_OPEN_REGEX = /^\s*(`{3,}|~{3,})/;
function unwrapOuterBlockquotePrefix(markdown) {
  const lines = markdown.split(`
`);
  const nonEmpty = lines.filter((line) => line.trim().length > 0);
  if (nonEmpty.length === 0)
    return markdown;
  if (!nonEmpty.every((line) => /^\s*>/.test(line)))
    return markdown;
  return lines.map((line) => line.replace(/^\s*>[ \t]?/, "")).join(`
`);
}
function transformMarkdownSelection(markdown, patch, options) {
  if (!markdown)
    return markdown;
  const prepared = options?.insideBlockquote && markdown.includes(`
`) ? unwrapOuterBlockquotePrefix(markdown) : markdown;
  if (!prepared.includes(`
`)) {
    return transformBlockLine(prepared, patch);
  }
  const lines = prepared.split(`
`);
  const output = [];
  let activeFenceChar = null;
  let activeFenceLen = 0;
  for (const line of lines) {
    const fenceMatch = line.match(FENCE_OPEN_REGEX);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!activeFenceChar) {
        activeFenceChar = marker[0];
        activeFenceLen = marker.length;
      } else if (marker[0] === activeFenceChar && marker.length >= activeFenceLen && /^\s*[`~]+\s*$/.test(line)) {
        activeFenceChar = null;
        activeFenceLen = 0;
      }
      output.push(line);
      continue;
    }
    if (activeFenceChar || !line.trim() || HORIZONTAL_RULE_REGEX.test(line)) {
      output.push(line);
      continue;
    }
    output.push(transformBlockLine(line, patch));
  }
  return output.join(`
`);
}
function splitTrailingHardBreak(text) {
  const trailingSlashes = text.match(/\\+$/);
  if (trailingSlashes && trailingSlashes[0].length % 2 === 1) {
    return { body: text.slice(0, -1), suffix: "\\" };
  }
  const trailingSpaces = text.match(/ {2,}$/);
  if (trailingSpaces) {
    return { body: text.slice(0, -trailingSpaces[0].length), suffix: trailingSpaces[0] };
  }
  return { body: text, suffix: "" };
}
function transformBlockLine(line, patch) {
  if (!line.trim() || HORIZONTAL_RULE_REGEX.test(line)) {
    return line;
  }
  const { body, suffix } = splitTrailingHardBreak(line);
  if (!body.trim()) {
    return line;
  }
  const prefixMatch = body.match(BLOCK_PREFIX_REGEX);
  if (prefixMatch) {
    const [, prefix, content] = prefixMatch;
    if (!content.trim())
      return line;
    return prefix + transformInlineMarkdown(content, patch) + suffix;
  }
  const quoteMatch = body.match(/^(\s*(?:>\s*)+)(.*)$/);
  if (quoteMatch) {
    const [, prefix, content] = quoteMatch;
    if (!content.trim())
      return line;
    return prefix + transformInlineMarkdown(content, patch) + suffix;
  }
  return transformInlineMarkdown(body, patch) + suffix;
}
function transformInlineMarkdown(inline, patch) {
  const segments = tokenizeInline(inline);
  const rewritten = [];
  for (const seg of segments) {
    if (seg.kind === "protected") {
      rewritten.push({ href: null, content: seg.raw, protected: true });
      continue;
    }
    if (seg.kind === "format") {
      const nextPayload = patch === null ? {} : mergeFormatPayload(seg.payload, patch);
      const nextHref = encodeFormatHref(nextPayload);
      rewritten.push({ href: nextHref, content: seg.label });
      continue;
    }
    if (patch === null) {
      rewritten.push({ href: null, content: seg.text });
      continue;
    }
    const nextPayload = mergeFormatPayload({}, patch);
    const nextHref = encodeFormatHref(nextPayload);
    if (!nextHref || !seg.text.trim() && segments.length > 1) {
      rewritten.push({ href: null, content: seg.text });
    } else {
      rewritten.push({ href: nextHref, content: escapeUnbalancedBrackets(seg.text) });
    }
  }
  const coalesced = [];
  for (const item of rewritten) {
    const prev = coalesced[coalesced.length - 1];
    if (prev && !prev.protected && !item.protected && prev.href !== null && prev.href === item.href) {
      prev.content += item.content;
    } else {
      coalesced.push({ ...item });
    }
  }
  return coalesced.map((item) => {
    if (item.protected || !item.href)
      return item.content;
    return `[${item.content}](${item.href})`;
  }).join("");
}
function inspectSelectionFormats(markdown) {
  if (!markdown) {
    return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
  }
  const payloads = [];
  for (const line of markdown.split(`
`)) {
    for (const seg of tokenizeInline(line)) {
      if (seg.kind === "format") {
        payloads.push(seg.payload);
      }
    }
  }
  if (payloads.length === 0) {
    return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
  }
  const activeValues = {};
  const first = payloads[0];
  for (const [key, val] of Object.entries(first)) {
    if (payloads.every((p) => p[key] === val)) {
      activeValues[key] = val;
    }
  }
  return {
    hasFormattedSpans: true,
    activeValues,
    payloads
  };
}
function stripAllFormatsInMarkdown(markdown) {
  if (!markdown || !markdown.includes("#eefmt")) {
    return { markdown, strippedCount: 0 };
  }
  let strippedCount = 0;
  const lines = markdown.split(`
`);
  const out = [];
  let activeFenceChar = null;
  let activeFenceLen = 0;
  for (const line of lines) {
    const fenceMatch = line.match(FENCE_OPEN_REGEX);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!activeFenceChar) {
        activeFenceChar = marker[0];
        activeFenceLen = marker.length;
      } else if (marker[0] === activeFenceChar && marker.length >= activeFenceLen && /^\s*[`~]+\s*$/.test(line)) {
        activeFenceChar = null;
        activeFenceLen = 0;
      }
      out.push(line);
      continue;
    }
    if (activeFenceChar || !line.includes("#eefmt")) {
      out.push(line);
      continue;
    }
    const segments = tokenizeInline(line);
    const rebuilt = segments.map((seg) => {
      if (seg.kind === "format") {
        strippedCount += 1;
        return seg.label;
      }
      return seg.kind === "protected" ? seg.raw : seg.text;
    }).join("");
    out.push(rebuilt);
  }
  return {
    markdown: out.join(`
`),
    strippedCount
  };
}
function tokenizeInline(input) {
  const segments = [];
  let textStart = 0;
  let i = 0;
  const len = input.length;
  const pushText = (end) => {
    if (end > textStart) {
      const chunk = input.slice(textStart, end);
      const prev = segments[segments.length - 1];
      if (prev && prev.kind === "text") {
        prev.text += chunk;
      } else {
        segments.push({ kind: "text", text: chunk });
      }
    }
  };
  while (i < len) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < len) {
      i += 2;
      continue;
    }
    if (ch === "`") {
      let tickCount = 0;
      while (i + tickCount < len && input[i + tickCount] === "`") {
        tickCount += 1;
      }
      const closeMarker = "`".repeat(tickCount);
      const closeIdx = input.indexOf(closeMarker, i + tickCount);
      if (closeIdx !== -1) {
        i = closeIdx + tickCount;
        continue;
      }
      i += tickCount;
      continue;
    }
    if (ch === "!" && i + 1 < len && input[i + 1] === "[") {
      const parsed = parseMarkdownLinkAt(input, i + 1);
      if (parsed) {
        pushText(i);
        segments.push({ kind: "protected", raw: input.slice(i, parsed.end) });
        i = parsed.end;
        textStart = i;
        continue;
      }
    }
    if (ch === "[") {
      const parsed = parseMarkdownLinkAt(input, i);
      if (parsed) {
        pushText(i);
        if (isFormatHref(parsed.href)) {
          const payload = parseFormatHref(parsed.href) ?? {};
          segments.push({ kind: "format", label: parsed.label, payload });
        } else {
          segments.push({ kind: "protected", raw: input.slice(i, parsed.end) });
        }
        i = parsed.end;
        textStart = i;
        continue;
      }
    }
    i += 1;
  }
  pushText(len);
  return segments;
}
function parseMarkdownLinkAt(input, openBracketIdx) {
  const len = input.length;
  if (input[openBracketIdx] !== "[")
    return null;
  let i = openBracketIdx + 1;
  let depth = 1;
  while (i < len && depth > 0) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < len) {
      i += 2;
      continue;
    }
    if (ch === "`") {
      let ticks = 0;
      while (i + ticks < len && input[i + ticks] === "`")
        ticks += 1;
      const close = input.indexOf("`".repeat(ticks), i + ticks);
      if (close !== -1) {
        i = close + ticks;
        continue;
      }
      i += ticks;
      continue;
    }
    if (ch === "[")
      depth += 1;
    else if (ch === "]")
      depth -= 1;
    i += 1;
  }
  if (depth !== 0)
    return null;
  const closeBracketIdx = i - 1;
  if (input[i] !== "(")
    return null;
  let j = i + 1;
  let parenDepth = 1;
  while (j < len && parenDepth > 0) {
    const ch = input[j];
    if (ch === "\\" && j + 1 < len) {
      j += 2;
      continue;
    }
    if (ch === "(")
      parenDepth += 1;
    else if (ch === ")")
      parenDepth -= 1;
    j += 1;
  }
  if (parenDepth !== 0)
    return null;
  const closeParenIdx = j - 1;
  const label = input.slice(openBracketIdx + 1, closeBracketIdx);
  const rawDest = input.slice(i + 1, closeParenIdx).trim();
  const href = rawDest.split(/\s+/)[0] ?? "";
  if (!href)
    return null;
  return { label, href, end: j };
}
function escapeUnbalancedBrackets(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < text.length) {
      out += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === "`") {
      let ticks = 0;
      while (i + ticks < text.length && text[i + ticks] === "`")
        ticks += 1;
      const close = text.indexOf("`".repeat(ticks), i + ticks);
      if (close !== -1) {
        out += text.slice(i, close + ticks);
        i = close + ticks;
        continue;
      }
    }
    if (ch === "[" || ch === "]") {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
    i += 1;
  }
  return out;
}

// src/core/storage-adapter.ts
class MarkdownFragmentBackend {
  context;
  id = "markdown-fragment-v1";
  constructor(context) {
    this.context = context;
  }
  async getSelection() {
    try {
      return await this.context.editor.getSelection();
    } catch {
      return null;
    }
  }
  async getDocumentMarkdown() {
    try {
      const doc = await this.context.editor.getDocument();
      if (!doc)
        return null;
      return { noteId: doc.noteId, contentMarkdown: doc.contentMarkdown };
    } catch {
      return null;
    }
  }
  async inspectSelection() {
    const selection = await this.getSelection();
    if (!selection || selection.empty) {
      return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
    }
    const source = selection.contentMarkdown || selection.text;
    return inspectSelectionFormats(source);
  }
  async applyPatch(patch) {
    const selection = await this.getSelection();
    if (!selection) {
      return { status: "no-editor" };
    }
    if (selection.empty) {
      return { status: "empty-selection" };
    }
    const beforeDoc = await this.getDocumentMarkdown();
    const source = selection.contentMarkdown || selection.text;
    const insideBlockquote = isDomSelectionInsideSingleBlockquote();
    const nextMarkdown = transformMarkdownSelection(source, patch, { insideBlockquote });
    if (nextMarkdown === source) {
      return { status: "applied", changed: false, selection, noteId: selection.noteId };
    }
    await this.context.editor.replaceSelection(nextMarkdown);
    const afterDoc = await this.getDocumentMarkdown();
    return {
      status: "applied",
      changed: true,
      selection,
      noteId: afterDoc?.noteId ?? beforeDoc?.noteId ?? selection.noteId,
      beforeMarkdown: beforeDoc?.contentMarkdown,
      afterMarkdown: afterDoc?.contentMarkdown
    };
  }
  async stripDocumentFormats() {
    const doc = await this.getDocumentMarkdown();
    if (!doc) {
      return { status: "no-editor" };
    }
    const { markdown, strippedCount } = stripAllFormatsInMarkdown(doc.contentMarkdown);
    if (strippedCount === 0 || markdown === doc.contentMarkdown) {
      return { status: "unchanged", noteId: doc.noteId };
    }
    await this.context.editor.editMarkdown([
      {
        from: 0,
        to: doc.contentMarkdown.length,
        text: markdown
      }
    ]);
    return {
      status: "stripped",
      count: strippedCount,
      noteId: doc.noteId,
      beforeMarkdown: doc.contentMarkdown,
      afterMarkdown: markdown
    };
  }
  async restoreDocumentMarkdown(noteId, expectedCurrentMarkdown, targetMarkdown) {
    const doc = await this.getDocumentMarkdown();
    if (!doc || doc.noteId !== noteId)
      return false;
    if (doc.contentMarkdown !== expectedCurrentMarkdown)
      return false;
    if (doc.contentMarkdown === targetMarkdown)
      return true;
    await this.context.editor.editMarkdown([
      {
        from: 0,
        to: doc.contentMarkdown.length,
        text: targetMarkdown
      }
    ]);
    return true;
  }
}
function resolveEditorFormatBackend(context) {
  return new MarkdownFragmentBackend(context);
}

// src/styles/plugin-styles.ts
var PLUGIN_BASE_CSS = `
/* ============================================================================
 * 1. Format Span Reset inside EdgeEver Editor & Markdown Preview
 * ============================================================================ */
.ProseMirror a[href^="#eefmt"],
.ProseMirror a[href^="#eefmt"]:hover,
.ProseMirror a[href^="#eefmt"]:focus,
.edgeever-editor .ProseMirror a[href^="#eefmt"],
.edgeever-editor .ProseMirror a[href^="#eefmt"]:hover,
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"],
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:hover,
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"],
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:hover,
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"],
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:hover,
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"],
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:hover,
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"],
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"]:hover,
.markdown-content a[href^="#eefmt"],
.markdown-content a[href^="#eefmt"]:hover,
a[href^="#eefmt"],
a[href^="#eefmt"]:hover {
  text-decoration: none !important;
  border-bottom: none !important;
  cursor: text !important;
  font-weight: inherit;
  transition: none !important;
}

/* Only inherit link color when no explicit font color (fg=) is set */
.ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.ProseMirror a[href^="#eefmt"]:not([href*="fg="]):hover,
.edgeever-editor .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.markdown-content a[href^="#eefmt"]:not([href*="fg="]),
a[href^="#eefmt"]:not([href*="fg="]) {
  color: inherit !important;
}

/* ============================================================================
 * 2. Editor Toolbar Group (matches EdgeEver's 32x32 compact button styling)
 * ============================================================================ */
.ee-rf-toolbar-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  vertical-align: middle;
}

.ee-rf-toolbar-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background-color: var(--workspace-divider, rgba(148, 163, 184, 0.35));
  flex-shrink: 0;
}

.ee-rf-split-btn {
  display: inline-flex;
  align-items: center;
  height: 32px;
  border-radius: 6px;
  overflow: hidden;
  transition: background-color 120ms ease;
}

.ee-rf-split-btn:hover {
  background-color: rgba(148, 163, 184, 0.14);
}

:root.dark .ee-rf-split-btn:hover {
  background-color: rgba(148, 163, 184, 0.16);
}

.ee-rf-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  min-width: 28px;
  padding: 0 5px;
  border: none;
  background: transparent;
  color: var(--ee-rf-icon-color, #64748b);
  cursor: pointer;
  border-radius: 6px;
  transition: background-color 120ms ease, color 120ms ease;
  line-height: 1;
}

.ee-rf-btn:hover {
  background-color: rgba(148, 163, 184, 0.16);
  color: var(--ee-rf-icon-hover, #0f172a);
}

.ee-rf-btn:focus-visible {
  outline: 2px solid rgba(59, 130, 246, 0.5);
  outline-offset: -2px;
}

.ee-rf-split-btn .ee-rf-btn-main {
  min-width: 26px;
  padding: 0 4px 0 6px;
  border-radius: 6px 0 0 6px;
}

.ee-rf-split-btn .ee-rf-btn-caret {
  min-width: 16px;
  padding: 0 3px 0 1px;
  border-radius: 0 6px 6px 0;
}

.ee-rf-btn-square {
  width: 32px;
  padding: 0;
}

:root.dark .ee-rf-btn {
  color: #94a3b8;
}

:root.dark .ee-rf-btn:hover {
  background-color: rgba(148, 163, 184, 0.18);
  color: #f8fafc;
}

/* ============================================================================
 * 3. Selection Floating Mini-Bar
 * ============================================================================ */
.ee-rf-floating-bar {
  position: fixed;
  z-index: 950;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px 5px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 24px -6px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(10px);
  user-select: none;
  animation: ee-rf-fade-in 120ms ease-out;
}

:root.dark .ee-rf-floating-bar {
  background: rgba(30, 32, 36, 0.96);
  border-color: rgba(148, 163, 184, 0.22);
  box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.52);
}

.ee-rf-floating-bar .ee-rf-btn,
.ee-rf-floating-bar .ee-rf-split-btn {
  height: 28px;
}

.ee-rf-floating-bar .ee-rf-btn-square {
  width: 28px;
}

/* ============================================================================
 * 4. Color Picker Popover
 * ============================================================================ */
.ee-rf-popover {
  position: fixed;
  z-index: 1050;
  width: 256px;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 14px 36px -8px rgba(15, 23, 42, 0.24), 0 4px 10px rgba(15, 23, 42, 0.08);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  user-select: none;
  animation: ee-rf-fade-in 110ms ease-out;
}

:root.dark .ee-rf-popover {
  background: #1f2125;
  color: #f1f5f9;
  border-color: rgba(148, 163, 184, 0.24);
  box-shadow: 0 16px 40px -8px rgba(0, 0, 0, 0.6);
}

.ee-rf-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 600;
  font-size: 12px;
}

.ee-rf-section-label {
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  margin: 8px 0 5px;
}

:root.dark .ee-rf-section-label {
  color: #94a3b8;
}

.ee-rf-swatch-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.ee-rf-swatch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  border-radius: 7px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  cursor: pointer;
  padding: 0;
  background: transparent;
  transition: transform 100ms ease, box-shadow 100ms ease;
}

.ee-rf-swatch:hover {
  transform: scale(1.07);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.18);
}

.ee-rf-swatch[data-active="true"] {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}

:root.dark .ee-rf-swatch {
  border-color: rgba(255, 255, 255, 0.16);
}

:root.dark .ee-rf-swatch[data-active="true"] {
  outline-color: #60a5fa;
}

.ee-rf-swatch-text-preview {
  font-weight: 700;
  font-size: 13px;
  line-height: 1;
}

.ee-rf-custom-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.22);
}

.ee-rf-color-input {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid rgba(148, 163, 184, 0.4);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
}

.ee-rf-hex-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.36);
  background: transparent;
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.ee-rf-hex-input:focus {
  outline: none;
  border-color: #2563eb;
}

.ee-rf-apply-btn {
  height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  border: none;
  background: #0f172a;
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}

.ee-rf-apply-btn:hover {
  opacity: 0.9;
}

:root.dark .ee-rf-apply-btn {
  background: #e2e8f0;
  color: #0f172a;
}

.ee-rf-clear-btn {
  margin-top: 8px;
  width: 100%;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: transparent;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 120ms ease;
}

.ee-rf-clear-btn:hover {
  background: rgba(148, 163, 184, 0.14);
}

/* ============================================================================
 * 5. Official Workflow Panel UI
 * ============================================================================ */
.ee-rf-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 2px 12px;
  font-size: 13px;
}

.ee-rf-panel-card {
  border: 1px solid var(--workspace-divider, rgba(148, 163, 184, 0.28));
  border-radius: 10px;
  padding: 12px 14px;
  background: rgba(148, 163, 184, 0.04);
}

.ee-rf-panel-card-title {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 10px;
}

:root.dark .ee-rf-panel-card-title {
  color: #94a3b8;
}

.ee-rf-preview-box {
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px dashed rgba(148, 163, 184, 0.38);
  font-size: 15px;
  line-height: 1.7;
}

.ee-rf-panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.ee-rf-panel-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: transparent;
  color: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.ee-rf-panel-btn:hover {
  background: rgba(148, 163, 184, 0.14);
}

.ee-rf-panel-btn-primary {
  background: #16a34a;
  border-color: #16a34a;
  color: #ffffff;
}

.ee-rf-panel-btn-primary:hover {
  background: #15803d;
}

.ee-rf-feature-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ee-rf-feature-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  font-size: 12px;
}

.ee-rf-hint {
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

:root.dark .ee-rf-hint {
  color: #94a3b8;
}

@keyframes ee-rf-fade-in {
  from {
    opacity: 0;
    transform: translateY(-2px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
`;

// src/core/style-engine.ts
var BASE_STYLE_ATTR = "data-ee-rf-base-style";
var DYNAMIC_STYLE_ATTR = "data-ee-rf-dynamic-style";
var LINK_SELECTOR = `a[href^="${FORMAT_HREF_PREFIX}"]`;
function escapeCssAttrValue(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
}
function buildDynamicFormatCss(hrefs, registry, highlightStyle) {
  const rules = [];
  const seen = new Set;
  for (const rawHref of hrefs) {
    if (!isFormatHref(rawHref) || seen.has(rawHref))
      continue;
    seen.add(rawHref);
    const payload = parseFormatHref(rawHref);
    if (!payload)
      continue;
    const lightDecls = [];
    const darkDecls = [];
    for (const [paramKey, rawValue] of Object.entries(payload)) {
      const feature = registry.getByParamKey(paramKey);
      if (!feature)
        continue;
      const normalized = feature.normalizeValue(rawValue);
      if (!normalized)
        continue;
      lightDecls.push(...feature.toCssDeclarations(normalized, {
        appearance: "light",
        highlightStyle
      }));
      darkDecls.push(...feature.toCssDeclarations(normalized, {
        appearance: "dark",
        highlightStyle
      }));
    }
    if (lightDecls.length === 0 && darkDecls.length === 0)
      continue;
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
      `a[href="${escaped}"]:hover`
    ].join(`,
`);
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
      `:root.dark a[href="${escaped}"]:hover`
    ].join(`,
`);
    if (lightDecls.length > 0) {
      rules.push(`${baseSelector} {
  ${lightDecls.join(`;
  `)};
}`);
    }
    if (darkDecls.length > 0) {
      rules.push(`${darkSelector} {
  ${darkDecls.join(`;
  `)};
}`);
    }
    if (hasFg) {
      rules.push(`a[href="${escaped}"] :is(strong, b, em, i, s, del, code, span) {
  color: inherit !important;
}`);
    }
    if (hasBg) {
      rules.push(`a[href="${escaped}"] code {
  background-color: transparent !important;
}`);
    }
  }
  return rules.join(`

`);
}
function collectPresetSeedHrefs(registry) {
  const seeds = [];
  for (const feature of registry.list()) {
    if (!feature.presets)
      continue;
    for (const preset of feature.presets) {
      seeds.push(`${FORMAT_HREF_PREFIX}?${feature.paramKey}=${preset.id}`);
    }
  }
  return seeds;
}

class DynamicStyleEngine {
  registry;
  baseStyleEl = null;
  dynamicStyleEl = null;
  observer = null;
  knownHrefs = new Set;
  highlightStyle = "soft";
  rafId = null;
  disposed = false;
  constructor(registry) {
    this.registry = registry;
  }
  mount(highlightStyle) {
    if (typeof document === "undefined")
      return;
    this.disposed = false;
    this.highlightStyle = highlightStyle;
    const hostStyleExists = Boolean(document.head.querySelector('style[data-edgeever-plugin-style="io.edgeever.rich-format"]'));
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
  setHighlightStyle(highlightStyle) {
    if (this.highlightStyle === highlightStyle)
      return;
    this.highlightStyle = highlightStyle;
    this.renderSheet();
  }
  ensureHref(href) {
    if (!href || !isFormatHref(href))
      return;
    if (this.knownHrefs.has(href))
      return;
    this.knownHrefs.add(href);
    this.renderSheet();
  }
  dispose() {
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
  startObserver() {
    if (typeof MutationObserver === "undefined" || !document.body)
      return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed)
        return;
      this.scheduleScan();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href"]
    });
  }
  scheduleScan() {
    if (this.rafId !== null)
      return;
    const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => window.setTimeout(() => cb(Date.now()), 16);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed) {
        this.scanAndRender(false);
      }
    });
  }
  scanAndRender(forceRender) {
    if (typeof document === "undefined")
      return;
    let added = false;
    const anchors = document.querySelectorAll(LINK_SELECTOR);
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
  renderSheet() {
    if (!this.dynamicStyleEl)
      return;
    this.dynamicStyleEl.textContent = buildDynamicFormatCss(this.knownHrefs, this.registry, this.highlightStyle);
  }
}

// src/core/feature-registry.ts
class FormatFeatureRegistry {
  byId = new Map;
  byParamKey = new Map;
  register(feature) {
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
  unregister(featureId) {
    const existing = this.byId.get(featureId);
    if (!existing)
      return false;
    this.byId.delete(featureId);
    this.byParamKey.delete(existing.paramKey);
    return true;
  }
  getById(featureId) {
    return this.byId.get(featureId);
  }
  getByParamKey(paramKey) {
    return this.byParamKey.get(paramKey);
  }
  list() {
    return [...this.byId.values()].sort((a, b) => a.order - b.order);
  }
}

// src/features/text-color.ts
var TEXT_COLOR_FEATURE_ID = "text-color";
var TEXT_COLOR_PARAM_KEY = "fg";
var textColorFeature = {
  id: TEXT_COLOR_FEATURE_ID,
  paramKey: TEXT_COLOR_PARAM_KEY,
  order: 10,
  kind: "color",
  presets: TEXT_COLOR_PRESETS,
  getLabel(messages) {
    return messages.fontColor;
  },
  getClearLabel(messages) {
    return messages.clearFontColor;
  },
  getValueLabel(value, messages) {
    const preset = getTextColorPreset(value);
    if (preset) {
      return messages.colorNames[preset.id] ?? preset.id;
    }
    const hex = normalizeHexToken(value);
    return hex ? `#${hex.toUpperCase()}` : value;
  },
  getDefaultValue(config) {
    return this.normalizeValue(config.defaultTextColor) ?? "red";
  },
  normalizeValue(raw) {
    const lowered = raw.trim().toLowerCase();
    if (!lowered)
      return null;
    if (getTextColorPreset(lowered))
      return lowered;
    return normalizeHexToken(lowered);
  },
  toCssDeclarations(value, ctx) {
    const preset = getTextColorPreset(value);
    if (preset) {
      const color = ctx.appearance === "dark" ? preset.dark : preset.light;
      return [`color: ${color} !important`];
    }
    const hex = normalizeHexToken(value);
    if (!hex)
      return [];
    return [`color: ${hexTokenToCss(hex)} !important`];
  },
  resolveSwatchColor(value, appearance) {
    const preset = getTextColorPreset(value);
    if (preset) {
      return appearance === "dark" ? preset.swatchDark : preset.swatchLight;
    }
    const hex = normalizeHexToken(value);
    return hex ? hexTokenToCss(hex) : "#dc2626";
  }
};

// src/features/text-highlight.ts
var TEXT_HIGHLIGHT_FEATURE_ID = "text-highlight";
var TEXT_HIGHLIGHT_PARAM_KEY = "bg";
var textHighlightFeature = {
  id: TEXT_HIGHLIGHT_FEATURE_ID,
  paramKey: TEXT_HIGHLIGHT_PARAM_KEY,
  order: 20,
  kind: "highlight",
  presets: HIGHLIGHT_COLOR_PRESETS,
  getLabel(messages) {
    return messages.highlightColor;
  },
  getClearLabel(messages) {
    return messages.clearHighlight;
  },
  getValueLabel(value, messages) {
    const preset = getHighlightColorPreset(value);
    if (preset) {
      return messages.highlightNames[preset.id] ?? preset.id;
    }
    const hex = normalizeHexToken(value);
    return hex ? `#${hex.toUpperCase()}` : value;
  },
  getDefaultValue(config) {
    return this.normalizeValue(config.defaultHighlightColor) ?? "yellow";
  },
  normalizeValue(raw) {
    const lowered = raw.trim().toLowerCase();
    if (!lowered)
      return null;
    if (getHighlightColorPreset(lowered))
      return lowered;
    return normalizeHexToken(lowered);
  },
  toCssDeclarations(value, ctx) {
    const preset = getHighlightColorPreset(value);
    let bgColor = null;
    if (preset) {
      if (ctx.highlightStyle === "vivid") {
        bgColor = ctx.appearance === "dark" ? preset.vividDark ?? preset.dark : preset.vividLight ?? preset.light;
      } else {
        bgColor = ctx.appearance === "dark" ? preset.dark : preset.light;
      }
    } else {
      const hex = normalizeHexToken(value);
      if (hex) {
        if (ctx.appearance === "dark") {
          bgColor = hexToRgba(hex, ctx.highlightStyle === "vivid" ? 0.48 : 0.34);
        } else {
          bgColor = ctx.highlightStyle === "vivid" ? hexTokenToCss(hex) : hexToRgba(hex, 0.72) ?? hexTokenToCss(hex);
        }
      }
    }
    if (!bgColor)
      return [];
    if (ctx.highlightStyle === "underline-bar") {
      return [
        `background: linear-gradient(to top, ${bgColor} 42%, transparent 42%) !important`,
        "padding: 0 0.14em !important",
        "border-radius: 0.15em !important",
        "-webkit-box-decoration-break: clone",
        "box-decoration-break: clone"
      ];
    }
    return [
      `background-color: ${bgColor} !important`,
      "padding: 0.04em 0.24em !important",
      "border-radius: 0.25em !important",
      "-webkit-box-decoration-break: clone",
      "box-decoration-break: clone"
    ];
  },
  resolveSwatchColor(value, appearance) {
    const preset = getHighlightColorPreset(value);
    if (preset) {
      return appearance === "dark" ? preset.swatchDark : preset.swatchLight;
    }
    const hex = normalizeHexToken(value);
    return hex ? hexTokenToCss(hex) : "#fef08a";
  }
};

// src/features/index.ts
function createDefaultFeatureRegistry() {
  const registry = new FormatFeatureRegistry;
  registry.register(textColorFeature);
  registry.register(textHighlightFeature);
  return registry;
}

// src/host/click-guard.ts
function installFormatLinkClickGuard() {
  if (typeof document === "undefined")
    return () => {
      return;
    };
  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!target)
      return;
    const href = target.getAttribute("href");
    if (!isFormatHref(href))
      return;
    event.preventDefault();
  };
  document.addEventListener("click", onClick, true);
  return () => {
    document.removeEventListener("click", onClick, true);
  };
}

// src/i18n.ts
var ZH_CN = {
  pluginTitle: "富文本样式增强",
  fontColor: "字体颜色",
  highlightColor: "文本突出显示",
  clearFormat: "清除样式",
  clearFontColor: "恢复默认字体颜色",
  clearHighlight: "取消突出显示",
  clearAllStyles: "清除选中文本的全部样式",
  customColor: "自定义颜色",
  recentColors: "最近使用",
  presetColors: "预设颜色",
  customPalette: "自定义色板",
  applyCustomColor: "应用自定义色",
  openPalettePanel: "打开富文本样式面板",
  quickFontColorCmd: "快速应用字体颜色",
  quickHighlightCmd: "快速应用文本高亮",
  clearSelectionStyleCmd: "清除选中文本颜色与高亮",
  stripNoteStylesCmd: "清除当前笔记全部颜色与高亮",
  undoFormatCmd: "撤销上一次字体颜色/高亮操作",
  redoFormatCmd: "重做字体颜色/高亮操作",
  nothingToUndo: "没有可撤销的字体颜色或高亮操作。",
  nothingToRedo: "没有可重做的字体颜色或高亮操作。",
  selectTextFirst: "请先在笔记中选中需要设置样式的文本。",
  appliedFontColor: "已应用字体颜色",
  appliedHighlightColor: "已应用文本突出显示",
  clearedSelectionStyles: "已清除选中文本样式",
  noStyledTextInSelection: "选中区域内没有可清除的样式。",
  noteStylesCleared: (count) => `已清除当前笔记中的 ${count} 处颜色/高亮样式。`,
  noStyledTextInNote: "当前笔记中没有由样式插件创建的格式。",
  sourceModeHint: "Markdown 源码模式请先切换至富文本模式，或使用样式面板处理。",
  panelSubtitle: "更改字体颜色、文本突出显示，并支持后续扩展更多行内样式",
  panelPreviewTitle: "实时样式预览",
  panelPreviewSample: "这是选中文本在亮色与暗色模式下的实时样式预览效果。",
  panelApplyToSelection: "应用组合样式到选区",
  panelClearNoteStyles: "一键清除当前笔记全部样式",
  panelFeaturesTitle: "已加载的样式特性模块",
  panelFormatSyntaxHint: "采用标准 Markdown 兼容语法保存，可随云同步与导出无损保留，兼容 EdgeEver 版本更新。",
  colorNames: {
    red: "红色",
    orange: "橙色",
    amber: "琥珀色",
    green: "绿色",
    teal: "青色",
    blue: "蓝色",
    indigo: "靛蓝色",
    purple: "紫色",
    pink: "粉色",
    gray: "灰色"
  },
  highlightNames: {
    yellow: "明黄",
    amber: "暖橙",
    red: "浅红",
    pink: "浅粉",
    purple: "浅紫",
    blue: "浅蓝",
    cyan: "浅青",
    green: "浅绿",
    lime: "嫩绿",
    gray: "浅灰"
  }
};
var EN_US = {
  pluginTitle: "Rich Text Format",
  fontColor: "Font color",
  highlightColor: "Text highlight",
  clearFormat: "Clear styles",
  clearFontColor: "Reset font color",
  clearHighlight: "Remove highlight",
  clearAllStyles: "Clear all styles on selection",
  customColor: "Custom color",
  recentColors: "Recent",
  presetColors: "Presets",
  customPalette: "Custom palette",
  applyCustomColor: "Apply custom",
  openPalettePanel: "Open Rich Text Format Panel",
  quickFontColorCmd: "Apply Quick Font Color",
  quickHighlightCmd: "Apply Quick Text Highlight",
  clearSelectionStyleCmd: "Clear Font & Highlight Colors on Selection",
  stripNoteStylesCmd: "Strip All Color & Highlight Styles in Current Note",
  undoFormatCmd: "Undo Last Font Color / Highlight Change",
  redoFormatCmd: "Redo Font Color / Highlight Change",
  nothingToUndo: "Nothing to undo for text color or highlight.",
  nothingToRedo: "Nothing to redo for text color or highlight.",
  selectTextFirst: "Select some text in the active note first.",
  appliedFontColor: "Font color applied",
  appliedHighlightColor: "Text highlight applied",
  clearedSelectionStyles: "Cleared styles on selection",
  noStyledTextInSelection: "No formatted text found in selection.",
  noteStylesCleared: (count) => `Cleared ${count} formatted span(s) in the current note.`,
  noStyledTextInNote: "No plugin-formatted text found in the current note.",
  sourceModeHint: "Switch to Rich Text mode or use the format panel in Markdown source mode.",
  panelSubtitle: "Apply font colors, text highlights, and future extensible inline styles",
  panelPreviewTitle: "Live Style Preview",
  panelPreviewSample: "Preview how your selected font color and highlight look together.",
  panelApplyToSelection: "Apply Combined Style to Selection",
  panelClearNoteStyles: "Strip All Styles in Current Note",
  panelFeaturesTitle: "Loaded Format Features",
  panelFormatSyntaxHint: "Stored in standard Markdown-compatible format for lossless sync, export, and resilience across EdgeEver updates.",
  colorNames: {
    red: "Red",
    orange: "Orange",
    amber: "Amber",
    green: "Green",
    teal: "Teal",
    blue: "Blue",
    indigo: "Indigo",
    purple: "Purple",
    pink: "Pink",
    gray: "Gray"
  },
  highlightNames: {
    yellow: "Yellow",
    amber: "Warm Amber",
    red: "Soft Red",
    pink: "Soft Pink",
    purple: "Soft Purple",
    blue: "Soft Blue",
    cyan: "Soft Cyan",
    green: "Soft Green",
    lime: "Soft Lime",
    gray: "Soft Gray"
  }
};
function detectLocale() {
  if (typeof document !== "undefined") {
    const docLang = document.documentElement?.lang?.toLowerCase() ?? "";
    if (docLang.startsWith("zh"))
      return "zh-CN";
    if (docLang.startsWith("en"))
      return "en-US";
  }
  if (typeof navigator !== "undefined") {
    const navLang = (navigator.language || "").toLowerCase();
    if (navLang.startsWith("zh"))
      return "zh-CN";
  }
  return "zh-CN";
}
function getMessages(locale = detectLocale()) {
  return locale === "zh-CN" ? ZH_CN : EN_US;
}

// src/ui/format-panel.ts
var FORMAT_PANEL_ID = "rich-format-studio";
function registerFormatStudioPanel(context, controller) {
  const messages = getMessages();
  return context.ui.panels.register({
    id: FORMAT_PANEL_ID,
    title: messages.pluginTitle,
    purpose: "workflow",
    presentation: "dialog",
    mount(container, mountContext) {
      const m = getMessages();
      const codeBlockSnap = controller.codeBlockEngine?.detectSelection() ?? null;
      mountContext?.shell?.set({
        title: m.pluginTitle,
        subtitle: m.panelSubtitle
      });
      const draft = {};
      const config = controller.store.getConfig();
      for (const feature of controller.registry.list()) {
        const last = controller.store.getLastValue(feature.id, feature.getDefaultValue(config));
        if (last)
          draft[feature.paramKey] = last;
      }
      const root = document.createElement("div");
      root.className = "ee-rf-panel";
      const previewCard = document.createElement("div");
      previewCard.className = "ee-rf-panel-card";
      const previewTitle = document.createElement("div");
      previewTitle.className = "ee-rf-panel-card-title";
      previewTitle.textContent = m.panelPreviewTitle;
      const previewBox = document.createElement("div");
      previewBox.className = "ee-rf-preview-box";
      const previewSpan = document.createElement("span");
      previewSpan.textContent = m.panelPreviewSample;
      previewBox.appendChild(previewSpan);
      const updatePreview = () => {
        const appearance = controller.store.getAppearance();
        const highlightStyle = controller.store.getConfig().highlightStyle;
        const cssChunks = [];
        for (const feature of controller.registry.list()) {
          const val = draft[feature.paramKey];
          if (!val)
            continue;
          const decls = feature.toCssDeclarations(val, { appearance, highlightStyle });
          for (const decl of decls) {
            cssChunks.push(decl.replace(/\s*!important\s*$/, ""));
          }
        }
        previewSpan.setAttribute("style", cssChunks.join("; "));
      };
      const actionsRow = document.createElement("div");
      actionsRow.className = "ee-rf-panel-actions";
      const applyCombinedBtn = document.createElement("button");
      applyCombinedBtn.type = "button";
      applyCombinedBtn.className = "ee-rf-panel-btn ee-rf-panel-btn-primary";
      applyCombinedBtn.textContent = m.panelApplyToSelection;
      applyCombinedBtn.addEventListener("click", async () => {
        const ok = await controller.applyCombinedPatch(draft, {
          codeBlockSelection: codeBlockSnap
        });
        if (ok) {
          mountContext?.requestClose?.();
        }
      });
      const clearSelBtn = document.createElement("button");
      clearSelBtn.type = "button";
      clearSelBtn.className = "ee-rf-panel-btn";
      clearSelBtn.textContent = m.clearAllStyles;
      clearSelBtn.addEventListener("click", async () => {
        const ok = await controller.clearAllSelectionFormats({
          codeBlockSelection: codeBlockSnap
        });
        if (ok) {
          mountContext?.requestClose?.();
        }
      });
      const stripNoteBtn = document.createElement("button");
      stripNoteBtn.type = "button";
      stripNoteBtn.className = "ee-rf-panel-btn";
      stripNoteBtn.textContent = m.panelClearNoteStyles;
      stripNoteBtn.addEventListener("click", async () => {
        await controller.stripCurrentNoteFormats();
      });
      actionsRow.append(applyCombinedBtn, clearSelBtn, stripNoteBtn);
      previewCard.append(previewTitle, previewBox, actionsRow);
      root.appendChild(previewCard);
      const appearance = controller.store.getAppearance();
      for (const feature of controller.registry.list()) {
        if (!feature.presets)
          continue;
        const card = document.createElement("div");
        card.className = "ee-rf-panel-card";
        const title = document.createElement("div");
        title.className = "ee-rf-panel-card-title";
        title.textContent = feature.getLabel(m);
        card.appendChild(title);
        const grid = document.createElement("div");
        grid.className = "ee-rf-swatch-grid";
        grid.style.gridTemplateColumns = "repeat(10, 1fr)";
        const swatchButtons = [];
        const syncActive = () => {
          for (const item of swatchButtons) {
            item.btn.dataset.active = draft[feature.paramKey] === item.value ? "true" : "false";
          }
          updatePreview();
        };
        for (const preset of feature.presets) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ee-rf-swatch";
          btn.title = feature.getValueLabel(preset.id, m);
          const color = feature.resolveSwatchColor(preset.id, appearance);
          if (feature.kind === "color") {
            const letter = document.createElement("span");
            letter.className = "ee-rf-swatch-text-preview";
            letter.textContent = "A";
            letter.style.color = color;
            btn.appendChild(letter);
          } else {
            btn.style.backgroundColor = color;
          }
          btn.addEventListener("click", () => {
            if (draft[feature.paramKey] === preset.id) {
              delete draft[feature.paramKey];
            } else {
              draft[feature.paramKey] = preset.id;
            }
            syncActive();
          });
          swatchButtons.push({ value: preset.id, btn });
          grid.appendChild(btn);
        }
        const customRow = document.createElement("div");
        customRow.className = "ee-rf-custom-row";
        const colorPicker = document.createElement("input");
        colorPicker.type = "color";
        colorPicker.className = "ee-rf-color-input";
        const defaultHex = normalizeHexToken(feature.resolveSwatchColor(draft[feature.paramKey] ?? "", appearance)) ?? (feature.kind === "highlight" ? "fef08a" : "dc2626");
        colorPicker.value = hexTokenToCss(defaultHex);
        const hexInput = document.createElement("input");
        hexInput.type = "text";
        hexInput.className = "ee-rf-hex-input";
        hexInput.value = colorPicker.value;
        hexInput.maxLength = 7;
        const useCustom = () => {
          const norm = normalizeHexToken(hexInput.value) ?? normalizeHexToken(colorPicker.value);
          if (!norm)
            return;
          draft[feature.paramKey] = norm;
          syncActive();
        };
        colorPicker.addEventListener("input", () => {
          hexInput.value = colorPicker.value;
          useCustom();
        });
        hexInput.addEventListener("change", useCustom);
        const clearFeatureBtn = document.createElement("button");
        clearFeatureBtn.type = "button";
        clearFeatureBtn.className = "ee-rf-panel-btn";
        clearFeatureBtn.style.height = "28px";
        clearFeatureBtn.style.fontSize = "12px";
        clearFeatureBtn.textContent = feature.getClearLabel(m);
        clearFeatureBtn.addEventListener("click", () => {
          delete draft[feature.paramKey];
          syncActive();
        });
        customRow.append(colorPicker, hexInput, clearFeatureBtn);
        card.append(grid, customRow);
        root.appendChild(card);
        syncActive();
      }
      const infoCard = document.createElement("div");
      infoCard.className = "ee-rf-panel-card";
      const infoTitle = document.createElement("div");
      infoTitle.className = "ee-rf-panel-card-title";
      infoTitle.textContent = m.panelFeaturesTitle;
      const chipList = document.createElement("div");
      chipList.className = "ee-rf-feature-list";
      for (const feature of controller.registry.list()) {
        const chip = document.createElement("span");
        chip.className = "ee-rf-feature-chip";
        chip.textContent = `${feature.getLabel(m)} (${feature.paramKey})`;
        chipList.appendChild(chip);
      }
      const hint = document.createElement("p");
      hint.className = "ee-rf-hint";
      hint.style.marginTop = "10px";
      hint.textContent = m.panelFormatSyntaxHint;
      infoCard.append(infoTitle, chipList, hint);
      root.appendChild(infoCard);
      container.replaceChildren(root);
      updatePreview();
      const unsubscribe = controller.store.subscribe(updatePreview);
      return () => {
        unsubscribe();
      };
    }
  });
}

// src/host/commands.ts
function registerPluginCommands(context, controller) {
  const messages = getMessages();
  const disposers = [];
  disposers.push(context.commands.register({
    id: "open-format-panel",
    title: messages.openPalettePanel,
    async run() {
      await context.ui.panels.open(FORMAT_PANEL_ID);
    }
  }));
  disposers.push(context.commands.register({
    id: "apply-quick-font-color",
    title: messages.quickFontColorCmd,
    async run() {
      await controller.applyQuickFeature(TEXT_COLOR_FEATURE_ID);
    }
  }));
  disposers.push(context.commands.register({
    id: "apply-quick-highlight",
    title: messages.quickHighlightCmd,
    async run() {
      await controller.applyQuickFeature(TEXT_HIGHLIGHT_FEATURE_ID);
    }
  }));
  disposers.push(context.commands.register({
    id: "clear-selection-styles",
    title: messages.clearSelectionStyleCmd,
    async run() {
      await controller.clearAllSelectionFormats();
    }
  }));
  disposers.push(context.commands.register({
    id: "strip-note-styles",
    title: messages.stripNoteStylesCmd,
    async run() {
      await controller.stripCurrentNoteFormats();
    }
  }));
  disposers.push(context.commands.register({
    id: "undo-format",
    title: messages.undoFormatCmd,
    async run() {
      await controller.undoLastFormat();
    }
  }));
  disposers.push(context.commands.register({
    id: "redo-format",
    title: messages.redoFormatCmd,
    async run() {
      await controller.redoLastFormat();
    }
  }));
  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose();
      } catch {}
    }
  };
}

// src/host/format-controller.ts
function restoreEditorFocus() {
  if (typeof document === "undefined")
    return;
  const editor = document.querySelector(".ProseMirror[contenteditable='true']");
  if (!editor)
    return;
  const active = document.activeElement;
  if (active === editor || active && editor.contains(active))
    return;
  try {
    editor.focus({ preventScroll: true });
  } catch {
    editor.focus();
  }
}

class FormatController {
  context;
  registry;
  backend;
  store;
  styleEngine;
  codeBlockEngine;
  history;
  constructor(context, registry, backend, store, styleEngine, codeBlockEngine, history) {
    this.context = context;
    this.registry = registry;
    this.backend = backend;
    this.store = store;
    this.styleEngine = styleEngine;
    this.codeBlockEngine = codeBlockEngine;
    this.history = history ?? new FormatHistoryManager;
  }
  async inspectActiveSelection(codeBlockSelection) {
    const cbSel = codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      return this.codeBlockEngine.inspectSelection(cbSel);
    }
    const inspection = await this.backend.inspectSelection();
    return inspection.activeValues;
  }
  async applyFeatureValue(featureId, rawValue, options) {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature)
      return false;
    const normalized = feature.normalizeValue(rawValue);
    if (!normalized)
      return false;
    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const result = await this.history.runInternalMutation(() => this.codeBlockEngine.applyPatchToSelection(cbSel, { [feature.paramKey]: normalized }));
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans
          }
        });
      }
      await this.store.recordUsage(feature.id, normalized);
      restoreEditorFocus();
      return true;
    }
    this.styleEngine.ensureHref(encodeFormatHref({ [feature.paramKey]: normalized }));
    const outcome = await this.history.runInternalMutation(() => this.backend.applyPatch({ [feature.paramKey]: normalized }));
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }
    if (outcome.changed && typeof outcome.beforeMarkdown === "string" && typeof outcome.afterMarkdown === "string" && outcome.beforeMarkdown !== outcome.afterMarkdown) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown
        }
      });
    }
    await this.store.recordUsage(feature.id, normalized);
    restoreEditorFocus();
    return true;
  }
  async applyCombinedPatch(patch, options) {
    const messages = getMessages();
    const normalizedPatch = {};
    const recordList = [];
    for (const [key, rawValue] of Object.entries(patch)) {
      if (rawValue === undefined)
        continue;
      const feature = this.registry.getByParamKey(key) ?? this.registry.getById(key);
      if (!feature)
        continue;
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
    if (Object.keys(normalizedPatch).length === 0)
      return false;
    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const result = await this.history.runInternalMutation(() => this.codeBlockEngine.applyPatchToSelection(cbSel, normalizedPatch));
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans
          }
        });
      }
      for (const item of recordList) {
        await this.store.recordUsage(item.feature.id, item.value);
      }
      restoreEditorFocus();
      return true;
    }
    const previewPayload = {};
    for (const [k, v] of Object.entries(normalizedPatch)) {
      if (typeof v === "string")
        previewPayload[k] = v;
    }
    this.styleEngine.ensureHref(encodeFormatHref(previewPayload));
    const outcome = await this.history.runInternalMutation(() => this.backend.applyPatch(normalizedPatch));
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      if (!options?.silent) {
        this.context.ui.showNotice(messages.selectTextFirst);
      }
      return false;
    }
    if (outcome.changed && typeof outcome.beforeMarkdown === "string" && typeof outcome.afterMarkdown === "string" && outcome.beforeMarkdown !== outcome.afterMarkdown) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown
        }
      });
    }
    for (const item of recordList) {
      await this.store.recordUsage(item.feature.id, item.value);
    }
    restoreEditorFocus();
    return true;
  }
  async applyQuickFeature(featureId) {
    const feature = this.registry.getById(featureId);
    if (!feature)
      return false;
    const fallback = feature.getDefaultValue(this.store.getConfig());
    const value = this.store.getLastValue(feature.id, fallback);
    return this.applyFeatureValue(feature.id, value);
  }
  async clearFeature(featureId, options) {
    const messages = getMessages();
    const feature = this.registry.getById(featureId);
    if (!feature)
      return false;
    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const result = await this.history.runInternalMutation(() => this.codeBlockEngine.applyPatchToSelection(cbSel, { [feature.paramKey]: null }));
      if (result.changed && result.noteId) {
        this.history.push({
          noteId: result.noteId,
          timestamp: Date.now(),
          codeBlock: {
            beforeSpans: result.beforeSpans,
            afterSpans: result.afterSpans
          }
        });
        restoreEditorFocus();
      } else if (!options?.silent) {
        this.context.ui.showNotice(messages.noStyledTextInSelection);
      }
      return result.changed;
    }
    const outcome = await this.history.runInternalMutation(() => this.backend.applyPatch({ [feature.paramKey]: null }));
    if (outcome.status === "no-editor" || outcome.status === "empty-selection") {
      this.context.ui.showNotice(messages.selectTextFirst);
      return false;
    }
    if (!outcome.changed) {
      this.context.ui.showNotice(messages.noStyledTextInSelection);
      return false;
    }
    if (typeof outcome.beforeMarkdown === "string" && typeof outcome.afterMarkdown === "string" && outcome.beforeMarkdown !== outcome.afterMarkdown) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown
        }
      });
    }
    restoreEditorFocus();
    return true;
  }
  async clearAllSelectionFormats(options) {
    const messages = getMessages();
    const cbSel = options?.codeBlockSelection ?? this.codeBlockEngine?.detectSelection() ?? null;
    if (cbSel && this.codeBlockEngine) {
      const result = await this.history.runInternalMutation(() => this.codeBlockEngine.applyPatchToSelection(cbSel, null));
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
            afterSpans: result.afterSpans
          }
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
    if (typeof outcome.beforeMarkdown === "string" && typeof outcome.afterMarkdown === "string" && outcome.beforeMarkdown !== outcome.afterMarkdown) {
      this.history.push({
        noteId: outcome.noteId,
        timestamp: Date.now(),
        markdown: {
          beforeMarkdown: outcome.beforeMarkdown,
          afterMarkdown: outcome.afterMarkdown
        }
      });
    }
    this.context.ui.showNotice(messages.clearedSelectionStyles);
    restoreEditorFocus();
    return true;
  }
  async stripCurrentNoteFormats() {
    const messages = getMessages();
    const { mdOutcome, cbResult } = await this.history.runInternalMutation(async () => {
      const md = await this.backend.stripDocumentFormats();
      const cb = this.codeBlockEngine ? await this.codeBlockEngine.stripNoteFormats() : { count: 0, noteId: null, beforeSpans: [] };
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
    const noteId = (mdOutcome.status === "stripped" ? mdOutcome.noteId : null) ?? cbResult.noteId ?? (mdOutcome.status === "unchanged" ? mdOutcome.noteId : null);
    if (noteId) {
      this.history.push({
        noteId,
        timestamp: Date.now(),
        ...mdOutcome.status === "stripped" ? {
          markdown: {
            beforeMarkdown: mdOutcome.beforeMarkdown,
            afterMarkdown: mdOutcome.afterMarkdown
          }
        } : {},
        ...cbResult.count > 0 ? {
          codeBlock: {
            beforeSpans: cbResult.beforeSpans,
            afterSpans: []
          }
        } : {}
      });
    }
    this.context.ui.showNotice(messages.noteStylesCleared(total));
    restoreEditorFocus();
    return true;
  }
  async undoLastFormat(options) {
    const messages = getMessages();
    const doc = await this.backend.getDocumentMarkdown();
    const noteId = doc?.noteId ?? this.history.getActiveNoteId();
    if (!noteId) {
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }
    const entry = this.history.peekUndo(noteId);
    if (!entry) {
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }
    const applied = await this.history.runInternalMutation(async () => {
      if (entry.markdown) {
        const restored = await this.backend.restoreDocumentMarkdown(noteId, entry.markdown.afterMarkdown, entry.markdown.beforeMarkdown);
        if (!restored)
          return false;
      }
      if (entry.codeBlock && this.codeBlockEngine) {
        await this.codeBlockEngine.restoreNoteSpans(noteId, entry.codeBlock.beforeSpans);
      }
      return true;
    });
    if (!applied) {
      this.history.discardTopUndo(noteId);
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToUndo);
      return false;
    }
    this.history.commitUndoPop(noteId);
    restoreEditorFocus();
    return true;
  }
  async redoLastFormat(options) {
    const messages = getMessages();
    const doc = await this.backend.getDocumentMarkdown();
    const noteId = doc?.noteId ?? this.history.getActiveNoteId();
    if (!noteId) {
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }
    const entry = this.history.peekRedo(noteId);
    if (!entry) {
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }
    const applied = await this.history.runInternalMutation(async () => {
      if (entry.markdown) {
        const restored = await this.backend.restoreDocumentMarkdown(noteId, entry.markdown.beforeMarkdown, entry.markdown.afterMarkdown);
        if (!restored)
          return false;
      }
      if (entry.codeBlock && this.codeBlockEngine) {
        await this.codeBlockEngine.restoreNoteSpans(noteId, entry.codeBlock.afterSpans);
      }
      return true;
    });
    if (!applied) {
      this.history.discardTopRedo(noteId);
      if (!options?.silent)
        this.context.ui.showNotice(messages.nothingToRedo);
      return false;
    }
    this.history.commitRedoPop(noteId);
    restoreEditorFocus();
    return true;
  }
}

// src/host/shortcuts.ts
function isNonEditorInputTarget(target) {
  if (!(target instanceof HTMLElement))
    return false;
  if (target.closest(".cm-editor"))
    return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT")
    return true;
  return Boolean(target.closest("input, textarea, select"));
}
function isUndoShortcut(event) {
  const mod = event.metaKey || event.ctrlKey;
  return mod && !event.altKey && !event.shiftKey && event.code === "KeyZ";
}
function isRedoShortcut(event) {
  if (event.altKey)
    return false;
  if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.code === "KeyZ") {
    return true;
  }
  return event.ctrlKey && !event.metaKey && !event.shiftKey && event.code === "KeyY";
}
function installFormatShortcuts(controller) {
  if (typeof document === "undefined")
    return () => {
      return;
    };
  const onManualInput = (event) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !target.closest(".ProseMirror"))
      return;
    controller.history.markManualEdit();
  };
  const onKeyDown = (event) => {
    if (event.isComposing)
      return;
    if (!isNonEditorInputTarget(event.target) && document.querySelector(".ProseMirror")) {
      if (isUndoShortcut(event) && controller.history.canUndoShortcut()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller.undoLastFormat({ silent: true });
        return;
      }
      if (isRedoShortcut(event) && controller.history.canRedoShortcut()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller.redoLastFormat({ silent: true });
        return;
      }
    }
    if (!controller.store.getConfig().enableShortcuts)
      return;
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey)
      return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !target.closest(".ProseMirror, [contenteditable='true']"))
      return;
    const code = event.code;
    if (code === "KeyC") {
      event.preventDefault();
      controller.applyQuickFeature(TEXT_COLOR_FEATURE_ID);
    } else if (code === "KeyH") {
      event.preventDefault();
      controller.applyQuickFeature(TEXT_HIGHLIGHT_FEATURE_ID);
    } else if (code === "KeyX") {
      event.preventDefault();
      controller.clearAllSelectionFormats();
    }
  };
  document.addEventListener("beforeinput", onManualInput, true);
  document.addEventListener("paste", onManualInput, true);
  document.addEventListener("drop", onManualInput, true);
  document.addEventListener("keydown", onKeyDown, true);
  return () => {
    document.removeEventListener("beforeinput", onManualInput, true);
    document.removeEventListener("paste", onManualInput, true);
    document.removeEventListener("drop", onManualInput, true);
    document.removeEventListener("keydown", onKeyDown, true);
  };
}

// src/ui/color-popover.ts
class ColorPopoverManager {
  controller;
  popoverEl = null;
  openFeatureId = null;
  cleanupListeners = null;
  constructor(controller) {
    this.controller = controller;
  }
  isOpenFor(featureId) {
    return this.popoverEl !== null && this.openFeatureId === featureId;
  }
  isOpen() {
    return this.popoverEl !== null;
  }
  containsTarget(target) {
    return Boolean(this.popoverEl && target instanceof Node && this.popoverEl.contains(target));
  }
  close() {
    this.cleanupListeners?.();
    this.cleanupListeners = null;
    this.popoverEl?.remove();
    this.popoverEl = null;
    this.openFeatureId = null;
  }
  open(options) {
    if (typeof document === "undefined")
      return;
    const wasSame = this.isOpenFor(options.feature.id);
    this.close();
    if (wasSame)
      return;
    const messages = getMessages();
    const appearance = this.controller.store.getAppearance();
    const config = this.controller.store.getConfig();
    const { feature } = options;
    const popover = document.createElement("div");
    popover.className = "ee-rf-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", feature.getLabel(messages));
    popover.dataset.eeRfPopover = feature.id;
    popover.addEventListener("mousedown", (event) => {
      const target = event.target;
      if (target && (target.tagName === "INPUT" || target.closest("input"))) {
        return;
      }
      event.preventDefault();
    });
    const header = document.createElement("div");
    header.className = "ee-rf-popover-header";
    header.textContent = feature.getLabel(messages);
    popover.appendChild(header);
    if (feature.presets && feature.presets.length > 0) {
      const grid = document.createElement("div");
      grid.className = "ee-rf-swatch-grid";
      for (const preset of feature.presets) {
        const swatch = this.createSwatchButton({
          feature,
          value: preset.id,
          label: feature.getValueLabel(preset.id, messages),
          swatchColor: feature.resolveSwatchColor(preset.id, appearance),
          active: options.activeValue === preset.id,
          onSelect: async () => {
            this.close();
            await options.onSelect(preset.id);
          }
        });
        grid.appendChild(swatch);
      }
      popover.appendChild(grid);
    }
    const recent = this.controller.store.getRecentValues(feature.id);
    if (recent.length > 0) {
      const recentLabel = document.createElement("div");
      recentLabel.className = "ee-rf-section-label";
      recentLabel.textContent = messages.recentColors;
      popover.appendChild(recentLabel);
      const recentGrid = document.createElement("div");
      recentGrid.className = "ee-rf-swatch-grid";
      for (const value of recent.slice(0, 5)) {
        const swatch = this.createSwatchButton({
          feature,
          value,
          label: feature.getValueLabel(value, messages),
          swatchColor: feature.resolveSwatchColor(value, appearance),
          active: options.activeValue === value,
          onSelect: async () => {
            this.close();
            await options.onSelect(value);
          }
        });
        recentGrid.appendChild(swatch);
      }
      popover.appendChild(recentGrid);
    }
    if (config.customColors.length > 0) {
      const customLabel = document.createElement("div");
      customLabel.className = "ee-rf-section-label";
      customLabel.textContent = messages.customPalette;
      popover.appendChild(customLabel);
      const customGrid = document.createElement("div");
      customGrid.className = "ee-rf-swatch-grid";
      for (const hexToken of config.customColors) {
        const swatch = this.createSwatchButton({
          feature,
          value: hexToken,
          label: hexTokenToCss(hexToken).toUpperCase(),
          swatchColor: hexTokenToCss(hexToken),
          active: options.activeValue === hexToken,
          onSelect: async () => {
            this.close();
            await options.onSelect(hexToken);
          }
        });
        customGrid.appendChild(swatch);
      }
      popover.appendChild(customGrid);
    }
    const initialHex = normalizeHexToken(options.activeValue ?? "") ?? normalizeHexToken(feature.resolveSwatchColor(feature.getDefaultValue(config), appearance)) ?? (feature.kind === "highlight" ? "fef08a" : "dc2626");
    const customRow = document.createElement("div");
    customRow.className = "ee-rf-custom-row";
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.className = "ee-rf-color-input";
    colorInput.value = hexTokenToCss(initialHex);
    colorInput.title = messages.customColor;
    const hexInput = document.createElement("input");
    hexInput.type = "text";
    hexInput.className = "ee-rf-hex-input";
    hexInput.value = hexTokenToCss(initialHex);
    hexInput.maxLength = 7;
    hexInput.placeholder = "#RRGGBB";
    hexInput.setAttribute("aria-label", messages.customColor);
    colorInput.addEventListener("input", () => {
      hexInput.value = colorInput.value;
    });
    hexInput.addEventListener("input", () => {
      const norm = normalizeHexToken(hexInput.value);
      if (norm) {
        colorInput.value = hexTokenToCss(norm);
      }
    });
    const applyCustom = async () => {
      const norm = normalizeHexToken(hexInput.value) ?? normalizeHexToken(colorInput.value);
      if (!norm)
        return;
      this.close();
      await options.onSelect(norm);
    };
    hexInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyCustom();
      }
    });
    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "ee-rf-apply-btn";
    applyBtn.textContent = messages.applyCustomColor;
    applyBtn.addEventListener("click", () => {
      applyCustom();
    });
    customRow.append(colorInput, hexInput, applyBtn);
    popover.appendChild(customRow);
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "ee-rf-clear-btn";
    clearBtn.textContent = feature.getClearLabel(messages);
    clearBtn.addEventListener("click", async () => {
      this.close();
      await options.onClear();
    });
    popover.appendChild(clearBtn);
    document.body.appendChild(popover);
    this.positionPopover(popover, options.anchorRect);
    this.popoverEl = popover;
    this.openFeatureId = feature.id;
    const onPointerDown = (event) => {
      const target = event.target;
      if (target && popover.contains(target))
        return;
      this.close();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.close();
      }
    };
    const onScroll = () => {
      this.close();
    };
    const timer = window.setTimeout(() => {
      document.addEventListener("mousedown", onPointerDown, true);
      document.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("resize", onScroll);
    }, 0);
    this.cleanupListeners = () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onScroll);
    };
  }
  createSwatchButton(params) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ee-rf-swatch";
    btn.title = params.label;
    btn.setAttribute("aria-label", params.label);
    btn.dataset.active = params.active ? "true" : "false";
    if (params.feature.kind === "color") {
      const letter = document.createElement("span");
      letter.className = "ee-rf-swatch-text-preview";
      letter.textContent = "A";
      letter.style.color = params.swatchColor;
      btn.appendChild(letter);
    } else {
      btn.style.backgroundColor = params.swatchColor;
    }
    btn.addEventListener("click", () => {
      params.onSelect();
    });
    return btn;
  }
  positionPopover(popover, anchor) {
    const margin = 8;
    const width = popover.offsetWidth || 256;
    const height = popover.offsetHeight || 220;
    let left = anchor.left;
    let top = anchor.bottom + 6;
    if (left + width > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - width - margin);
    }
    if (left < margin)
      left = margin;
    if (top + height > window.innerHeight - margin) {
      const above = anchor.top - height - 6;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }
}

// src/ui/icons.ts
var SVG_NS = "http://www.w3.org/2000/svg";
function createSvg(viewBox = "0 0 24 24", size = 16) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  return svg;
}
function addPath(svg, d, attrs) {
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs))
      path.setAttribute(k, v);
  }
  svg.appendChild(path);
  return path;
}
function createFontColorIcon(indicatorColor) {
  const svg = createSvg("0 0 24 24", 16);
  addPath(svg, "M6 16L12 4l6 12");
  addPath(svg, "M8.3 12h7.4");
  const bar = document.createElementNS(SVG_NS, "rect");
  bar.setAttribute("x", "3.5");
  bar.setAttribute("y", "19");
  bar.setAttribute("width", "17");
  bar.setAttribute("height", "3.2");
  bar.setAttribute("rx", "1.2");
  bar.setAttribute("stroke", "none");
  bar.setAttribute("fill", indicatorColor);
  svg.appendChild(bar);
  return {
    svg,
    setIndicatorColor: (color) => {
      bar.setAttribute("fill", color);
    }
  };
}
function createHighlightIcon(indicatorColor) {
  const svg = createSvg("0 0 24 24", 16);
  addPath(svg, "M9 11l-5 5v2h2l5-5");
  addPath(svg, "M20 5l-5-2-7 7 5 5 7-7z");
  const bar = document.createElementNS(SVG_NS, "rect");
  bar.setAttribute("x", "3.5");
  bar.setAttribute("y", "19");
  bar.setAttribute("width", "17");
  bar.setAttribute("height", "3.2");
  bar.setAttribute("rx", "1.2");
  bar.setAttribute("stroke", "rgba(15, 23, 42, 0.18)");
  bar.setAttribute("stroke-width", "0.6");
  bar.setAttribute("fill", indicatorColor);
  svg.appendChild(bar);
  return {
    svg,
    setIndicatorColor: (color) => {
      bar.setAttribute("fill", color);
    }
  };
}
function createClearFormatIcon() {
  const svg = createSvg("0 0 24 24", 15);
  addPath(svg, "M4 7V4h16v3");
  addPath(svg, "M12 4l-3 16");
  addPath(svg, "M3 20l18-14");
  return svg;
}
function createChevronDownIcon() {
  const svg = createSvg("0 0 24 24", 12);
  addPath(svg, "M6 9l6 6 6-6");
  return svg;
}

// src/ui/control-factory.ts
function createFormatControlsGroup(controller, popover, options) {
  const messages = getMessages();
  const group = document.createElement("div");
  group.className = "ee-rf-toolbar-group";
  group.dataset.eeRfControls = "true";
  group.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  if (options?.includeDivider) {
    const divider = document.createElement("span");
    divider.className = "ee-rf-toolbar-divider";
    divider.setAttribute("aria-hidden", "true");
    group.appendChild(divider);
  }
  const indicatorUpdaters = [];
  for (const feature of controller.registry.list()) {
    if (feature.kind !== "color" && feature.kind !== "highlight")
      continue;
    const split = document.createElement("div");
    split.className = "ee-rf-split-btn";
    const getIndicatorHex = () => {
      const appearance = controller.store.getAppearance();
      const fallback = feature.getDefaultValue(controller.store.getConfig());
      const value = controller.store.getLastValue(feature.id, fallback);
      return feature.resolveSwatchColor(value, appearance);
    };
    const iconHandle = feature.kind === "color" ? createFontColorIcon(getIndicatorHex()) : createHighlightIcon(getIndicatorHex());
    indicatorUpdaters.push(() => {
      iconHandle.setIndicatorColor(getIndicatorHex());
    });
    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "ee-rf-btn ee-rf-btn-main";
    mainBtn.title = feature.getLabel(messages);
    mainBtn.setAttribute("aria-label", feature.getLabel(messages));
    mainBtn.appendChild(iconHandle.svg);
    mainBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      popover.close();
      controller.applyQuickFeature(feature.id);
    });
    const caretBtn = document.createElement("button");
    caretBtn.type = "button";
    caretBtn.className = "ee-rf-btn ee-rf-btn-caret";
    caretBtn.title = `${feature.getLabel(messages)} ▾`;
    caretBtn.setAttribute("aria-label", `${feature.getLabel(messages)} palette`);
    caretBtn.appendChild(createChevronDownIcon());
    caretBtn.addEventListener("click", async (event) => {
      event.stopPropagation();
      const codeBlockSnap = controller.codeBlockEngine?.detectSelection() ?? null;
      const activeValues = await controller.inspectActiveSelection(codeBlockSnap);
      popover.open({
        feature,
        anchorRect: split.getBoundingClientRect(),
        activeValue: activeValues[feature.paramKey] ?? null,
        onSelect: async (value) => {
          await controller.applyFeatureValue(feature.id, value, {
            codeBlockSelection: codeBlockSnap
          });
        },
        onClear: async () => {
          await controller.clearFeature(feature.id, {
            codeBlockSelection: codeBlockSnap
          });
        }
      });
    });
    split.append(mainBtn, caretBtn);
    group.appendChild(split);
  }
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "ee-rf-btn ee-rf-btn-square";
  clearBtn.title = messages.clearAllStyles;
  clearBtn.setAttribute("aria-label", messages.clearAllStyles);
  clearBtn.appendChild(createClearFormatIcon());
  clearBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    popover.close();
    controller.clearAllSelectionFormats();
  });
  group.appendChild(clearBtn);
  return {
    element: group,
    syncIndicators: () => {
      for (const update of indicatorUpdaters)
        update();
    }
  };
}

// src/ui/floating-bar.ts
class SelectionFloatingBar {
  controller;
  popover;
  barEl = null;
  controlsHandle = null;
  enabled = true;
  timer = null;
  cleanupListeners = null;
  constructor(controller, popover) {
    this.controller = controller;
    this.popover = popover;
  }
  mount(enabled) {
    if (typeof document === "undefined")
      return;
    this.enabled = enabled;
    this.attachListeners();
  }
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.hide();
    }
  }
  syncIndicators() {
    this.controlsHandle?.syncIndicators();
  }
  hide() {
    if (this.barEl) {
      this.barEl.style.display = "none";
    }
  }
  dispose() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.cleanupListeners?.();
    this.cleanupListeners = null;
    this.barEl?.remove();
    this.barEl = null;
    this.controlsHandle = null;
  }
  attachListeners() {
    const scheduleUpdate = () => {
      if (!this.enabled) {
        this.hide();
        return;
      }
      if (this.timer !== null)
        window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.timer = null;
        this.updateFromSelection();
      }, 60);
    };
    const onMouseDown = (event) => {
      const target = event.target;
      if (this.barEl && target instanceof Node && this.barEl.contains(target))
        return;
      if (this.popover.containsTarget(target))
        return;
      this.hide();
    };
    const onScroll = () => {
      if (!this.popover.isOpen()) {
        this.hide();
      }
    };
    document.addEventListener("selectionchange", scheduleUpdate);
    document.addEventListener("mouseup", scheduleUpdate);
    document.addEventListener("keyup", scheduleUpdate);
    document.addEventListener("mousedown", onMouseDown, true);
    window.addEventListener("scroll", onScroll, true);
    this.cleanupListeners = () => {
      document.removeEventListener("selectionchange", scheduleUpdate);
      document.removeEventListener("mouseup", scheduleUpdate);
      document.removeEventListener("keyup", scheduleUpdate);
      document.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }
  updateFromSelection() {
    if (!this.enabled || typeof window === "undefined") {
      this.hide();
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !sel.toString().trim()) {
      if (!this.popover.isOpen()) {
        this.hide();
      }
      return;
    }
    const range = sel.getRangeAt(0);
    const editorRoot = this.findEditableRichEditor(range.commonAncestorContainer);
    if (!editorRoot) {
      this.hide();
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect || rect.width === 0 && rect.height === 0) {
      this.hide();
      return;
    }
    this.ensureBarMounted();
    if (!this.barEl)
      return;
    this.barEl.style.display = "inline-flex";
    const barWidth = this.barEl.offsetWidth || 136;
    const barHeight = this.barEl.offsetHeight || 36;
    const margin = 8;
    let left = rect.left + rect.width / 2 - barWidth / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - barWidth - margin));
    let top = rect.bottom + 8;
    if (top + barHeight > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - barHeight - 10);
    }
    this.barEl.style.left = `${Math.round(left)}px`;
    this.barEl.style.top = `${Math.round(top)}px`;
  }
  findEditableRichEditor(node) {
    const el = node instanceof HTMLElement ? node : node.parentElement;
    if (!el)
      return null;
    if (el.closest(".cm-editor, textarea, input, .ee-rf-popover, .ee-rf-floating-bar")) {
      return null;
    }
    const proseMirror = el.closest(".ProseMirror[contenteditable='true']");
    if (proseMirror)
      return proseMirror;
    return el.closest("[contenteditable='true']");
  }
  ensureBarMounted() {
    if (this.barEl)
      return;
    const bar = document.createElement("div");
    bar.className = "ee-rf-floating-bar";
    bar.dataset.eeRfFloatingBar = "true";
    bar.style.display = "none";
    const handle = createFormatControlsGroup(this.controller, this.popover, {
      includeDivider: false
    });
    bar.appendChild(handle.element);
    document.body.appendChild(bar);
    this.barEl = bar;
    this.controlsHandle = handle;
  }
}

// src/ui/toolbar-injector.ts
var MOUNT_ATTR = "data-ee-rf-toolbar-mounted";

class EditorToolbarInjector {
  controller;
  popover;
  observer = null;
  mountedHandles = new Map;
  enabled = true;
  rafId = null;
  disposed = false;
  constructor(controller, popover) {
    this.controller = controller;
    this.popover = popover;
  }
  mount(enabled) {
    if (typeof document === "undefined")
      return;
    this.disposed = false;
    this.enabled = enabled;
    this.sync();
    this.startObserver();
  }
  setEnabled(enabled) {
    if (this.enabled === enabled)
      return;
    this.enabled = enabled;
    if (!enabled) {
      this.unmountAll();
    } else {
      this.sync();
    }
  }
  syncIndicators() {
    for (const handle of this.mountedHandles.values()) {
      handle.syncIndicators();
    }
  }
  dispose() {
    this.disposed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    this.unmountAll();
  }
  startObserver() {
    if (typeof MutationObserver === "undefined" || !document.body)
      return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => {
      if (this.disposed || !this.enabled)
        return;
      this.scheduleSync();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
  scheduleSync() {
    if (this.rafId !== null)
      return;
    const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => window.setTimeout(() => cb(Date.now()), 32);
    this.rafId = schedule(() => {
      this.rafId = null;
      if (!this.disposed && this.enabled) {
        this.sync();
      }
    });
  }
  sync() {
    if (typeof document === "undefined")
      return;
    if (!this.enabled) {
      this.unmountAll();
      return;
    }
    for (const [hostRow, handle] of this.mountedHandles.entries()) {
      if (!hostRow.isConnected || !this.isRichFormattingToolbarRow(hostRow)) {
        handle.element.remove();
        hostRow.removeAttribute(MOUNT_ATTR);
        this.mountedHandles.delete(hostRow);
      }
    }
    const toolbars = document.querySelectorAll('[role="toolbar"]');
    for (const toolbar of toolbars) {
      const row = this.findToolbarButtonRow(toolbar);
      if (!row || !this.isRichFormattingToolbarRow(row))
        continue;
      if (this.mountedHandles.has(row))
        continue;
      const handle = createFormatControlsGroup(this.controller, this.popover, {
        includeDivider: true
      });
      handle.element.dataset.eeRfToolbarGroup = "true";
      const insertAfter = this.findInlineFormatAnchor(row);
      if (insertAfter && insertAfter.parentElement === row) {
        insertAfter.insertAdjacentElement("afterend", handle.element);
      } else {
        row.appendChild(handle.element);
      }
      row.setAttribute(MOUNT_ATTR, "true");
      this.mountedHandles.set(row, handle);
    }
  }
  findToolbarButtonRow(toolbar) {
    for (const child of Array.from(toolbar.children)) {
      if (!(child instanceof HTMLElement))
        continue;
      const buttons = child.querySelectorAll("button");
      if (buttons.length >= 6) {
        return child;
      }
    }
    return null;
  }
  isRichFormattingToolbarRow(row) {
    const toolbar = row.closest('[role="toolbar"]');
    if (!toolbar)
      return false;
    const buttons = Array.from(row.querySelectorAll("button")).filter((btn) => !btn.closest('[data-ee-rf-toolbar-group="true"]'));
    if (buttons.length < 8)
      return false;
    return Boolean(document.querySelector(".ProseMirror"));
  }
  findInlineFormatAnchor(row) {
    const buttons = Array.from(row.children).filter((el) => el instanceof HTMLElement && el.tagName === "BUTTON");
    for (let i = buttons.length - 1;i >= 0; i -= 1) {
      const label = (buttons[i].getAttribute("aria-label") || "").toLowerCase();
      if (label.includes("行内代码") || label.includes("inline code") || label.includes("删除线") || label.includes("strikethrough") || label.includes("粗体") || label.includes("bold")) {
        return buttons[i];
      }
    }
    return null;
  }
  unmountAll() {
    for (const [hostRow, handle] of this.mountedHandles.entries()) {
      handle.element.remove();
      hostRow.removeAttribute(MOUNT_ATTR);
    }
    this.mountedHandles.clear();
  }
}

// src/index.ts
var plugin = {
  async activate(context) {
    const disposers = [];
    const registry = createDefaultFeatureRegistry();
    const store = new PluginStateStore(context);
    const backend = resolveEditorFormatBackend(context);
    const styleEngine = new DynamicStyleEngine(registry);
    const history = new FormatHistoryManager;
    const codeBlockEngine = new CodeBlockFormatEngine(context, registry, {
      onActiveNoteChange: (noteId) => {
        history.setActiveNoteId(noteId);
      }
    });
    const controller = new FormatController(context, registry, backend, store, styleEngine, codeBlockEngine, history);
    await store.load();
    styleEngine.mount(store.getConfig().highlightStyle);
    disposers.push(() => styleEngine.dispose());
    await codeBlockEngine.mount(store.getConfig().highlightStyle);
    disposers.push(() => codeBlockEngine.dispose());
    disposers.push(() => history.clearAll());
    disposers.push(installFormatLinkClickGuard());
    disposers.push(registerFormatStudioPanel(context, controller));
    disposers.push(registerPluginCommands(context, controller));
    const popover = new ColorPopoverManager(controller);
    disposers.push(() => popover.close());
    const toolbarInjector = new EditorToolbarInjector(controller, popover);
    const floatingBar = new SelectionFloatingBar(controller, popover);
    const applyUiMode = () => {
      const { uiMode, highlightStyle } = store.getConfig();
      styleEngine.setHighlightStyle(highlightStyle);
      codeBlockEngine.setHighlightStyle(highlightStyle);
      toolbarInjector.setEnabled(uiMode === "toolbar-and-floating" || uiMode === "toolbar-only");
      floatingBar.setEnabled(uiMode === "toolbar-and-floating" || uiMode === "floating-only");
      toolbarInjector.syncIndicators();
      floatingBar.syncIndicators();
    };
    const initialMode = store.getConfig().uiMode;
    toolbarInjector.mount(initialMode === "toolbar-and-floating" || initialMode === "toolbar-only");
    floatingBar.mount(initialMode === "toolbar-and-floating" || initialMode === "floating-only");
    disposers.push(() => toolbarInjector.dispose());
    disposers.push(() => floatingBar.dispose());
    disposers.push(installFormatShortcuts(controller));
    disposers.push(store.subscribe(applyUiMode));
    disposers.push(context.events.on("settings.changed", () => {
      store.reloadConfig();
    }));
    disposers.push(context.events.on("theme.changed", (payload) => {
      if (payload && (payload.appearance === "dark" || payload.appearance === "light")) {
        store.setAppearance(payload.appearance);
      }
    }));
    disposers.push(context.events.on("note.updated", () => {
      codeBlockEngine.syncActiveNoteFromEditor();
    }));
    disposers.push(context.events.on("note.created", () => {
      codeBlockEngine.syncActiveNoteFromEditor();
    }));
    disposers.push(context.events.on("note.deleted", ({ noteId }) => {
      if (noteId) {
        history.clearNote(noteId);
        codeBlockEngine.stripNoteFormats(noteId);
      }
    }));
    return () => {
      for (const dispose of disposers.reverse()) {
        try {
          dispose();
        } catch {}
      }
    };
  }
};
var src_default = plugin;
export {
  src_default as default
};
