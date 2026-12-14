import type { FormatController } from "../host/format-controller";
import { getMessages } from "../i18n";
import type { ColorPopoverManager } from "./color-popover";
import {
  createChevronDownIcon,
  createClearFormatIcon,
  createFontColorIcon,
  createHighlightIcon,
} from "./icons";

export interface FormatControlsHandle {
  element: HTMLElement;
  syncIndicators: () => void;
}

/**
 * Builds the shared formatting controls group (Font Color, Highlight Color,
 * and any future color/highlight FormatFeatures, plus Clear Styles).
 *
 * Used by both the Editor Toolbar injector and the Selection Floating Bar.
 */
export function createFormatControlsGroup(
  controller: FormatController,
  popover: ColorPopoverManager,
  options?: { includeDivider?: boolean },
): FormatControlsHandle {
  const messages = getMessages();
  const group = document.createElement("div");
  group.className = "ee-rf-toolbar-group";
  group.dataset.eeRfControls = "true";

  // Prevent mousedown from collapsing the active TipTap selection.
  group.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });

  if (options?.includeDivider) {
    const divider = document.createElement("span");
    divider.className = "ee-rf-toolbar-divider";
    divider.setAttribute("aria-hidden", "true");
    group.appendChild(divider);
  }

  const indicatorUpdaters: Array<() => void> = [];

  for (const feature of controller.registry.list()) {
    if (feature.kind !== "color" && feature.kind !== "highlight") continue;

    const split = document.createElement("div");
    split.className = "ee-rf-split-btn";

    const getIndicatorHex = () => {
      const appearance = controller.store.getAppearance();
      const fallback = feature.getDefaultValue(controller.store.getConfig());
      const value = controller.store.getLastValue(feature.id, fallback);
      return feature.resolveSwatchColor(value, appearance);
    };

    const iconHandle = feature.kind === "color"
      ? createFontColorIcon(getIndicatorHex())
      : createHighlightIcon(getIndicatorHex());

    indicatorUpdaters.push(() => {
      iconHandle.setIndicatorColor(getIndicatorHex());
    });

    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "ee-rf-btn ee-rf-btn-main";
    mainBtn.title = feature.getLabel(messages);
    mainBtn.setAttribute("aria-label", feature.getLabel(messages));
    mainBtn.appendChild(iconHandle.svg);
    mainBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      popover.close();
      void controller.applyQuickFeature(feature.id);
    });

    const caretBtn = document.createElement("button");
    caretBtn.type = "button";
    caretBtn.className = "ee-rf-btn ee-rf-btn-caret";
    caretBtn.title = `${feature.getLabel(messages)} ▾`;
    caretBtn.setAttribute("aria-label", `${feature.getLabel(messages)} palette`);
    caretBtn.appendChild(createChevronDownIcon());
    caretBtn.addEventListener("click", async (event) => {
      event.stopPropagation();
      const codeBlockSnap = controller.codeBlockEngine?.detectSelection() ?? null;
      const activeValues = await controller.inspectActiveSelection(codeBlockSnap);
      popover.open({
        feature,
        anchorRect: split.getBoundingClientRect(),
        activeValue: activeValues[feature.paramKey] ?? null,
        onSelect: async (value) => {
          await controller.applyFeatureValue(feature.id, value, {
            codeBlockSelection: codeBlockSnap,
          });
        },
        onClear: async () => {
          await controller.clearFeature(feature.id, {
            codeBlockSelection: codeBlockSnap,
          });
        },
      });
    });

    split.append(mainBtn, caretBtn);
    group.appendChild(split);
  }

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "ee-rf-btn ee-rf-btn-square";
  clearBtn.title = messages.clearAllStyles;
  clearBtn.setAttribute("aria-label", messages.clearAllStyles);
  clearBtn.appendChild(createClearFormatIcon());
  clearBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    popover.close();
    void controller.clearAllSelectionFormats();
  });
  group.appendChild(clearBtn);

  return {
    element: group,
    syncIndicators: () => {
      for (const update of indicatorUpdaters) update();
    },
  };
}
