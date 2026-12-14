/**
 * Versioned, colon-free Markdown fragment codec for inline rich formatting.
 *
 * Canonical format: `#eefmt?fg=red&bg=yellow`
 *
 * Why `#eefmt?...` (specifically WITHOUT any colon `:`):
 * 1. Valid CommonMark link fragment — lossless through EdgeEver's TipTap
 *    EdgeEverLink + markdownToDoc + docToMarkdown + cloud sync + export.
 * 2. Matches EdgeEver's `#fragment` heading-anchor branch, which automatically
 *    suppresses link hover hints and prevents opening new tabs on click.
 * 3. Matches EdgeEver's DOMPurify `ALLOWED_URI_REGEXP` (`/^(?:(?:https?|mailto):|[^:]*$)/i`)
 *    because it contains zero colons.
 * 4. Extensible key-value payload: future features add new short keys while
 *    older/newer versions round-trip unknown keys without data loss.
 */

export const FORMAT_HREF_PREFIX = "#eefmt";
export const FORMAT_HREF_QUERY_PREFIX = "#eefmt?";

/** Map of format parameter keys (e.g. `fg`, `bg`, future `u`, `sz`) to normalized values. */
export type FormatPayload = Record<string, string>;

/** Patch object: string sets/updates a key, `null` removes the key, `undefined` leaves it unchanged. */
export type FormatPatch = Record<string, string | null | undefined>;

const SAFE_KEY_PATTERN = /^[a-z][a-z0-9_-]{0,15}$/;
const SAFE_VALUE_PATTERN = /^[a-z0-9_-]{1,32}$/i;

export function isFormatHref(href: string | null | undefined): boolean {
  if (typeof href !== "string") return false;
  const trimmed = href.trim();
  return trimmed === FORMAT_HREF_PREFIX || trimmed.startsWith(FORMAT_HREF_QUERY_PREFIX);
}

/**
 * Parses `#eefmt?fg=red&bg=fef08a` into `{ fg: "red", bg: "fef08a" }`.
 * Unknown keys with safe characters are preserved for forward compatibility.
 */
export function parseFormatHref(href: string | null | undefined): FormatPayload | null {
  if (!isFormatHref(href)) return null;
  const trimmed = href!.trim();
  if (trimmed === FORMAT_HREF_PREFIX) return {};
  const query = trimmed.slice(FORMAT_HREF_QUERY_PREFIX.length);
  if (!query) return {};

  const payload: FormatPayload = {};
  for (const part of query.split("&")) {
    if (!part) continue;
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const rawKey = decodeSafe(part.slice(0, eqIndex)).toLowerCase();
    const rawVal = decodeSafe(part.slice(eqIndex + 1));
    if (!SAFE_KEY_PATTERN.test(rawKey) || !SAFE_VALUE_PATTERN.test(rawVal)) continue;
    payload[rawKey] = rawVal.toLowerCase();
  }
  return payload;
}

/**
 * Encodes a format payload into canonical `#eefmt?bg=yellow&fg=red` (sorted keys).
 * Returns `null` when the payload has no active formatting keys.
 */
export function encodeFormatHref(payload: FormatPayload): string | null {
  const entries = Object.entries(payload)
    .filter(([key, val]) => SAFE_KEY_PATTERN.test(key) && SAFE_VALUE_PATTERN.test(val))
    .sort(([a], [b]) => a.localeCompare(b));

  if (entries.length === 0) return null;
  const query = entries.map(([key, val]) => `${key}=${val.toLowerCase()}`).join("&");
  return `${FORMAT_HREF_QUERY_PREFIX}${query}`;
}

/**
 * Merges a patch into an existing payload without dropping unrelated or
 * future-version keys.
 */
export function mergeFormatPayload(
  existing: FormatPayload | null | undefined,
  patch: FormatPatch,
): FormatPayload {
  const next: FormatPayload = { ...(existing ?? {}) };
  for (const [key, value] of Object.entries(patch)) {
    const normalizedKey = key.toLowerCase();
    if (!SAFE_KEY_PATTERN.test(normalizedKey)) continue;
    if (value === null) {
      delete next[normalizedKey];
    } else if (typeof value === "string" && SAFE_VALUE_PATTERN.test(value)) {
      next[normalizedKey] = value.toLowerCase();
    }
  }
  return next;
}

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
