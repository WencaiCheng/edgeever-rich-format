/**
 * Resilient DOM selection probes for EdgeEver's ProseMirror rich-text editor.
 *
 * Detects whether the active browser selection sits inside a code block or
 * inside a single blockquote, using structural selectors that stay stable
 * across EdgeEver UI updates.
 */

export interface DomCodeBlockSelection {
  codeElement: HTMLElement;
  blockIndex: number;
  blockText: string;
  start: number;
  end: number;
  snippet: string;
}

/**
 * Finds all editable code block content elements inside the active ProseMirror
 * editor, deduplicating `<pre>` + `<code>` pairs so each code block appears once.
 */
export function findEditorCodeBlocks(root: ParentNode = document): HTMLElement[] {
  const editor = root.querySelector(".ProseMirror");
  if (!editor) return [];

  const seen = new Set<HTMLElement>();
  const result: HTMLElement[] = [];

  // EdgeEver renders code blocks via MermaidCodeBlock (`<pre class="edgeever-code-source"><code>...</code></pre>`)
  // or standard ProseMirror `<pre><code>...</code></pre>`.
  const candidates = editor.querySelectorAll<HTMLElement>(".edgeever-code-source, pre");
  for (const el of candidates) {
    // Skip nested <pre> if already covered by an outer .edgeever-code-source or <pre>
    const owner = el.closest<HTMLElement>(".edgeever-code-source") ?? el.closest<HTMLElement>("pre") ?? el;
    // Skip hidden front-matter/note-properties blocks or mermaid SVG preview wrappers
    if (owner.closest(".edgeever-mermaid-preview, [data-note-properties]")) continue;
    const codeInner = owner.querySelector<HTMLElement>(":scope > code") ?? owner;
    if (seen.has(codeInner)) continue;
    seen.add(codeInner);
    result.push(codeInner);
  }
  return result;
}

/**
 * Computes UTF-16 character offsets `[start, end)` of a DOM Range relative to
 * `container.textContent`, seamlessly crossing syntax-highlighting `<span>` children.
 */
export function computeOffsetsInContainer(
  container: HTMLElement,
  range: Range,
): { start: number; end: number } | null {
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

    if (end <= start) return null;
    return { start, end };
  } catch {
    return null;
  }
}

/**
 * Builds a DOM Range for UTF-16 character offsets `[start, end)` inside
 * `container` by walking text nodes (zero DOM mutation).
 */
export function createRangeForOffsets(
  container: HTMLElement,
  start: number,
  end: number,
): Range | null {
  if (typeof document === "undefined" || start < 0 || end <= start) return null;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let startNode: Text | null = null;
  let startNodeOffset = 0;
  let endNode: Text | null = null;
  let endNodeOffset = 0;

  let current = walker.nextNode() as Text | null;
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
    current = walker.nextNode() as Text | null;
  }

  if (!startNode || !endNode) return null;

  try {
    const range = document.createRange();
    range.setStart(startNode, startNodeOffset);
    range.setEnd(endNode, endNodeOffset);
    return range;
  } catch {
    return null;
  }
}

/**
 * Detects if the current browser selection is a non-empty text selection
 * strictly inside an editable ProseMirror code block.
 */
export function detectDomCodeBlockSelection(): DomCodeBlockSelection | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;

  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;

  const range = sel.getRangeAt(0);
  const ancestor = range.commonAncestorContainer;
  const el = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
  if (!el) return null;

  // Must be inside ProseMirror, not CodeMirror source editor
  if (el.closest(".cm-editor")) return null;
  const proseMirror = el.closest(".ProseMirror");
  if (!proseMirror) return null;

  const codeBlockHost = el.closest<HTMLElement>(".edgeever-code-source, pre");
  if (!codeBlockHost || !proseMirror.contains(codeBlockHost)) return null;

  const codeBlocks = findEditorCodeBlocks(document);
  const codeElement = codeBlockHost.querySelector<HTMLElement>(":scope > code") ?? codeBlockHost;
  const blockIndex = codeBlocks.indexOf(codeElement);
  if (blockIndex === -1) return null;

  const offsets = computeOffsetsInContainer(codeElement, range);
  if (!offsets) return null;

  const blockText = codeElement.textContent ?? "";
  const snippet = blockText.slice(offsets.start, offsets.end);
  if (!snippet) return null;

  return {
    codeElement,
    blockIndex,
    blockText,
    start: offsets.start,
    end: offsets.end,
    snippet,
  };
}

/**
 * Detects whether the current browser selection is strictly contained inside
 * a single `<blockquote>` within the active ProseMirror editor.
 */
export function isDomSelectionInsideSingleBlockquote(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;

  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;

  const range = sel.getRangeAt(0);
  const ancestor = range.commonAncestorContainer;
  const el = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
  if (!el) return false;

  const proseMirror = el.closest(".ProseMirror");
  if (!proseMirror) return false;

  const blockquote = el.closest("blockquote");
  return Boolean(blockquote && proseMirror.contains(blockquote));
}
