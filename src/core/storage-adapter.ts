import type { FormatPatch } from "./format-codec";
import {
  inspectSelectionFormats,
  stripAllFormatsInMarkdown,
  transformMarkdownSelection,
  type SelectionFormatInspection,
} from "./markdown-transformer";
import { isDomSelectionInsideSingleBlockquote } from "../host/dom-selection";
import type { PluginContext, PluginEditorSelection } from "../types/edgeever-api";

export type ApplyFormatOutcome =
  | {
      status: "applied";
      changed: boolean;
      selection: PluginEditorSelection;
      noteId: string;
      beforeMarkdown?: string;
      afterMarkdown?: string;
    }
  | { status: "empty-selection" }
  | { status: "no-editor" };

export type StripDocumentOutcome =
  | {
      status: "stripped";
      count: number;
      noteId: string;
      beforeMarkdown: string;
      afterMarkdown: string;
    }
  | { status: "unchanged"; noteId: string }
  | { status: "no-editor" };

/**
 * Storage & editor backend abstraction.
 *
 * Isolates HOW formats are written into EdgeEver so that:
 * - Today (EdgeEver Plugin API v2): `MarkdownFragmentBackend` uses official
 *   `context.editor.getSelection / replaceSelection / getDocument / editMarkdown`.
 * - Future EdgeEver updates: if EdgeEver introduces native TipTap TextStyle /
 *   Highlight mark APIs on `context.editor`, a new backend can be added here
 *   without touching any UI, feature module, or command logic.
 */
export interface EditorFormatBackend {
  readonly id: string;
  getSelection(): Promise<PluginEditorSelection | null>;
  getDocumentMarkdown(): Promise<{ noteId: string; contentMarkdown: string } | null>;
  inspectSelection(): Promise<SelectionFormatInspection>;
  applyPatch(patch: FormatPatch | null): Promise<ApplyFormatOutcome>;
  stripDocumentFormats(): Promise<StripDocumentOutcome>;
  restoreDocumentMarkdown(
    noteId: string,
    expectedCurrentMarkdown: string,
    targetMarkdown: string,
  ): Promise<boolean>;
}

export class MarkdownFragmentBackend implements EditorFormatBackend {
  readonly id = "markdown-fragment-v1";

  constructor(private readonly context: PluginContext) {}

  async getSelection(): Promise<PluginEditorSelection | null> {
    try {
      return await this.context.editor.getSelection();
    } catch {
      return null;
    }
  }

  async getDocumentMarkdown(): Promise<{ noteId: string; contentMarkdown: string } | null> {
    try {
      const doc = await this.context.editor.getDocument();
      if (!doc) return null;
      return { noteId: doc.noteId, contentMarkdown: doc.contentMarkdown };
    } catch {
      return null;
    }
  }

  async inspectSelection(): Promise<SelectionFormatInspection> {
    const selection = await this.getSelection();
    if (!selection || selection.empty) {
      return { hasFormattedSpans: false, activeValues: {}, payloads: [] };
    }
    const source = selection.contentMarkdown || selection.text;
    return inspectSelectionFormats(source);
  }

  async applyPatch(patch: FormatPatch | null): Promise<ApplyFormatOutcome> {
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
      afterMarkdown: afterDoc?.contentMarkdown,
    };
  }

  async stripDocumentFormats(): Promise<StripDocumentOutcome> {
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
        text: markdown,
      },
    ]);
    return {
      status: "stripped",
      count: strippedCount,
      noteId: doc.noteId,
      beforeMarkdown: doc.contentMarkdown,
      afterMarkdown: markdown,
    };
  }

  async restoreDocumentMarkdown(
    noteId: string,
    expectedCurrentMarkdown: string,
    targetMarkdown: string,
  ): Promise<boolean> {
    const doc = await this.getDocumentMarkdown();
    if (!doc || doc.noteId !== noteId) return false;
    if (doc.contentMarkdown !== expectedCurrentMarkdown) return false;
    if (doc.contentMarkdown === targetMarkdown) return true;

    await this.context.editor.editMarkdown([
      {
        from: 0,
        to: doc.contentMarkdown.length,
        text: targetMarkdown,
      },
    ]);
    return true;
  }
}

/**
 * Capability detector that selects the best available editor backend.
 * Currently returns `MarkdownFragmentBackend`, and preserves an explicit
 * extension point for future EdgeEver native mark APIs.
 */
export function resolveEditorFormatBackend(context: PluginContext): EditorFormatBackend {
  return new MarkdownFragmentBackend(context);
}
