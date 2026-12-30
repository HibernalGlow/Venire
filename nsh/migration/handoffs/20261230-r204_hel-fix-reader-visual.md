# V29-R204-HEL-FIX-READER-VISUAL 回执

## 修复内容
1. **插图占位卡**：`controller_and_view.tsx` 的 `NovelReaderView` 新增 `NovelBlockKind.image` 分支（提取 `resolveEmbeddedImageUrl`），有 URL 时渲染圆角 `<Image style={{ objectFit: "cover" }} />`，无 URL（如 `[uploadedimage:img_station_01]`）时渲染圆角插画占位卡（含 `VenireGlyph name="photos"` 图标、`插图 · <id>` 图注与「插画资源待加载」提示）。
2. **浮层防遮挡**：`controller_and_view.tsx` 将右上角目录/搜索浮层从 `top: 64` 下移至 `top: 72`（位于顶栏胶囊下方），增加 `1px` `outlineVariant` 边框；并在 `activePanel()` 开启时给正文容器动态预留 `paddingRight`（搜索 `334`，目录/书签 `320`），避免首段右侧文字（「东方」等）被遮挡。
3. **浅色模式主题同步**：根因是组件内 `const colors = theme().colors;` 在 setup 时捕获深色快照导致纸面与顶栏/浮层/工具条背景冻结。已改为响应式 `const colors = () => theme().colors;`（及内联 `style={{ ... }}`）：
   - `controller_and_view.tsx`：`NovelFloatingScrubberCapsule` 与 `NovelReaderView`（含 `defaultDarkPaper`、`paper`、`ink` 及浮层背景/边框）。
   - `chrome_and_overlays.tsx`：`NovelFloatingHeaderPill`、`NovelCompactFloatingToolbar`、`NovelTocMarksSheet`、`NovelSearchSheet`。

## 改动文件
- `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx`（645 行）
- `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx`（592 行）

## 验证与约束
- `group_novel_reader_shell_real/nsh.json` 保持零依赖 `resolve.alias` shim，未新增 `nsh-m3` 依赖。
- 未碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`expressive_theme.tsx`、`done_queue.jsonl` 等受限文件。
- 未跑 `cargo` 或碰 `nsh/workbench/target`。
- 宿主机 `nsh test --target macos NovelReaderShellRealParity.test.tsx`（带 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）在当前聊天沙箱内因 `com.apple.hiservices-xpcservice` 连接受限（60s 超时）无法拉起 `nsh-macos-host` 实拍，请宿主机环境直接重跑该命令验收新截图。
