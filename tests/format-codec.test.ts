import { describe, expect, test } from "bun:test";
import {
  encodeFormatHref,
  isFormatHref,
  mergeFormatPayload,
  parseFormatHref,
} from "../src/core/format-codec";

// EdgeEver's DOMPurify ALLOWED_URI_REGEXP in apps/web/src/lib/safe-markdown-preview.ts
const EDGEEVER_DOMPURIFY_URI_RE = /^(?:(?:https?|mailto):|[^:]*$)/i;

describe("format-codec", () => {
  test("encodes and parses canonical colon-free hrefs compatible with EdgeEver", () => {
    const href = encodeFormatHref({ fg: "red", bg: "fef08a" });
    expect(href).toBe("#eefmt?bg=fef08a&fg=red");
    expect(isFormatHref(href)).toBe(true);
    expect(EDGEEVER_DOMPURIFY_URI_RE.test(href!)).toBe(true);
    expect(parseFormatHref(href)).toEqual({ bg: "fef08a", fg: "red" });
  });

  test("returns null when encoding an empty payload", () => {
    expect(encodeFormatHref({})).toBeNull();
  });

  test("merges patches while preserving unrelated and future-version keys", () => {
    const existing = parseFormatHref("#eefmt?fg=red&u=wavy&sz=lg");
    expect(existing).toEqual({ fg: "red", u: "wavy", sz: "lg" });

    const withBg = mergeFormatPayload(existing, { bg: "yellow" });
    expect(withBg).toEqual({ fg: "red", bg: "yellow", u: "wavy", sz: "lg" });

    const clearedFg = mergeFormatPayload(withBg, { fg: null });
    expect(clearedFg).toEqual({ bg: "yellow", u: "wavy", sz: "lg" });
  });

  test("rejects unsafe characters to prevent CSS or URI injection", () => {
    const parsed = parseFormatHref("#eefmt?fg=red;background:url(x)&bg=yellow");
    expect(parsed).toEqual({ bg: "yellow" });

    const encoded = encodeFormatHref({
      fg: "red;color:black",
      bg: "yellow",
      "bad:key": "123",
    });
    expect(encoded).toBe("#eefmt?bg=yellow");
  });

  test("distinguishes format hrefs from regular links and note links", () => {
    expect(isFormatHref("#eefmt?fg=blue")).toBe(true);
    expect(isFormatHref("#memo=123")).toBe(false);
    expect(isFormatHref("#heading-title")).toBe(false);
    expect(isFormatHref("https://edgeever.com")).toBe(false);
  });
});
