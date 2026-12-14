import {
  encodeFormatHref,
  isFormatHref,
  mergeFormatPayload,
  parseFormatHref,
  type FormatPatch,
  type FormatPayload,
} from "./format-codec";

/**
 * Block-aware & inline-aware Markdown transformer for `#eefmt?...` inline spans.
 *
 * Guarantees:
 * - Preserves nested inline Markdown (`**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `$math$`).
 * - Never creates invalid nested links around real URLs, note links (`#memo=...`), or images (`![...]`).
 * - Merges new format attributes onto existing `#eefmt` spans (e.g., adding highlight to red text).
 * - Unwraps spans back to plain text when all format attributes are cleared.
 * - Coalesces adjacent `#eefmt` spans that share the exact same encoded href.
 * - Preserves block prefixes (`# `, `- `, `1. `, `- [ ] `, `> `) on multi-block selections
 *   and skips fenced code blocks and horizontal rules.
 */

type InlineSegment =
  | { kind: "text"; text: string }
  | { kind: "format"; label: string; payload: FormatPayload }
  | { kind: "protected"; raw: string };

export interface SelectionFormatInspection {
  hasFormattedSpans: boolean;
  /** Values shared by every formatted span in selection, or first encountered value */
  activeValues: FormatPayload;
  /** All distinct format payloads found in selection */
  payloads: FormatPayload[];
}

export interface StripResult {
  markdown: string;
  strippedCount: number;
}

const BLOCK_PREFIX_REGEX =
  /^(\s*(?:(?:>\s*)+)?(?:#{1,6}\s+|(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?))(.*)$/;

const HORIZONTAL_RULE_REGEX = /^\s*(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})\s*$/;
const FENCE_OPEN_REGEX = /^\s*(`{3,}|~{3,})/;

export interface TransformSelectionOptions {
  /**
   * True when the DOM selection is strictly contained inside a single
   * `<blockquote>`. In multi-paragraph selections within one blockquote,
   * EdgeEver's `getSelection()` wraps every line with an outer `> `; stripping
   * that outer wrapper prevents `insertContentAt` from creating a nested
   * blockquote inside the existing one.
   */
  insideBlockquote?: boolean;
}

/**
 * Removes a single enclosing `> ` blockquote layer when every non-empty line
 * starts with `>`. Leaves mixed selections (spanning outside the blockquote)
 * untouched.
 */
export function unwrapOuterBlockquotePrefix(markdown: string): string {
  const lines = markdown.split("\n");
  const nonEmpty = lines.filter((line) => line.trim().length > 0);
  if (nonEmpty.length === 0) return markdown;
  if (!nonEmpty.every((line) => /^\s*>/.test(line))) return markdown;
  return lines
    .map((line) => line.replace(/^\s*>[ \t]?/, ""))
    .join("\n");
}

/**
 * Applies a FormatPatch (set/clear keys) to an inline or multi-block Markdown string.
 * Pass `patch = null` to clear ALL `#eefmt` formatting.
 */
export function transformMarkdownSelection(
  markdown: string,
  patch: FormatPatch | null,
  options?: TransformSelectionOptions,
): string {
  if (!markdown) return markdown;

  const prepared = options?.insideBlockquote && markdown.includes("\n")
    ? unwrapOuterBlockquotePrefix(markdown)
    : markdown;

  // Single-line fast path (most common case in rich text inline selections)
  if (!prepared.includes("\n")) {
    return transformBlockLine(prepared, patch);
  }

  const lines = prepared.split("\n");
  const output: string[] = [];
  let activeFenceChar: string | null = null;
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

  return output.join("\n");
}

/**
 * Splits off trailing Markdown hard-break markers (`\` or two+ spaces) so they
 * sit OUTSIDE `[...](#eefmt?...)` rather than turning `]` into an escaped `\]`.
 */
function splitTrailingHardBreak(text: string): { body: string; suffix: string } {
  // Trailing odd number of backslashes -> last backslash is a hard-break marker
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

function transformBlockLine(line: string, patch: FormatPatch | null): string {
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
    if (!content.trim()) return line;
    return prefix + transformInlineMarkdown(content, patch) + suffix;
  }

  // Pure blockquote line without list/heading (e.g. `> quoted text`)
  const quoteMatch = body.match(/^(\s*(?:>\s*)+)(.*)$/);
  if (quoteMatch) {
    const [, prefix, content] = quoteMatch;
    if (!content.trim()) return line;
    return prefix + transformInlineMarkdown(content, patch) + suffix;
  }

  return transformInlineMarkdown(body, patch) + suffix;
}

/**
 * Transforms a single line of inline Markdown content by parsing it into
 * text, `#eefmt` spans, and protected tokens (real links / images).
 */
export function transformInlineMarkdown(
  inline: string,
  patch: FormatPatch | null,
): string {
  const segments = tokenizeInline(inline);
  const rewritten: Array<{ href: string | null; content: string; protected?: boolean }> = [];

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

    // Plain text segment
    if (patch === null) {
      rewritten.push({ href: null, content: seg.text });
      continue;
    }

    const nextPayload = mergeFormatPayload({}, patch);
    const nextHref = encodeFormatHref(nextPayload);

    // Keep pure whitespace unwrapped if it sits alone between protected elements,
    // unless it bridges two identically styled segments (handled during coalescing).
    if (!nextHref || (!seg.text.trim() && segments.length > 1)) {
      rewritten.push({ href: null, content: seg.text });
    } else {
      rewritten.push({ href: nextHref, content: escapeUnbalancedBrackets(seg.text) });
    }
  }

  // Coalesce adjacent segments that share the exact same non-null href
  const coalesced: typeof rewritten = [];
  for (const item of rewritten) {
    const prev = coalesced[coalesced.length - 1];
    if (
      prev
      && !prev.protected
      && !item.protected
      && prev.href !== null
      && prev.href === item.href
    ) {
      prev.content += item.content;
    } else {
      coalesced.push({ ...item });
    }
  }

  return coalesced
    .map((item) => {
      if (item.protected || !item.href) return item.content;
      return `[${item.content}](${item.href})`;
    })
    .join("");
}

/**
 * Inspects a Markdown selection to detect currently active `#eefmt` styles.
 */
export function inspectSelectionFormats(markdown: string): SelectionFormatInspection {
  if (!markdown) {
    return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
  }

  const payloads: FormatPayload[] = [];
  for (const line of markdown.split("\n")) {
    for (const seg of tokenizeInline(line)) {
      if (seg.kind === "format") {
        payloads.push(seg.payload);
      }
    }
  }

  if (payloads.length === 0) {
    return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
  }

  const activeValues: FormatPayload = {};
  const first = payloads[0];
  for (const [key, val] of Object.entries(first)) {
    if (payloads.every((p) => p[key] === val)) {
      activeValues[key] = val;
    }
  }

  return {
    hasFormattedSpans: true,
    activeValues,
    payloads,
  };
}

/**
 * Strips all `#eefmt?...` format wrappers across an entire Markdown document,
 * leaving real links, images, code blocks, and all other Markdown intact.
 */
export function stripAllFormatsInMarkdown(markdown: string): StripResult {
  if (!markdown || !markdown.includes("#eefmt")) {
    return { markdown, strippedCount: 0 };
  }

  let strippedCount = 0;
  const lines = markdown.split("\n");
  const out: string[] = [];
  let activeFenceChar: string | null = null;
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
    const rebuilt = segments
      .map((seg) => {
        if (seg.kind === "format") {
          strippedCount += 1;
          return seg.label;
        }
        return seg.kind === "protected" ? seg.raw : seg.text;
      })
      .join("");
    out.push(rebuilt);
  }

  return {
    markdown: out.join("\n"),
    strippedCount,
  };
}

/**
 * Hand-written linear-time inline scanner that properly respects:
 * - Backtick code spans (so `[foo](#eefmt?fg=red)` inside `` `...` `` is NEVER touched!)
 * - Escaped brackets (`\[`, `\]`)
 * - Images (`![alt](src)`)
 * - Format links (`[label](#eefmt?...)`) vs real links (`[label](https://...)`)
 */
function tokenizeInline(input: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let textStart = 0;
  let i = 0;
  const len = input.length;

  const pushText = (end: number) => {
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

    // Skip escaped characters
    if (ch === "\\" && i + 1 < len) {
      i += 2;
      continue;
    }

    // Backtick code spans — treat their interior as opaque text (still colorable as outer text,
    // but any `[x](#eefmt?...)` inside backticks is NOT parsed as a format link)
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

    // Image `![alt](url)` — always protected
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

    // Markdown link `[label](href)`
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

function parseMarkdownLinkAt(
  input: string,
  openBracketIdx: number,
): { label: string; href: string; end: number } | null {
  const len = input.length;
  if (input[openBracketIdx] !== "[") return null;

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
      while (i + ticks < len && input[i + ticks] === "`") ticks += 1;
      const close = input.indexOf("`".repeat(ticks), i + ticks);
      if (close !== -1) {
        i = close + ticks;
        continue;
      }
      i += ticks;
      continue;
    }
    if (ch === "[") depth += 1;
    else if (ch === "]") depth -= 1;
    i += 1;
  }

  if (depth !== 0) return null;
  const closeBracketIdx = i - 1;
  if (input[i] !== "(") return null;

  // Scan destination `(...)` with balanced parentheses
  let j = i + 1;
  let parenDepth = 1;
  while (j < len && parenDepth > 0) {
    const ch = input[j];
    if (ch === "\\" && j + 1 < len) {
      j += 2;
      continue;
    }
    if (ch === "(") parenDepth += 1;
    else if (ch === ")") parenDepth -= 1;
    j += 1;
  }

  if (parenDepth !== 0) return null;
  const closeParenIdx = j - 1;
  const label = input.slice(openBracketIdx + 1, closeBracketIdx);
  const rawDest = input.slice(i + 1, closeParenIdx).trim();
  // Strip optional Markdown link title: `url "title"`
  const href = rawDest.split(/\s+/)[0] ?? "";
  if (!href) return null;

  return { label, href, end: j };
}

function escapeUnbalancedBrackets(text: string): string {
  // Only escape raw `[` or `]` outside backticks so the link syntax `[...](...)` stays valid.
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
      while (i + ticks < text.length && text[i + ticks] === "`") ticks += 1;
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
