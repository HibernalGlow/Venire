# Handoff: V29-R162-HEL-UI-PG-FLW-HDR

- **Task**: 对照 `nsh-79` 关注动态页顶栏对齐规范，优化 `ptilo_following_page_header.tsx`
- **File**: `nsh/workbench/pages/ptilo_following_page_header.tsx`
- **Contract**: 保留全部既有 imports、props 类型与 `FollowingHeaderBar` 导出不变

## 主要改动

1. **媒体筛选胶囊 (`renderLensPill` / `renderMediaLensPills`)**
   - 补齐 `accessibilityState={{ selected: selected() }}`，组容器补齐 `accessibilityLabel="媒体类型筛选"`
   - 优化 `accessibilityLabel` 为 `筛选：${label}，${count} 项` / `筛选：${label}`
   - 桌面未选中纯图标态移除多余 `gap`（`showExpandedLabel() ? (isCompact() ? 4 : 6) : 0`），保证图标居中
   - 增加 `borderWidth: 1` 动态语义色描边（选中 `"transparent"` / 未选中 `pal().outlineHairline`），切换零布局抖动

2. **顶栏操作区 (`renderHeaderActions`)**
   - 快速回顾按钮：外层 `<View>` 增加 `accessibilityState={{ disabled: !canQuickReview() }}`，动态切换 `accessibilityLabel` 与图标语义色（`pal().onSurface` / `pal().onSurfaceVariant`）
   - 刷新按钮：外层 `<View>` 增加 `accessibilityState={{ busy: isRefreshing() }}`，加载态切换文案 `正在刷新关注动态` 与图标语义色 `pal().primary`
   - 更多/返回/紧凑设置按钮：统一清晰 `accessibilityLabel`（`打开筛选与更多选项` / `返回上一页` / `打开关注筛选与设置`）

3. **间距与尺寸对齐**
   - 统一提取 `DESKTOP_ICON_SIZE=15`、`COMPACT_ICON_SIZE=14`、`DESKTOP_BRAND_SIZE=30`、`COMPACT_BRAND_SIZE=28` 及 `lensGap()`
   - 顶栏品牌图标随 `isCompact()` 同步缩放，与 `controlHeight()`（34/32）节奏一致

## 边界合规

- 未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及 `done_queue.jsonl`
- 未新增任何未核实的 import
- 构建、测试与提交交由宿主机 AGY 兜底验证
