const SVG_NS = "http://www.w3.org/2000/svg";

function createSvg(viewBox = "0 0 24 24", size = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  return svg;
}

function addPath(svg: SVGSVGElement, d: string, attrs?: Record<string, string>) {
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) path.setAttribute(k, v);
  }
  svg.appendChild(path);
  return path;
}

/** Font Color icon: classic "A" glyph with a live color indicator bar underneath. */
export function createFontColorIcon(indicatorColor: string): {
  svg: SVGSVGElement;
  setIndicatorColor: (color: string) => void;
} {
  const svg = createSvg("0 0 24 24", 16);
  addPath(svg, "M6 16L12 4l6 12");
  addPath(svg, "M8.3 12h7.4");

  const bar = document.createElementNS(SVG_NS, "rect");
  bar.setAttribute("x", "3.5");
  bar.setAttribute("y", "19");
  bar.setAttribute("width", "17");
  bar.setAttribute("height", "3.2");
  bar.setAttribute("rx", "1.2");
  bar.setAttribute("stroke", "none");
  bar.setAttribute("fill", indicatorColor);
  svg.appendChild(bar);

  return {
    svg,
    setIndicatorColor: (color: string) => {
      bar.setAttribute("fill", color);
    },
  };
}

/** Text Highlight icon: highlighter marker with a live highlight bar underneath. */
export function createHighlightIcon(indicatorColor: string): {
  svg: SVGSVGElement;
  setIndicatorColor: (color: string) => void;
} {
  const svg = createSvg("0 0 24 24", 16);
  addPath(svg, "M9 11l-5 5v2h2l5-5");
  addPath(svg, "M20 5l-5-2-7 7 5 5 7-7z");

  const bar = document.createElementNS(SVG_NS, "rect");
  bar.setAttribute("x", "3.5");
  bar.setAttribute("y", "19");
  bar.setAttribute("width", "17");
  bar.setAttribute("height", "3.2");
  bar.setAttribute("rx", "1.2");
  bar.setAttribute("stroke", "rgba(15, 23, 42, 0.18)");
  bar.setAttribute("stroke-width", "0.6");
  bar.setAttribute("fill", indicatorColor);
  svg.appendChild(bar);

  return {
    svg,
    setIndicatorColor: (color: string) => {
      bar.setAttribute("fill", color);
    },
  };
}

export function createClearFormatIcon(): SVGSVGElement {
  const svg = createSvg("0 0 24 24", 15);
  addPath(svg, "M4 7V4h16v3");
  addPath(svg, "M12 4l-3 16");
  addPath(svg, "M3 20l18-14");
  return svg;
}

export function createChevronDownIcon(): SVGSVGElement {
  const svg = createSvg("0 0 24 24", 12);
  addPath(svg, "M6 9l6 6 6-6");
  return svg;
}
