import type { CodeBlockFormatSpan } from "./code-block-engine";

export interface MarkdownHistorySnapshot {
  beforeMarkdown: string;
  afterMarkdown: string;
}

export interface CodeBlockHistorySnapshot {
  beforeSpans: CodeBlockFormatSpan[];
  afterSpans: CodeBlockFormatSpan[];
}

export interface FormatHistoryEntry {
  noteId: string;
  timestamp: number;
  markdown?: MarkdownHistorySnapshot;
  codeBlock?: CodeBlockHistorySnapshot;
}

interface NoteHistoryStack {
  undo: FormatHistoryEntry[];
  redo: FormatHistoryEntry[];
  /** True when the user performed a manual edit after the latest plugin action. */
  supersededByManualEdit: boolean;
}

const MAX_HISTORY_PER_NOTE = 50;

function cloneSpans(spans: readonly CodeBlockFormatSpan[]): CodeBlockFormatSpan[] {
  return spans.map((span) => ({
    ...span,
    payload: { ...span.payload },
  }));
}

function cloneEntry(entry: FormatHistoryEntry): FormatHistoryEntry {
  return {
    noteId: entry.noteId,
    timestamp: entry.timestamp,
    ...(entry.markdown ? { markdown: { ...entry.markdown } } : {}),
    ...(entry.codeBlock
      ? {
          codeBlock: {
            beforeSpans: cloneSpans(entry.codeBlock.beforeSpans),
            afterSpans: cloneSpans(entry.codeBlock.afterSpans),
          },
        }
      : {}),
  };
}

/**
 * Per-note Undo / Redo history manager for all plugin formatting operations
 * (normal paragraphs, blockquotes, lists, inline code, code blocks, and
 * whole-note style stripping).
 *
 * Designed to cooperate cleanly with EdgeEver's native ProseMirror undo stack:
 * - While the latest action in a note came from this plugin, Cmd/Ctrl+Z undoes
 *   the plugin's color/highlight operation step-by-step and Cmd+Shift+Z / Ctrl+Y
 *   redoes it.
 * - As soon as the user performs any manual text edit (typing, paste, delete),
 *   `markManualEdit` suspends shortcut interception so native ProseMirror undo
 *   handles the user's typing without interference.
 */
export class FormatHistoryManager {
  private readonly stacks = new Map<string, NoteHistoryStack>();
  private activeNoteId: string | null = null;
  private internalMutationDepth = 0;

  setActiveNoteId(noteId: string | null): void {
    this.activeNoteId = noteId;
  }

  getActiveNoteId(): string | null {
    return this.activeNoteId;
  }

  isInternalMutation(): boolean {
    return this.internalMutationDepth > 0;
  }

  async runInternalMutation<T>(fn: () => Promise<T>): Promise<T> {
    this.internalMutationDepth += 1;
    try {
      return await fn();
    } finally {
      this.internalMutationDepth = Math.max(0, this.internalMutationDepth - 1);
    }
  }

  push(entry: FormatHistoryEntry): void {
    if (!entry.markdown && !entry.codeBlock) return;
    this.activeNoteId = entry.noteId;
    const stack = this.getOrCreateStack(entry.noteId);
    stack.undo.push(cloneEntry(entry));
    if (stack.undo.length > MAX_HISTORY_PER_NOTE) {
      stack.undo.shift();
    }
    stack.redo = [];
    stack.supersededByManualEdit = false;
  }

  /**
   * Called when the user performs a manual edit (typing, delete, paste, drop)
   * inside the editor. Suspends shortcut interception so native undo takes over.
   */
  markManualEdit(noteId?: string | null): void {
    if (this.internalMutationDepth > 0) return;
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId) return;
    const stack = this.stacks.get(targetId);
    if (!stack) return;
    stack.supersededByManualEdit = true;
    stack.redo = [];
  }

  canUndoShortcut(noteId?: string | null): boolean {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId) return false;
    const stack = this.stacks.get(targetId);
    return Boolean(stack && !stack.supersededByManualEdit && stack.undo.length > 0);
  }

  canRedoShortcut(noteId?: string | null): boolean {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId) return false;
    const stack = this.stacks.get(targetId);
    return Boolean(stack && !stack.supersededByManualEdit && stack.redo.length > 0);
  }

  peekUndo(noteId?: string | null): FormatHistoryEntry | null {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId) return null;
    const stack = this.stacks.get(targetId);
    if (!stack || stack.undo.length === 0) return null;
    return stack.undo[stack.undo.length - 1];
  }

  peekRedo(noteId?: string | null): FormatHistoryEntry | null {
    const targetId = noteId ?? this.activeNoteId;
    if (!targetId) return null;
    const stack = this.stacks.get(targetId);
    if (!stack || stack.redo.length === 0) return null;
    return stack.redo[stack.redo.length - 1];
  }

  commitUndoPop(noteId: string): FormatHistoryEntry | null {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.undo.length === 0) return null;
    const entry = stack.undo.pop()!;
    stack.redo.push(entry);
    stack.supersededByManualEdit = false;
    return entry;
  }

  commitRedoPop(noteId: string): FormatHistoryEntry | null {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.redo.length === 0) return null;
    const entry = stack.redo.pop()!;
    stack.undo.push(entry);
    stack.supersededByManualEdit = false;
    return entry;
  }

  discardTopUndo(noteId: string): void {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.undo.length === 0) return;
    stack.undo.pop();
  }

  discardTopRedo(noteId: string): void {
    const stack = this.stacks.get(noteId);
    if (!stack || stack.redo.length === 0) return;
    stack.redo.pop();
  }

  clearNote(noteId: string): void {
    this.stacks.delete(noteId);
    if (this.activeNoteId === noteId) {
      this.activeNoteId = null;
    }
  }

  clearAll(): void {
    this.stacks.clear();
    this.activeNoteId = null;
  }

  private getOrCreateStack(noteId: string): NoteHistoryStack {
    let stack = this.stacks.get(noteId);
    if (!stack) {
      stack = { undo: [], redo: [], supersededByManualEdit: false };
      this.stacks.set(noteId, stack);
    }
    return stack;
  }
}
