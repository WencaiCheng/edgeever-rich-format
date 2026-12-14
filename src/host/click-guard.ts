import { isFormatHref } from "../core/format-codec";

/**
 * Future-proof click guard for `#eefmt?...` format spans.
 *
 * EdgeEver's current heading-anchor handler already prevents opening `#...`
 * links in a new tab. Keeping our own lightweight click guard guarantees
 * format spans never navigate or open popups even if a future EdgeEver
 * release changes how anchor clicks are handled.
 */
export function installFormatLinkClickGuard(): () => void {
  if (typeof document === "undefined") return () => undefined;

  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>("a[href]")
      : null;
    if (!target) return;

    const href = target.getAttribute("href");
    if (!isFormatHref(href)) return;

    // Prevent browser hash navigation or external link opening while keeping
    // caret placement (handled on mousedown) intact.
    event.preventDefault();
  };

  document.addEventListener("click", onClick, true);
  return () => {
    document.removeEventListener("click", onClick, true);
  };
}
