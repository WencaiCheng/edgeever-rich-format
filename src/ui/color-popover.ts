import type { FormatFeature } from "../core/feature-registry";
import { hexTokenToCss, normalizeHexToken } from "../core/palettes";
import type { FormatController } from "../host/format-controller";
import { getMessages } from "../i18n";

export interface OpenColorPopoverOptions {
  feature: FormatFeature;
  anchorRect: DOMRect;
  activeValue?: string | null;
  onSelect: (value: string) => void | Promise<void>;
  onClear: () => void | Promise<void>;
}

export class ColorPopoverManager {
  private popoverEl: HTMLDivElement | null = null;
  private openFeatureId: string | null = null;
  private cleanupListeners: (() => void) | null = null;

  constructor(private readonly controller: FormatController) {}

  isOpenFor(featureId: string): boolean {
    return this.popoverEl !== null && this.openFeatureId === featureId;
  }

  isOpen(): boolean {
    return this.popoverEl !== null;
  }

  containsTarget(target: EventTarget | null): boolean {
    return Boolean(this.popoverEl && target instanceof Node && this.popoverEl.contains(target));
  }

  close(): void {
    this.cleanupListeners?.();
    this.cleanupListeners = null;
    this.popoverEl?.remove();
    this.popoverEl = null;
    this.openFeatureId = null;
  }

  open(options: OpenColorPopoverOptions): void {
    if (typeof document === "undefined") return;

    const wasSame = this.isOpenFor(options.feature.id);
    this.close();
    if (wasSame) return;

    const messages = getMessages();
    const appearance = this.controller.store.getAppearance();
    const config = this.controller.store.getConfig();
    const { feature } = options;

    const popover = document.createElement("div");
    popover.className = "ee-rf-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", feature.getLabel(messages));
    popover.dataset.eeRfPopover = feature.id;

    // Prevent mousedown on non-input controls from stealing editor focus / collapsing selection.
    popover.addEventListener("mousedown", (event) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.closest("input"))) {
        return;
      }
      event.preventDefault();
    });

    const header = document.createElement("div");
    header.className = "ee-rf-popover-header";
    header.textContent = feature.getLabel(messages);
    popover.appendChild(header);

    // 1. Built-in presets
    if (feature.presets && feature.presets.length > 0) {
      const grid = document.createElement("div");
      grid.className = "ee-rf-swatch-grid";
      for (const preset of feature.presets) {
        const swatch = this.createSwatchButton({
          feature,
          value: preset.id,
          label: feature.getValueLabel(preset.id, messages),
          swatchColor: feature.resolveSwatchColor(preset.id, appearance),
          active: options.activeValue === preset.id,
          onSelect: async () => {
            this.close();
            await options.onSelect(preset.id);
          },
        });
        grid.appendChild(swatch);
      }
      popover.appendChild(grid);
    }

    // 2. Recent colors
    const recent = this.controller.store.getRecentValues(feature.id);
    if (recent.length > 0) {
      const recentLabel = document.createElement("div");
      recentLabel.className = "ee-rf-section-label";
      recentLabel.textContent = messages.recentColors;
      popover.appendChild(recentLabel);

      const recentGrid = document.createElement("div");
      recentGrid.className = "ee-rf-swatch-grid";
      for (const value of recent.slice(0, 5)) {
        const swatch = this.createSwatchButton({
          feature,
          value,
          label: feature.getValueLabel(value, messages),
          swatchColor: feature.resolveSwatchColor(value, appearance),
          active: options.activeValue === value,
          onSelect: async () => {
            this.close();
            await options.onSelect(value);
          },
        });
        recentGrid.appendChild(swatch);
      }
      popover.appendChild(recentGrid);
    }

    // 3. Custom palette from host settings
    if (config.customColors.length > 0) {
      const customLabel = document.createElement("div");
      customLabel.className = "ee-rf-section-label";
      customLabel.textContent = messages.customPalette;
      popover.appendChild(customLabel);

      const customGrid = document.createElement("div");
      customGrid.className = "ee-rf-swatch-grid";
      for (const hexToken of config.customColors) {
        const swatch = this.createSwatchButton({
          feature,
          value: hexToken,
          label: hexTokenToCss(hexToken).toUpperCase(),
          swatchColor: hexTokenToCss(hexToken),
          active: options.activeValue === hexToken,
          onSelect: async () => {
            this.close();
            await options.onSelect(hexToken);
          },
        });
        customGrid.appendChild(swatch);
      }
      popover.appendChild(customGrid);
    }

    // 4. Custom hex color picker
    const initialHex = normalizeHexToken(options.activeValue ?? "")
      ?? normalizeHexToken(feature.resolveSwatchColor(feature.getDefaultValue(config), appearance))
      ?? (feature.kind === "highlight" ? "fef08a" : "dc2626");

    const customRow = document.createElement("div");
    customRow.className = "ee-rf-custom-row";

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.className = "ee-rf-color-input";
    colorInput.value = hexTokenToCss(initialHex);
    colorInput.title = messages.customColor;

    const hexInput = document.createElement("input");
    hexInput.type = "text";
    hexInput.className = "ee-rf-hex-input";
    hexInput.value = hexTokenToCss(initialHex);
    hexInput.maxLength = 7;
    hexInput.placeholder = "#RRGGBB";
    hexInput.setAttribute("aria-label", messages.customColor);

    colorInput.addEventListener("input", () => {
      hexInput.value = colorInput.value;
    });
    hexInput.addEventListener("input", () => {
      const norm = normalizeHexToken(hexInput.value);
      if (norm) {
        colorInput.value = hexTokenToCss(norm);
      }
    });

    const applyCustom = async () => {
      const norm = normalizeHexToken(hexInput.value) ?? normalizeHexToken(colorInput.value);
      if (!norm) return;
      this.close();
      await options.onSelect(norm);
    };

    hexInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void applyCustom();
      }
    });

    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "ee-rf-apply-btn";
    applyBtn.textContent = messages.applyCustomColor;
    applyBtn.addEventListener("click", () => {
      void applyCustom();
    });

    customRow.append(colorInput, hexInput, applyBtn);
    popover.appendChild(customRow);

    // 5. Clear feature button
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "ee-rf-clear-btn";
    clearBtn.textContent = feature.getClearLabel(messages);
    clearBtn.addEventListener("click", async () => {
      this.close();
      await options.onClear();
    });
    popover.appendChild(clearBtn);

    document.body.appendChild(popover);
    this.positionPopover(popover, options.anchorRect);

    this.popoverEl = popover;
    this.openFeatureId = feature.id;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && popover.contains(target)) return;
      this.close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.close();
      }
    };
    const onScroll = () => {
      this.close();
    };

    // Defer outside-click listener one tick so the trigger click does not immediately close it.
    const timer = window.setTimeout(() => {
      document.addEventListener("mousedown", onPointerDown, true);
      document.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("resize", onScroll);
    }, 0);

    this.cleanupListeners = () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onScroll);
    };
  }

  private createSwatchButton(params: {
    feature: FormatFeature;
    value: string;
    label: string;
    swatchColor: string;
    active: boolean;
    onSelect: () => void | Promise<void>;
  }): HTMLButtonElement {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ee-rf-swatch";
    btn.title = params.label;
    btn.setAttribute("aria-label", params.label);
    btn.dataset.active = params.active ? "true" : "false";

    if (params.feature.kind === "color") {
      const letter = document.createElement("span");
      letter.className = "ee-rf-swatch-text-preview";
      letter.textContent = "A";
      letter.style.color = params.swatchColor;
      btn.appendChild(letter);
    } else {
      btn.style.backgroundColor = params.swatchColor;
    }

    btn.addEventListener("click", () => {
      void params.onSelect();
    });
    return btn;
  }

  private positionPopover(popover: HTMLDivElement, anchor: DOMRect): void {
    const margin = 8;
    const width = popover.offsetWidth || 256;
    const height = popover.offsetHeight || 220;

    let left = anchor.left;
    let top = anchor.bottom + 6;

    if (left + width > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - width - margin);
    }
    if (left < margin) left = margin;

    if (top + height > window.innerHeight - margin) {
      const above = anchor.top - height - 6;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }
}
