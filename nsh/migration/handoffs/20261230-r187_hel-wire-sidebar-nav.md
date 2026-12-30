# V29-R187-HEL-WIRE-SIDEBAR-NAV

- 日期：2026-12-30
- 改动文件：`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`（287 行，`<= 600`）
- 真实运行链路（无新增孤立文件）：`nsh/workbench/App.tsx`（466 行）→ `VenireSidebar` (`VenireSidebar.tsx`) → **`VenireSidebarNavItem`**（已在 `nsh dev App.tsx` 实时渲染路径中，无需额外改动 `App.tsx`）。

## 对比 Flutter 原版落地的 4 项肉眼可见变更

1. **选中态圆角对齐 (`venire_sidebar_panes.dart`)**：
   - Energy 模式保持 `14px`（`rounded-[14px]`）；
   - `calm_m3e`（非 Energy）模式由 `rounded-full`（`h / 2`）改为 Flutter 原版 `AppShape.all(10)` 的 **`10px`**（`rounded-[10px]`，Canvas clip 与容器同步）。
2. **选中态左侧药丸指示条 (`_VenireSelectionIndicator`)**：
   - Energy 模式由纯色 `3×16` 升级为原版 **`3.5×16`**（`r=1.75`）垂直线性渐变 `[fam.highlightColor, fam.topColor]` + 外发光阴影（`shadowBlur: 10`，`fam.midColor @ dark?0.76:0.52`）；
   - `calm_m3e` 模式补回此前缺失的 **`3×16`**（`r=1.5`）纯色 `p.primary` 药丸指示条。
3. **选中态图标字重 / 填充态 (`VenireAnimatedGlyph`)**：
   - 给 `<VenireGlyph>` 补传 `filled={props.selected}`，选中项由描边图标切换为实心填充态，未选中保持描边态。
4. **折叠态图标居中间距**：
   - 折叠态（`!showLabel()`）由不对称 `pl-[8px] pr-[12px]` 改为 **`px-[8px] justify-center`**（64px 宽轨道内 `12+8+24+8+12=64` 严格居中）；展开态保持 `pl-[8px] pr-[12px]` + 文字 `pl-[12px]`（`_kSidebarLabelGap = 12`）。

## 条目高度与复用核对

- 高度与纵向间距：已核对与 Flutter `_kSidebarItemSize = 40`、`vertical: _kSidebarItemGap / 2 = 2` 一致（`h-[40px]` + `px-[12px] py-[2px]`），文字字重已为 `font-bold`（700）/ `font-medium`（500）。
- `navigation_workspace_parity.tsx`：可直接复用导出。其内部 `VenireSidebar` 适配器直接委托 `VenireSidebarBase`（`./VenireSidebar.tsx`）→ `VenireSidebarNavItem.tsx`，本次改动自动同步生效；其余导出（`VenireWorkspaceSwitcherStage`、`VenireMobileWorkspaceDockButton`、`VenireWorkspaceSwitcherWidget` 等）均使用合规 `nsh` / `nsh-m3` API。

## 约束与自检

- 未改动：`App.tsx`、并行白面鸮会话文件、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`vendor/`。
- 验证状态：已通过 `git diff` 逐行核对与行数检查；当前环境无 `bun`，按约束未并发启动 `cargo nsh check`。
