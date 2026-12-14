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
  | { status: "applied"; changed: boolean; selection: PluginEditorSelection }
  | { status: "empty-selection" }
  | { status: "no-editor" };

export type StripDocumentOutcome =
  | { status: "stripped"; count: number }
  | { status: "unchanged" }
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
  inspectSelection(): Promise<SelectionFormatInspection>;
  applyPatch(patch: FormatPatch | null): Promise<ApplyFormatOutcome>;
  stripDocumentFormats(): Promise<StripDocumentOutcome>;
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

    const source = selection.contentMarkdown || selection.text;
    const insideBlockquote = isDomSelectionInsideSingleBlockquote();
    const nextMarkdown = transformMarkdownSelection(source, patch, { insideBlockquote });
    if (nextMarkdown === source) {
      return { status: "applied", changed: false, selection };
    }

    await this.context.editor.replaceSelection(nextMarkdown);
    return { status: "applied", changed: true, selection };
  }

  async stripDocumentFormats(): Promise<StripDocumentOutcome> {
    const doc = await this.context.editor.getDocument().catch(() => null);
    if (!doc) {
      return { status: "no-editor" };
    }

    const { markdown, strippedCount } = stripAllFormatsInMarkdown(doc.contentMarkdown);
    if (strippedCount === 0 || markdown === doc.contentMarkdown) {
      return { status: "unchanged" };
    }

    await this.context.editor.editMarkdown([
      {
        from: 0,
        to: doc.contentMarkdown.length,
        text: markdown,
      },
    ]);
    return { status: "stripped", count: strippedCount };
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
