import type { FormatPayload } from "../core/format-codec";
import { hexTokenToCss, normalizeHexToken } from "../core/palettes";
import type { FormatController } from "../host/format-controller";
import { getMessages } from "../i18n";
import type { PluginContext, PluginPanelMountContext } from "../types/edgeever-api";

export const FORMAT_PANEL_ID = "rich-format-studio";

/**
 * Registers an official EdgeEver workflow panel (`context.ui.panels.register`).
 *
 * Uses EdgeEver's official `shell.set(...)` API, so this panel works reliably
 * across all future EdgeEver UI updates regardless of toolbar DOM changes.
 */
export function registerFormatStudioPanel(
  context: PluginContext,
  controller: FormatController,
): () => void {
  const messages = getMessages();

  return context.ui.panels.register({
    id: FORMAT_PANEL_ID,
    title: messages.pluginTitle,
    purpose: "workflow",
    presentation: "dialog",
    mount(container: HTMLElement, mountContext?: PluginPanelMountContext) {
      const m = getMessages();
      const codeBlockSnap = controller.codeBlockEngine?.detectSelection() ?? null;
      mountContext?.shell?.set({
        title: m.pluginTitle,
        subtitle: m.panelSubtitle,
      });

      const draft: FormatPayload = {};
      const config = controller.store.getConfig();
      for (const feature of controller.registry.list()) {
        const last = controller.store.getLastValue(feature.id, feature.getDefaultValue(config));
        if (last) draft[feature.paramKey] = last;
      }

      const root = document.createElement("div");
      root.className = "ee-rf-panel";

      // 1. Live Preview Card
      const previewCard = document.createElement("div");
      previewCard.className = "ee-rf-panel-card";
      const previewTitle = document.createElement("div");
      previewTitle.className = "ee-rf-panel-card-title";
      previewTitle.textContent = m.panelPreviewTitle;

      const previewBox = document.createElement("div");
      previewBox.className = "ee-rf-preview-box";
      const previewSpan = document.createElement("span");
      previewSpan.textContent = m.panelPreviewSample;
      previewBox.appendChild(previewSpan);

      const updatePreview = () => {
        const appearance = controller.store.getAppearance();
        const highlightStyle = controller.store.getConfig().highlightStyle;
        const cssChunks: string[] = [];

        for (const feature of controller.registry.list()) {
          const val = draft[feature.paramKey];
          if (!val) continue;
          const decls = feature.toCssDeclarations(val, { appearance, highlightStyle });
          for (const decl of decls) {
            cssChunks.push(decl.replace(/\s*!important\s*$/, ""));
          }
        }
        previewSpan.setAttribute("style", cssChunks.join("; "));
      };

      const actionsRow = document.createElement("div");
      actionsRow.className = "ee-rf-panel-actions";

      const applyCombinedBtn = document.createElement("button");
      applyCombinedBtn.type = "button";
      applyCombinedBtn.className = "ee-rf-panel-btn ee-rf-panel-btn-primary";
      applyCombinedBtn.textContent = m.panelApplyToSelection;
      applyCombinedBtn.addEventListener("click", async () => {
        const ok = await controller.applyCombinedPatch(draft, {
          codeBlockSelection: codeBlockSnap,
        });
        if (ok) {
          mountContext?.requestClose?.();
        }
      });

      const clearSelBtn = document.createElement("button");
      clearSelBtn.type = "button";
      clearSelBtn.className = "ee-rf-panel-btn";
      clearSelBtn.textContent = m.clearAllStyles;
      clearSelBtn.addEventListener("click", async () => {
        const ok = await controller.clearAllSelectionFormats({
          codeBlockSelection: codeBlockSnap,
        });
        if (ok) {
          mountContext?.requestClose?.();
        }
      });

      const stripNoteBtn = document.createElement("button");
      stripNoteBtn.type = "button";
      stripNoteBtn.className = "ee-rf-panel-btn";
      stripNoteBtn.textContent = m.panelClearNoteStyles;
      stripNoteBtn.addEventListener("click", async () => {
        await controller.stripCurrentNoteFormats();
      });

      actionsRow.append(applyCombinedBtn, clearSelBtn, stripNoteBtn);
      previewCard.append(previewTitle, previewBox, actionsRow);
      root.appendChild(previewCard);

      // 2. Feature pickers (dynamically generated from FormatFeatureRegistry!)
      const appearance = controller.store.getAppearance();
      for (const feature of controller.registry.list()) {
        if (!feature.presets) continue;
        const card = document.createElement("div");
        card.className = "ee-rf-panel-card";

        const title = document.createElement("div");
        title.className = "ee-rf-panel-card-title";
        title.textContent = feature.getLabel(m);
        card.appendChild(title);

        const grid = document.createElement("div");
        grid.className = "ee-rf-swatch-grid";
        grid.style.gridTemplateColumns = "repeat(10, 1fr)";

        const swatchButtons: Array<{ value: string; btn: HTMLButtonElement }> = [];
        const syncActive = () => {
          for (const item of swatchButtons) {
            item.btn.dataset.active = draft[feature.paramKey] === item.value ? "true" : "false";
          }
          updatePreview();
        };

        for (const preset of feature.presets) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ee-rf-swatch";
          btn.title = feature.getValueLabel(preset.id, m);
          const color = feature.resolveSwatchColor(preset.id, appearance);
          if (feature.kind === "color") {
            const letter = document.createElement("span");
            letter.className = "ee-rf-swatch-text-preview";
            letter.textContent = "A";
            letter.style.color = color;
            btn.appendChild(letter);
          } else {
            btn.style.backgroundColor = color;
          }
          btn.addEventListener("click", () => {
            if (draft[feature.paramKey] === preset.id) {
              delete draft[feature.paramKey];
            } else {
              draft[feature.paramKey] = preset.id;
            }
            syncActive();
          });
          swatchButtons.push({ value: preset.id, btn });
          grid.appendChild(btn);
        }

        const customRow = document.createElement("div");
        customRow.className = "ee-rf-custom-row";

        const colorPicker = document.createElement("input");
        colorPicker.type = "color";
        colorPicker.className = "ee-rf-color-input";
        const defaultHex = normalizeHexToken(feature.resolveSwatchColor(draft[feature.paramKey] ?? "", appearance))
          ?? (feature.kind === "highlight" ? "fef08a" : "dc2626");
        colorPicker.value = hexTokenToCss(defaultHex);

        const hexInput = document.createElement("input");
        hexInput.type = "text";
        hexInput.className = "ee-rf-hex-input";
        hexInput.value = colorPicker.value;
        hexInput.maxLength = 7;

        const useCustom = () => {
          const norm = normalizeHexToken(hexInput.value) ?? normalizeHexToken(colorPicker.value);
          if (!norm) return;
          draft[feature.paramKey] = norm;
          syncActive();
        };

        colorPicker.addEventListener("input", () => {
          hexInput.value = colorPicker.value;
          useCustom();
        });
        hexInput.addEventListener("change", useCustom);

        const clearFeatureBtn = document.createElement("button");
        clearFeatureBtn.type = "button";
        clearFeatureBtn.className = "ee-rf-panel-btn";
        clearFeatureBtn.style.height = "28px";
        clearFeatureBtn.style.fontSize = "12px";
        clearFeatureBtn.textContent = feature.getClearLabel(m);
        clearFeatureBtn.addEventListener("click", () => {
          delete draft[feature.paramKey];
          syncActive();
        });

        customRow.append(colorPicker, hexInput, clearFeatureBtn);
        card.append(grid, customRow);
        root.appendChild(card);
        syncActive();
      }

      // 3. Extensibility info & compatibility note
      const infoCard = document.createElement("div");
      infoCard.className = "ee-rf-panel-card";
      const infoTitle = document.createElement("div");
      infoTitle.className = "ee-rf-panel-card-title";
      infoTitle.textContent = m.panelFeaturesTitle;

      const chipList = document.createElement("div");
      chipList.className = "ee-rf-feature-list";
      for (const feature of controller.registry.list()) {
        const chip = document.createElement("span");
        chip.className = "ee-rf-feature-chip";
        chip.textContent = `${feature.getLabel(m)} (${feature.paramKey})`;
        chipList.appendChild(chip);
      }

      const hint = document.createElement("p");
      hint.className = "ee-rf-hint";
      hint.style.marginTop = "10px";
      hint.textContent = m.panelFormatSyntaxHint;

      infoCard.append(infoTitle, chipList, hint);
      root.appendChild(infoCard);

      container.replaceChildren(root);
      updatePreview();

      const unsubscribe = controller.store.subscribe(updatePreview);
      return () => {
        unsubscribe();
      };
    },
  });
}
