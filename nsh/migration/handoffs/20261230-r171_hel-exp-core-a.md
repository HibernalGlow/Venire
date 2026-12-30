# V29-R171-HEL-EXP-CORE-A · Expressive 基础组件闭环包 A

- 日期: 2026-12-30
- 范围: `nsh/packages/venire-ui/src/components/expressive/` 下 5 个核心组件
- 原则: 零新增未核实导入、保持全部原有 props/export 契约、不动热点文件与 `vendor/`

## 实改清单

1. **`VenireControlDial.tsx`**
   - `VenireControlDialThumb`: 补齐 `accessibilityState={{ expanded: props.expanded === true }}` 与展开态中文 `accessibilityLabel` 后缀。
   - 工具栏 `iconOnly` 模式与扇形转盘模式 `IconButton`: 均补齐 `accessibilityState={{ selected, disabled: action.disabled === true }}`。
   - `VenireControlDialPreview` 顶部标题行: 增加 `gap: 8`、左标题 `flexShrink: 1, minWidth: 0`、右侧计数 `flexShrink: 0` 防窄宽裁切。

2. **`VenireCoverTintedBentoCard.tsx`**
   - 复用同目录 `./VenireSurfaceTint` 既有导出 `withHexAlpha`。
   - 消除时长角标硬编码 `rgba(0,0,0,0.68)` 与 `#FFFFFF`，改用动态明暗语义色（深色 `surfaceContainerLow` / 浅色 `onSurface` 叠加 0.84 透明度作底，对应 `onSurface` / `surfaceContainerLow` 作字色）。
   - 为卡片 `title`/`subtitle` 容器与文本补充 `minWidth: 0, flexShrink: 1`。
   - 为外层交互 `Button` 补齐 `accessibilityState={{ selected: props.selected === true }}` 与选中态中文标签后缀。

3. **`VenireMetaphorSegmentedSlider.tsx`**
   - 主标题与副标题行增加 `flex-wrap`、`minWidth: 0`、`flexShrink: 1`，防长文案在窄宽下溢出。
   - 档位标签交互 `View` 补齐 `accessibilityState={{ selected: isSelected, disabled: isDisabled }}`、语义标签改用 `resolveMetaphorSemanticLabel(stop)` 并附带选中态后缀，增加禁用态透明度 `0.56` 与 `minWidth: 0, flexShrink: 1`。

4. **`VenireSettingsToggleList.tsx`**
   - 行级 `Button` 补齐 `accessibilityState={{ checked: item.value, disabled: !enabled }}`，将 `description` 拼入 `accessibilityLabel`。
   - 内嵌 `Switch` 补齐 `accessibilityState={{ checked: item.value, disabled: !enabled }}`。
   - 行标题与说明文字补充 `flexShrink: 1`。

5. **`VenireTactileDockCluster.tsx`**
   - `TactilePieceIconButton` (`IconButton`): 补齐 `accessibilityState={{ selected: props.action.active === true, disabled: !enabled() }}` 与选中/禁用中文标签后缀。
   - `TactileThumbnailBlock`: 引入动态语义底色 `theme().colors.surfaceContainerHigh` 防止透明缩略图明暗对比度不足，可交互态补齐 `accessibilityState={{ disabled: false }}`。
   - `sidebarDocked` 文本容器与标题/副标题补充 `minWidth: 0, flexShrink: 1`。

## 约束核对

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 未执行编译/构建/提交，待宿主机 AGY 统一校验与提交
