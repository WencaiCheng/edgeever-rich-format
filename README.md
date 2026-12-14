# EdgeEver 富文本样式增强插件（Rich Text Format）

为 [EdgeEver](https://github.com/tianma-if/edgeever) 笔记提供**字体颜色**与**文本突出显示（高亮）颜色**功能，并采用高可扩展的模块化架构，方便后续接入更多行内样式并从容应对 EdgeEver 版本更新。

## 核心功能

- **字体颜色（Font Color）**：内置 10 种亮/暗双模式自适应预设色 + 最近使用 + 宿主设置自定义色板 + 任意 Hex 拾色器。
- **文本突出显示（Highlight Color）**：内置 10 种高可读性高亮色 + 3 种高亮风格（柔和圆角、高饱和荧光笔、底部荧光下划线）+ 任意自定义 Hex 色。
- **组合与局部编辑**：支持对同一段文本同时设置字体颜色和高亮颜色，支持只清除其中一项或一键清除全部样式，支持**引用块（单行/多行/软换行）**、**行内代码**、**代码块**、多段落 / 列表选区，保留嵌套的粗体、斜体、删除线，并自动保护已有超链接、笔记双链与图片。
- **代码块样式引擎（v1.1.0 新增）**：针对 TipTap `codeBlock` 节点禁止内置 Mark 的限制，基于 W3C **CSS Custom Highlight API（`CSS.highlights` + `::highlight()`）** 与内容锚点持久化实现代码块内任意字符/多行选区的字体颜色与高亮，零 DOM 侵入且不影响一键复制纯代码。
- **三种交互入口（互补防失效）**：
  1. **编辑器工具栏**：自动融入 EdgeEver 富文本工具栏（带实时颜色指示条的快捷按钮 + 调色板下拉 + 清除样式）。
  2. **选区悬浮条**：选中文本后在选区下方轻量弹出（避免遮挡 EdgeEver 自带的 AI 气泡菜单）。
  3. **官方命令与样式面板**：通过 EdgeEver 官方 `commands` 与 `panels` API 注册，支持实时组合预览与一键清理整篇笔记样式。
- **快捷键支持**（可在宿主插件设置中开关）：
  - `Cmd/Ctrl + Z`：撤销上一次字体颜色 / 高亮 / 清除操作（支持正文、引用块、行内代码、代码块与整篇清理，始终可用且不干扰正常打字撤销）
  - `Cmd + Shift + Z` / `Ctrl + Shift + Z` / `Ctrl + Y`：重做已撤销的样式操作
  - `Alt + Shift + C`：快速应用上次/默认字体颜色
  - `Alt + Shift + H`：快速应用上次/默认文本高亮
  - `Alt + Shift + X`：清除选中文本样式

## 架构设计与应对 EdgeEver 更新

### 1. 无损、跨版本兼容的存储编码（`src/core/format-codec.ts`）
插件采用无冒号的标准 CommonMark 锚点链接语法存储行内样式，例如：
```markdown
[重点内容](#eefmt?bg=yellow&fg=red)
```
选择该编码的核心原因：
- **100% 兼容 EdgeEver 现有编辑器 Schema**：完整通过 TipTap `EdgeEverLink`、`markdownToDoc` / `docToMarkdown`、富文本/源码模式切换、云同步与 Markdown 导出，不丢失任何样式。
- **自动避开链接副作用**：无冒号 `#eefmt?...` 同时满足 EdgeEver 的 `parseHeadingAnchorHref`（自动抑制“Ctrl+点击打开链接”提示且点击不会弹出新窗口）与只读预览 `DOMPurify` 安全白名单。
- **优雅降级**：停用插件或在不支持客户端插件的移动端查看时，文本内容依旧完整可读。
- **向前兼容**：未知参数键在合并编辑时自动保留，不破坏未来版本新增的样式属性。

### 2. 零 DOM 侵入的 CSS 渲染引擎（`src/core/style-engine.ts`）
不直接修改 ProseMirror DOM 节点的 `style` 属性，而是通过 `<style data-ee-rf-dynamic-style>` 动态生成属性选择器规则，彻底避免与 ProseMirror/TipTap 的 DOM 协调、撤销重做和中文输入法冲突。

### 3. 三层渐进式宿主适配（应对 EdgeEver 升级）
- **核心层（稳定契约）**：完全基于 EdgeEver Plugin API v2 官方接口（`editor` / `commands` / `ui.panels` / `settings` / `storage` / `events`）。
- **增强 UI 层（容错降级）**：工具栏注入采用 `role="toolbar"` 结构探测，若 EdgeEver 未来重构工具栏 DOM，不会报错崩溃，选区悬浮条、命令与样式面板依然全部可用；用户也可在宿主设置中将显示方式切换为「仅选区悬浮条」或「仅命令与面板」。
- **后端抽象层（`src/core/storage-adapter.ts`）**：读写逻辑封装在 `EditorFormatBackend` 接口后，若未来 EdgeEver 官方开放原生 TipTap Mark API，只需新增一个 Backend 实现即可无缝切换。

### 4. 特性注册表（`src/core/feature-registry.ts`）
新增样式（如下划线 `u`、字号 `sz`、徽章 `badge` 等）只需：
1. 在 `src/features/` 新增一个实现 `FormatFeature` 接口的文件；
2. 在 `src/features/index.ts` 的 `createDefaultFeatureRegistry()` 中调用 `registry.register(...)`。

编解码器、动态样式引擎、工具栏、悬浮条与样式面板会自动识别并生效。

## 构建与测试

```bash
# 打包生成根目录 main.js 与 styles.css
bun run build

# 运行单元测试（编解码、Markdown 转换、动态 CSS、Manifest 校验、控制器端到端）
bun test

# 完整验证（构建 + 测试）
bun run verify
```

## 安装到 EdgeEver

### 方式一：通过 GitHub 仓库分发安装（推荐）
1. 将本项目推送至公开 GitHub 仓库（根目录已包含 `manifest.json`、`main.js`、`styles.css`）。
2. 创建与 `manifest.json` 版本一致的 Release Tag（例如 `v1.0.0`），并将 `manifest.json`、`main.js`、`styles.css` 作为 Release 资产上传。
3. 在 EdgeEver 插件市场中输入你的仓库地址 `https://github.com/WencaiCheng/edgeever-rich-format` 即可安装。

### 方式二：本地调试加载
在本地静态托管项目目录（或放到 EdgeEver `apps/web/public/extensions/rich-format/`），然后在 EdgeEver 插件市场中输入 Manifest 地址（如 `/extensions/rich-format/manifest.json`）即可加载调试。
