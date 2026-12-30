# V29-R187-HEL-WIRE-DETAIL-HOST 回执

- **日期**: 2026-12-30
- **范围**: `nsh/workbench/src/DesktopDetailSidebarHostParts.tsx`（348 行，<=580 行；`DesktopDetailSidebarHost.tsx` 保持 458 行未动）
- **新增真实引用（`import`）**:
  - `../../packages/venire-ui/src/components/detail/bento_detail_surfaces_parity`: `DetailBentoSectionHeader`, `DetailMiniPill`
  - `../../packages/venire-ui/src/components/detail/detail_tokens`: `detailSchemeFromExpressiveColors`
  - `../../packages/venire-ui/src/components/detail/side_detail_shell_parity`: `VenireSideDetailTabStyle`, `VenireSideDetailTabStyleScope`

## 真实接线与用户肉眼可见变化

1. **标签外观作用域（`DesktopDetailTabStripSection`）**
   - 在 `<PtiloDetailSidebarTabStrip />` 外层包裹 `<VenireSideDetailTabStyleScope style={resolveVenireSideDetailTabStyle(props.tabStyle)}>`, 非破坏性向下传递当前标签密度（`standard` / `compact` / `coverOnly` / `labelOnly`），使内部 `VenireSideDetailTabCover` 等子组件随标签样式同步切换密度。
2. **微缩胶囊按钮（`DesktopDetailResponsiveBadgeRow`）**
   - 将右侧手写标签样式切换胶囊替换为 `<DetailMiniPill />`（保留 `testID="desktop_detail_tab_style_cycle"`、`accessibilityLabel` 与 `onTap` 行为），连接实时主题色 `detailSchemeFromExpressiveColors(c(), props.dark, theme().amoledBlack)`；非 `standard` 样式时高亮显示 `primaryContainer` / `onPrimaryContainer`，圆角与字阶统一对齐 Bento 详情规范。
3. **区块标题头（`DesktopDetailModuleOrderSection`）**
   - 在 `<PtiloDetailModuleOrderCustomizer />` 顶部新增 `<DetailBentoSectionHeader testID="desktop_detail_module_order_header" title="模块排序" countText={`${props.modules.length}`} leadingShape="rounded" leadingIconGlyph="↕" scheme={scheme()} />`，展示带语义色徽标、标题与实时模块计数的 Bento 标题行。

## 兼容与约束核对

- 保留 `DesktopDetailSidebarHostParts.tsx` 与 `DesktopDetailSidebarHost.tsx` 全部既有导出、props、`testID` 与交互逻辑。
- 行数：`DesktopDetailSidebarHost.tsx` 458 行、`DesktopDetailSidebarHostParts.tsx` 348 行（均 <=580 行）。
- `git diff --stat`: 仅 `nsh/workbench/src/DesktopDetailSidebarHostParts.tsx`（+52 / -28）。
- 未触碰 `App.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`venire_swimlane`、`venire_telegram_ui` 及并行白面鸮会话文件。
- 检查状态：已完成静态核对与 `git diff`；当前环境 PATH 与 `~/.bun/bin` 未找到 `bun`，未执行 `bun build`；未并发启动 cargo `nsh check`。
