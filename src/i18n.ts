export type SupportedLocale = "zh-CN" | "en-US";

export interface Messages {
  pluginTitle: string;
  fontColor: string;
  highlightColor: string;
  clearFormat: string;
  clearFontColor: string;
  clearHighlight: string;
  clearAllStyles: string;
  customColor: string;
  recentColors: string;
  presetColors: string;
  customPalette: string;
  applyCustomColor: string;
  openPalettePanel: string;
  quickFontColorCmd: string;
  quickHighlightCmd: string;
  clearSelectionStyleCmd: string;
  stripNoteStylesCmd: string;
  undoFormatCmd: string;
  redoFormatCmd: string;
  nothingToUndo: string;
  nothingToRedo: string;
  selectTextFirst: string;
  appliedFontColor: string;
  appliedHighlightColor: string;
  clearedSelectionStyles: string;
  noStyledTextInSelection: string;
  noteStylesCleared: (count: number) => string;
  noStyledTextInNote: string;
  sourceModeHint: string;
  panelSubtitle: string;
  panelPreviewTitle: string;
  panelPreviewSample: string;
  panelApplyToSelection: string;
  panelClearNoteStyles: string;
  panelFeaturesTitle: string;
  panelFormatSyntaxHint: string;
  colorNames: Record<string, string>;
  highlightNames: Record<string, string>;
}

const ZH_CN: Messages = {
  pluginTitle: "富文本样式增强",
  fontColor: "字体颜色",
  highlightColor: "文本突出显示",
  clearFormat: "清除样式",
  clearFontColor: "恢复默认字体颜色",
  clearHighlight: "取消突出显示",
  clearAllStyles: "清除选中文本的全部样式",
  customColor: "自定义颜色",
  recentColors: "最近使用",
  presetColors: "预设颜色",
  customPalette: "自定义色板",
  applyCustomColor: "应用自定义色",
  openPalettePanel: "打开富文本样式面板",
  quickFontColorCmd: "快速应用字体颜色",
  quickHighlightCmd: "快速应用文本高亮",
  clearSelectionStyleCmd: "清除选中文本颜色与高亮",
  stripNoteStylesCmd: "清除当前笔记全部颜色与高亮",
  undoFormatCmd: "撤销上一次字体颜色/高亮操作",
  redoFormatCmd: "重做字体颜色/高亮操作",
  nothingToUndo: "没有可撤销的字体颜色或高亮操作。",
  nothingToRedo: "没有可重做的字体颜色或高亮操作。",
  selectTextFirst: "请先在笔记中选中需要设置样式的文本。",
  appliedFontColor: "已应用字体颜色",
  appliedHighlightColor: "已应用文本突出显示",
  clearedSelectionStyles: "已清除选中文本样式",
  noStyledTextInSelection: "选中区域内没有可清除的样式。",
  noteStylesCleared: (count) => `已清除当前笔记中的 ${count} 处颜色/高亮样式。`,
  noStyledTextInNote: "当前笔记中没有由样式插件创建的格式。",
  sourceModeHint: "Markdown 源码模式请先切换至富文本模式，或使用样式面板处理。",
  panelSubtitle: "更改字体颜色、文本突出显示，并支持后续扩展更多行内样式",
  panelPreviewTitle: "实时样式预览",
  panelPreviewSample: "这是选中文本在亮色与暗色模式下的实时样式预览效果。",
  panelApplyToSelection: "应用组合样式到选区",
  panelClearNoteStyles: "一键清除当前笔记全部样式",
  panelFeaturesTitle: "已加载的样式特性模块",
  panelFormatSyntaxHint: "采用标准 Markdown 兼容语法保存，可随云同步与导出无损保留，兼容 EdgeEver 版本更新。",
  colorNames: {
    red: "红色",
    orange: "橙色",
    amber: "琥珀色",
    green: "绿色",
    teal: "青色",
    blue: "蓝色",
    indigo: "靛蓝色",
    purple: "紫色",
    pink: "粉色",
    gray: "灰色",
  },
  highlightNames: {
    yellow: "明黄",
    amber: "暖橙",
    red: "浅红",
    pink: "浅粉",
    purple: "浅紫",
    blue: "浅蓝",
    cyan: "浅青",
    green: "浅绿",
    lime: "嫩绿",
    gray: "浅灰",
  },
};

const EN_US: Messages = {
  pluginTitle: "Rich Text Format",
  fontColor: "Font color",
  highlightColor: "Text highlight",
  clearFormat: "Clear styles",
  clearFontColor: "Reset font color",
  clearHighlight: "Remove highlight",
  clearAllStyles: "Clear all styles on selection",
  customColor: "Custom color",
  recentColors: "Recent",
  presetColors: "Presets",
  customPalette: "Custom palette",
  applyCustomColor: "Apply custom",
  openPalettePanel: "Open Rich Text Format Panel",
  quickFontColorCmd: "Apply Quick Font Color",
  quickHighlightCmd: "Apply Quick Text Highlight",
  clearSelectionStyleCmd: "Clear Font & Highlight Colors on Selection",
  stripNoteStylesCmd: "Strip All Color & Highlight Styles in Current Note",
  undoFormatCmd: "Undo Last Font Color / Highlight Change",
  redoFormatCmd: "Redo Font Color / Highlight Change",
  nothingToUndo: "Nothing to undo for text color or highlight.",
  nothingToRedo: "Nothing to redo for text color or highlight.",
  selectTextFirst: "Select some text in the active note first.",
  appliedFontColor: "Font color applied",
  appliedHighlightColor: "Text highlight applied",
  clearedSelectionStyles: "Cleared styles on selection",
  noStyledTextInSelection: "No formatted text found in selection.",
  noteStylesCleared: (count) => `Cleared ${count} formatted span(s) in the current note.`,
  noStyledTextInNote: "No plugin-formatted text found in the current note.",
  sourceModeHint: "Switch to Rich Text mode or use the format panel in Markdown source mode.",
  panelSubtitle: "Apply font colors, text highlights, and future extensible inline styles",
  panelPreviewTitle: "Live Style Preview",
  panelPreviewSample: "Preview how your selected font color and highlight look together.",
  panelApplyToSelection: "Apply Combined Style to Selection",
  panelClearNoteStyles: "Strip All Styles in Current Note",
  panelFeaturesTitle: "Loaded Format Features",
  panelFormatSyntaxHint: "Stored in standard Markdown-compatible format for lossless sync, export, and resilience across EdgeEver updates.",
  colorNames: {
    red: "Red",
    orange: "Orange",
    amber: "Amber",
    green: "Green",
    teal: "Teal",
    blue: "Blue",
    indigo: "Indigo",
    purple: "Purple",
    pink: "Pink",
    gray: "Gray",
  },
  highlightNames: {
    yellow: "Yellow",
    amber: "Warm Amber",
    red: "Soft Red",
    pink: "Soft Pink",
    purple: "Soft Purple",
    blue: "Soft Blue",
    cyan: "Soft Cyan",
    green: "Soft Green",
    lime: "Soft Lime",
    gray: "Soft Gray",
  },
};

export function detectLocale(): SupportedLocale {
  if (typeof document !== "undefined") {
    const docLang = document.documentElement?.lang?.toLowerCase() ?? "";
    if (docLang.startsWith("zh")) return "zh-CN";
    if (docLang.startsWith("en")) return "en-US";
  }
  if (typeof navigator !== "undefined") {
    const navLang = (navigator.language || "").toLowerCase();
    if (navLang.startsWith("zh")) return "zh-CN";
  }
  return "zh-CN";
}

export function getMessages(locale: SupportedLocale = detectLocale()): Messages {
  return locale === "zh-CN" ? ZH_CN : EN_US;
}
