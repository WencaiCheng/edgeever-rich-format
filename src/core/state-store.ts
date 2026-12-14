import type {
  HighlightVisualStyle,
  PluginRuntimeConfig,
} from "./feature-registry";
import { parseCustomColorsSetting } from "./palettes";
import type { PluginContext } from "../types/edgeever-api";

export interface PersistedUserState {
  lastValues: Record<string, string>;
  recentByFeature: Record<string, string[]>;
}

const STORAGE_KEY_STATE = "rich-format-state-v1";
const MAX_RECENT_PER_FEATURE = 8;

const DEFAULT_CONFIG: PluginRuntimeConfig = {
  uiMode: "toolbar-and-floating",
  defaultTextColor: "red",
  defaultHighlightColor: "yellow",
  highlightStyle: "soft",
  customColors: [],
  enableShortcuts: true,
};

export class PluginStateStore {
  private config: PluginRuntimeConfig = { ...DEFAULT_CONFIG };
  private userState: PersistedUserState = {
    lastValues: {},
    recentByFeature: {},
  };
  private appearance: "light" | "dark" = "light";
  private readonly listeners = new Set<() => void>();

  constructor(private readonly context: PluginContext) {}

  getConfig(): PluginRuntimeConfig {
    return this.config;
  }

  getAppearance(): "light" | "dark" {
    return this.appearance;
  }

  setAppearance(appearance: "light" | "dark"): void {
    if (this.appearance === appearance) return;
    this.appearance = appearance;
    this.emit();
  }

  getLastValue(featureId: string, fallback: string): string {
    return this.userState.lastValues[featureId] || fallback;
  }

  getRecentValues(featureId: string): string[] {
    return this.userState.recentByFeature[featureId] ?? [];
  }

  async recordUsage(featureId: string, value: string): Promise<void> {
    this.userState.lastValues[featureId] = value;
    const prev = this.userState.recentByFeature[featureId] ?? [];
    const next = [value, ...prev.filter((v) => v !== value)].slice(0, MAX_RECENT_PER_FEATURE);
    this.userState.recentByFeature[featureId] = next;
    this.emit();
    try {
      await this.context.storage.set(STORAGE_KEY_STATE, this.userState);
    } catch {
      // Storage failure must never block formatting actions.
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async load(): Promise<void> {
    await Promise.all([this.reloadConfig(), this.loadPersistedState(), this.detectTheme()]);
    this.emit();
  }

  async reloadConfig(): Promise<void> {
    const [uiMode, defaultTextColor, defaultHighlightColor, highlightStyle, customColors, enableShortcuts] =
      await Promise.all([
        this.safeSetting("ui_mode"),
        this.safeSetting("default_text_color"),
        this.safeSetting("default_highlight_color"),
        this.safeSetting("highlight_style"),
        this.safeSetting("custom_colors"),
        this.safeSetting("enable_shortcuts"),
      ]);

    const resolvedUiMode =
      uiMode === "toolbar-and-floating"
      || uiMode === "toolbar-only"
      || uiMode === "floating-only"
      || uiMode === "commands-only"
        ? uiMode
        : DEFAULT_CONFIG.uiMode;

    const resolvedHighlightStyle: HighlightVisualStyle =
      highlightStyle === "soft" || highlightStyle === "vivid" || highlightStyle === "underline-bar"
        ? highlightStyle
        : DEFAULT_CONFIG.highlightStyle;

    this.config = {
      uiMode: resolvedUiMode,
      defaultTextColor: typeof defaultTextColor === "string" && defaultTextColor.trim()
        ? defaultTextColor.trim()
        : DEFAULT_CONFIG.defaultTextColor,
      defaultHighlightColor: typeof defaultHighlightColor === "string" && defaultHighlightColor.trim()
        ? defaultHighlightColor.trim()
        : DEFAULT_CONFIG.defaultHighlightColor,
      highlightStyle: resolvedHighlightStyle,
      customColors: parseCustomColorsSetting(typeof customColors === "string" ? customColors : ""),
      enableShortcuts: typeof enableShortcuts === "boolean"
        ? enableShortcuts
        : DEFAULT_CONFIG.enableShortcuts,
    };
    this.emit();
  }

  private async loadPersistedState(): Promise<void> {
    try {
      const saved = await this.context.storage.get<PersistedUserState>(STORAGE_KEY_STATE);
      if (saved && typeof saved === "object") {
        this.userState = {
          lastValues: saved.lastValues && typeof saved.lastValues === "object" ? { ...saved.lastValues } : {},
          recentByFeature: saved.recentByFeature && typeof saved.recentByFeature === "object"
            ? { ...saved.recentByFeature }
            : {},
        };
      }
    } catch {
      // Ignore corrupt or unavailable storage.
    }
  }

  private async detectTheme(): Promise<void> {
    try {
      const state = await this.context.ui.theme?.get();
      if (state && (state.appearance === "dark" || state.appearance === "light")) {
        this.appearance = state.appearance;
        return;
      }
    } catch {
      // Fall back to DOM inspection below.
    }
    if (typeof document !== "undefined") {
      this.appearance = document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
  }

  private async safeSetting(key: string) {
    try {
      return await this.context.settings.get(key);
    } catch {
      return null;
    }
  }

  private emit(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        // Isolate subscriber errors.
      }
    }
  }
}
