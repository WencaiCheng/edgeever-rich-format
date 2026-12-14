/**
 * Base stylesheet for EdgeEver Rich Text Format plugin.
 *
 * Emitted both to root `styles.css` (for cached marketplace/GitHub installs)
 * and injected cleanly on `activate` if not already loaded (for local dev URLs).
 */
export const PLUGIN_BASE_CSS = `
/* ============================================================================
 * 1. Format Span Reset inside EdgeEver Editor & Markdown Preview
 * ============================================================================ */
.ProseMirror a[href^="#eefmt"],
.ProseMirror a[href^="#eefmt"]:hover,
.ProseMirror a[href^="#eefmt"]:focus,
.edgeever-editor .ProseMirror a[href^="#eefmt"],
.edgeever-editor .ProseMirror a[href^="#eefmt"]:hover,
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"],
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:hover,
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"],
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:hover,
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"],
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:hover,
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"],
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:hover,
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"],
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"]:hover,
.markdown-content a[href^="#eefmt"],
.markdown-content a[href^="#eefmt"]:hover,
a[href^="#eefmt"],
a[href^="#eefmt"]:hover {
  text-decoration: none !important;
  border-bottom: none !important;
  cursor: text !important;
  font-weight: inherit;
  transition: none !important;
}

/* Only inherit link color when no explicit font color (fg=) is set */
.ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.ProseMirror a[href^="#eefmt"]:not([href*="fg="]):hover,
.edgeever-editor .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root.dark .edgeever-editor[data-note-palette] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root.dark .edgeever-editor[data-editor-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
:root[data-edgeever-extension-theme] .ProseMirror a[href^="#eefmt"]:not([href*="fg="]),
.markdown-content a[href^="#eefmt"]:not([href*="fg="]),
a[href^="#eefmt"]:not([href*="fg="]) {
  color: inherit !important;
}

/* ============================================================================
 * 2. Editor Toolbar Group (matches EdgeEver's 32x32 compact button styling)
 * ============================================================================ */
.ee-rf-toolbar-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  vertical-align: middle;
}

.ee-rf-toolbar-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background-color: var(--workspace-divider, rgba(148, 163, 184, 0.35));
  flex-shrink: 0;
}

.ee-rf-split-btn {
  display: inline-flex;
  align-items: center;
  height: 32px;
  border-radius: 6px;
  overflow: hidden;
  transition: background-color 120ms ease;
}

.ee-rf-split-btn:hover {
  background-color: rgba(148, 163, 184, 0.14);
}

:root.dark .ee-rf-split-btn:hover {
  background-color: rgba(148, 163, 184, 0.16);
}

.ee-rf-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  min-width: 28px;
  padding: 0 5px;
  border: none;
  background: transparent;
  color: var(--ee-rf-icon-color, #64748b);
  cursor: pointer;
  border-radius: 6px;
  transition: background-color 120ms ease, color 120ms ease;
  line-height: 1;
}

.ee-rf-btn:hover {
  background-color: rgba(148, 163, 184, 0.16);
  color: var(--ee-rf-icon-hover, #0f172a);
}

.ee-rf-btn:focus-visible {
  outline: 2px solid rgba(59, 130, 246, 0.5);
  outline-offset: -2px;
}

.ee-rf-split-btn .ee-rf-btn-main {
  min-width: 26px;
  padding: 0 4px 0 6px;
  border-radius: 6px 0 0 6px;
}

.ee-rf-split-btn .ee-rf-btn-caret {
  min-width: 16px;
  padding: 0 3px 0 1px;
  border-radius: 0 6px 6px 0;
}

.ee-rf-btn-square {
  width: 32px;
  padding: 0;
}

:root.dark .ee-rf-btn {
  color: #94a3b8;
}

:root.dark .ee-rf-btn:hover {
  background-color: rgba(148, 163, 184, 0.18);
  color: #f8fafc;
}

/* ============================================================================
 * 3. Selection Floating Mini-Bar
 * ============================================================================ */
.ee-rf-floating-bar {
  position: fixed;
  z-index: 950;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px 5px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 24px -6px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(10px);
  user-select: none;
  animation: ee-rf-fade-in 120ms ease-out;
}

:root.dark .ee-rf-floating-bar {
  background: rgba(30, 32, 36, 0.96);
  border-color: rgba(148, 163, 184, 0.22);
  box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.52);
}

.ee-rf-floating-bar .ee-rf-btn,
.ee-rf-floating-bar .ee-rf-split-btn {
  height: 28px;
}

.ee-rf-floating-bar .ee-rf-btn-square {
  width: 28px;
}

/* ============================================================================
 * 4. Color Picker Popover
 * ============================================================================ */
.ee-rf-popover {
  position: fixed;
  z-index: 1050;
  width: 256px;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 14px 36px -8px rgba(15, 23, 42, 0.24), 0 4px 10px rgba(15, 23, 42, 0.08);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  user-select: none;
  animation: ee-rf-fade-in 110ms ease-out;
}

:root.dark .ee-rf-popover {
  background: #1f2125;
  color: #f1f5f9;
  border-color: rgba(148, 163, 184, 0.24);
  box-shadow: 0 16px 40px -8px rgba(0, 0, 0, 0.6);
}

.ee-rf-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 600;
  font-size: 12px;
}

.ee-rf-section-label {
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  margin: 8px 0 5px;
}

:root.dark .ee-rf-section-label {
  color: #94a3b8;
}

.ee-rf-swatch-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.ee-rf-swatch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  border-radius: 7px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  cursor: pointer;
  padding: 0;
  background: transparent;
  transition: transform 100ms ease, box-shadow 100ms ease;
}

.ee-rf-swatch:hover {
  transform: scale(1.07);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.18);
}

.ee-rf-swatch[data-active="true"] {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}

:root.dark .ee-rf-swatch {
  border-color: rgba(255, 255, 255, 0.16);
}

:root.dark .ee-rf-swatch[data-active="true"] {
  outline-color: #60a5fa;
}

.ee-rf-swatch-text-preview {
  font-weight: 700;
  font-size: 13px;
  line-height: 1;
}

.ee-rf-custom-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.22);
}

.ee-rf-color-input {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid rgba(148, 163, 184, 0.4);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
}

.ee-rf-hex-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.36);
  background: transparent;
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.ee-rf-hex-input:focus {
  outline: none;
  border-color: #2563eb;
}

.ee-rf-apply-btn {
  height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  border: none;
  background: #0f172a;
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}

.ee-rf-apply-btn:hover {
  opacity: 0.9;
}

:root.dark .ee-rf-apply-btn {
  background: #e2e8f0;
  color: #0f172a;
}

.ee-rf-clear-btn {
  margin-top: 8px;
  width: 100%;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: transparent;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 120ms ease;
}

.ee-rf-clear-btn:hover {
  background: rgba(148, 163, 184, 0.14);
}

/* ============================================================================
 * 5. Official Workflow Panel UI
 * ============================================================================ */
.ee-rf-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 2px 12px;
  font-size: 13px;
}

.ee-rf-panel-card {
  border: 1px solid var(--workspace-divider, rgba(148, 163, 184, 0.28));
  border-radius: 10px;
  padding: 12px 14px;
  background: rgba(148, 163, 184, 0.04);
}

.ee-rf-panel-card-title {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 10px;
}

:root.dark .ee-rf-panel-card-title {
  color: #94a3b8;
}

.ee-rf-preview-box {
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px dashed rgba(148, 163, 184, 0.38);
  font-size: 15px;
  line-height: 1.7;
}

.ee-rf-panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.ee-rf-panel-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: transparent;
  color: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.ee-rf-panel-btn:hover {
  background: rgba(148, 163, 184, 0.14);
}

.ee-rf-panel-btn-primary {
  background: #16a34a;
  border-color: #16a34a;
  color: #ffffff;
}

.ee-rf-panel-btn-primary:hover {
  background: #15803d;
}

.ee-rf-feature-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ee-rf-feature-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  font-size: 12px;
}

.ee-rf-hint {
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

:root.dark .ee-rf-hint {
  color: #94a3b8;
}

@keyframes ee-rf-fade-in {
  from {
    opacity: 0;
    transform: translateY(-2px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
`;
