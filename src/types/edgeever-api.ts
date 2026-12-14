/**
 * Minimal, strictly-typed contract matching EdgeEver Plugin API v2
 * (packages/plugin-api/src/index.ts).
 *
 * Kept self-contained so the plugin bundles cleanly without requiring
 * private monorepo packages while remaining 100% compatible with EdgeEver.
 */

export type PluginSettingValue = string | number | boolean;

export interface PluginCommand {
  id: string;
  title: string;
  listed?: boolean;
  menu?: boolean;
  run(): void | Promise<void>;
}

export interface PluginEditorSelection {
  noteId: string;
  from: number;
  to: number;
  empty: boolean;
  text: string;
  contentMarkdown: string;
}

export interface PluginEditorDocument {
  noteId: string;
  contentMarkdown: string;
  hasUnsavedChanges: boolean;
}

export interface PluginMarkdownEdit {
  from: number;
  to: number;
  text: string;
}

export interface PluginThemeState {
  appearance: "light" | "dark";
  activeThemeId?: string | null;
  applied?: boolean;
  tokens?: Record<string, string>;
}

export interface PluginPanelAction {
  id: string;
  label: string;
  variant?: "default" | "primary" | "ghost";
  disabled?: boolean;
  onClick?: () => void | Promise<void>;
}

export interface PluginPanelChrome {
  title?: string;
  subtitle?: string;
  actions?: PluginPanelAction[];
}

export interface PluginPanelShell {
  set(chrome: PluginPanelChrome): void;
}

export interface PluginPanelMountContext {
  shell?: PluginPanelShell;
  requestClose?: () => void;
  state?: Record<string, unknown>;
}

export interface PluginPanel {
  id: string;
  title: string;
  purpose: "workflow" | "dashboard" | "preview" | "onboarding";
  presentation?: "dialog" | "fullscreen";
  mount(container: HTMLElement, mountContext?: PluginPanelMountContext): void | (() => void);
}

export type PluginEventMap = {
  "settings.changed": { key: string };
  "theme.changed": PluginThemeState;
  "note.created": { note: { id: string } };
  "note.updated": { note: { id: string } };
  "note.deleted": { noteId: string };
};

export interface PluginContext {
  commands: {
    register(command: PluginCommand): () => void;
  };
  editor: {
    getSelection(): Promise<PluginEditorSelection | null>;
    getDocument(): Promise<PluginEditorDocument | null>;
    replaceSelection(contentMarkdown: string): Promise<void>;
    insertAtCursor(contentMarkdown: string): Promise<void>;
    editMarkdown(edits: PluginMarkdownEdit[]): Promise<PluginEditorDocument>;
    /**
     * Reserved hook for future EdgeEver API versions that may expose native
     * mark commands directly on `context.editor`.
     */
    setMark?: (markName: string, attrs?: Record<string, unknown>) => Promise<void>;
    unsetMark?: (markName: string) => Promise<void>;
  };
  ui: {
    showNotice(message: string): void;
    theme?: {
      get(): PluginThemeState | Promise<PluginThemeState>;
    };
    panels: {
      register(panel: PluginPanel): () => void;
      open(panelId: string, options?: Record<string, unknown>): void | Promise<void>;
    };
  };
  settings: {
    get(key: string): Promise<PluginSettingValue | null>;
    set(key: string, value: PluginSettingValue): Promise<void>;
    remove(key: string): Promise<void>;
  };
  storage: {
    get<T = unknown>(key: string): Promise<T | null>;
    set<T = unknown>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
  };
  events: {
    on<K extends keyof PluginEventMap>(
      event: K,
      handler: (payload: PluginEventMap[K]) => void,
    ): () => void;
  };
}

export interface EdgeEverPlugin {
  activate(context: PluginContext): void | (() => void) | Promise<void | (() => void)>;
  deactivate?(): void | Promise<void>;
}
