export interface ColorPreset {
  id: string;
  /** CSS color in light mode */
  light: string;
  /** CSS color in dark mode */
  dark: string;
  /** Optional vivid variant (used by highlight vivid mode) */
  vividLight?: string;
  vividDark?: string;
  /** Swatch preview color in light mode */
  swatchLight: string;
  /** Swatch preview color in dark mode */
  swatchDark: string;
}

export const TEXT_COLOR_PRESETS: readonly ColorPreset[] = [
  { id: "red", light: "#dc2626", dark: "#f87171", swatchLight: "#dc2626", swatchDark: "#f87171" },
  { id: "orange", light: "#ea580c", dark: "#fb923c", swatchLight: "#ea580c", swatchDark: "#fb923c" },
  { id: "amber", light: "#b45309", dark: "#fbbf24", swatchLight: "#d97706", swatchDark: "#fbbf24" },
  { id: "green", light: "#15803d", dark: "#4ade80", swatchLight: "#16a34a", swatchDark: "#4ade80" },
  { id: "teal", light: "#0f766e", dark: "#2dd4bf", swatchLight: "#0d9488", swatchDark: "#2dd4bf" },
  { id: "blue", light: "#1d4ed8", dark: "#60a5fa", swatchLight: "#2563eb", swatchDark: "#60a5fa" },
  { id: "indigo", light: "#4338ca", dark: "#818cf8", swatchLight: "#4f46e5", swatchDark: "#818cf8" },
  { id: "purple", light: "#7e22ce", dark: "#c084fc", swatchLight: "#9333ea", swatchDark: "#c084fc" },
  { id: "pink", light: "#be185d", dark: "#f472b6", swatchLight: "#db2777", swatchDark: "#f472b6" },
  { id: "gray", light: "#64748b", dark: "#94a3b8", swatchLight: "#64748b", swatchDark: "#94a3b8" },
];

export const HIGHLIGHT_COLOR_PRESETS: readonly ColorPreset[] = [
  {
    id: "yellow",
    light: "rgba(254, 240, 138, 0.82)",
    dark: "rgba(234, 179, 8, 0.34)",
    vividLight: "#fef08a",
    vividDark: "rgba(234, 179, 8, 0.52)",
    swatchLight: "#fef08a",
    swatchDark: "#ca8a04",
  },
  {
    id: "amber",
    light: "rgba(254, 215, 170, 0.82)",
    dark: "rgba(249, 115, 22, 0.32)",
    vividLight: "#fed7aa",
    vividDark: "rgba(249, 115, 22, 0.5)",
    swatchLight: "#fed7aa",
    swatchDark: "#ea580c",
  },
  {
    id: "red",
    light: "rgba(254, 202, 202, 0.8)",
    dark: "rgba(239, 68, 68, 0.32)",
    vividLight: "#fecaca",
    vividDark: "rgba(239, 68, 68, 0.5)",
    swatchLight: "#fecaca",
    swatchDark: "#dc2626",
  },
  {
    id: "pink",
    light: "rgba(251, 207, 232, 0.8)",
    dark: "rgba(236, 72, 153, 0.32)",
    vividLight: "#fbcfe8",
    vividDark: "rgba(236, 72, 153, 0.5)",
    swatchLight: "#fbcfe8",
    swatchDark: "#db2777",
  },
  {
    id: "purple",
    light: "rgba(233, 213, 255, 0.82)",
    dark: "rgba(168, 85, 247, 0.32)",
    vividLight: "#e9d5ff",
    vividDark: "rgba(168, 85, 247, 0.5)",
    swatchLight: "#e9d5ff",
    swatchDark: "#9333ea",
  },
  {
    id: "blue",
    light: "rgba(191, 219, 254, 0.82)",
    dark: "rgba(59, 130, 246, 0.34)",
    vividLight: "#bfdbfe",
    vividDark: "rgba(59, 130, 246, 0.52)",
    swatchLight: "#bfdbfe",
    swatchDark: "#2563eb",
  },
  {
    id: "cyan",
    light: "rgba(165, 243, 252, 0.8)",
    dark: "rgba(6, 182, 212, 0.32)",
    vividLight: "#a5f3fc",
    vividDark: "rgba(6, 182, 212, 0.5)",
    swatchLight: "#a5f3fc",
    swatchDark: "#0891b2",
  },
  {
    id: "green",
    light: "rgba(187, 247, 208, 0.82)",
    dark: "rgba(34, 197, 94, 0.32)",
    vividLight: "#bbf7d0",
    vividDark: "rgba(34, 197, 94, 0.5)",
    swatchLight: "#bbf7d0",
    swatchDark: "#16a34a",
  },
  {
    id: "lime",
    light: "rgba(217, 249, 157, 0.82)",
    dark: "rgba(132, 204, 22, 0.32)",
    vividLight: "#d9f99d",
    vividDark: "rgba(132, 204, 22, 0.5)",
    swatchLight: "#d9f99d",
    swatchDark: "#65a30d",
  },
  {
    id: "gray",
    light: "rgba(226, 232, 240, 0.88)",
    dark: "rgba(148, 163, 184, 0.28)",
    vividLight: "#cbd5e1",
    vividDark: "rgba(148, 163, 184, 0.44)",
    swatchLight: "#e2e8f0",
    swatchDark: "#64748b",
  },
];

const TEXT_PRESET_MAP = new Map(TEXT_COLOR_PRESETS.map((p) => [p.id, p]));
const HIGHLIGHT_PRESET_MAP = new Map(HIGHLIGHT_COLOR_PRESETS.map((p) => [p.id, p]));

export function getTextColorPreset(id: string): ColorPreset | undefined {
  return TEXT_PRESET_MAP.get(id.toLowerCase());
}

export function getHighlightColorPreset(id: string): ColorPreset | undefined {
  return HIGHLIGHT_PRESET_MAP.get(id.toLowerCase());
}

/**
 * Strictly validates and normalizes a hex color into lowercase 6-digit hex
 * WITHOUT leading `#` (for safe storage in colon-free URL fragments).
 * Accepts `#rgb`, `rgb`, `#rrggbb`, or `rrggbb`.
 */
export function normalizeHexToken(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(cleaned)) {
    return cleaned
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (/^[0-9a-f]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

/** Converts a normalized 6-digit hex token (without `#`) to `#rrggbb`. */
export function hexTokenToCss(hexToken: string): string {
  return `#${hexToken}`;
}

/** Converts a 6-digit hex token (with or without `#`) into `rgba(r, g, b, alpha)`. */
export function hexToRgba(hexToken: string, alpha: number): string | null {
  const norm = normalizeHexToken(hexToken);
  if (!norm) return null;
  const r = Number.parseInt(norm.slice(0, 2), 16);
  const g = Number.parseInt(norm.slice(2, 4), 16);
  const b = Number.parseInt(norm.slice(4, 6), 16);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

/**
 * Parses a comma/whitespace-separated custom hex palette string from host settings.
 * Invalid entries are safely ignored.
 */
export function parseCustomColorsSetting(raw: string | null | undefined): string[] {
  if (!raw || typeof raw !== "string") return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of raw.split(/[\s,;]+/)) {
    if (!token) continue;
    const normalized = normalizeHexToken(token);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
      if (result.length >= 24) break;
    }
  }
  return result;
}
