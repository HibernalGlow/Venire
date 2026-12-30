# R147 只读审计：`ConnectedButtonGroup.tsx`

- **目标文件**：`nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`（只读审计；未改源码/`vendor/`/共享热点/`done_queue.jsonl`）
- **定位**：基于 `nsh-m3@0.3.3` `ButtonGroup` / `ButtonGroupItem` / `Button` / `Icon` 的薄适配层（含 `PtiloConnectedPillGroup`）。

## 1. 硬编码色值与主题 Token 建议

- **无直接 Hex/RGB/命名色值**：已通过 `VENIRE_EXPRESSIVE_SURFACES` 按 `isDark()` 切换 `light`/`dark`（overflow 菜单使用 `surfaceHighest`、`outlineHairline`、`onSurface`）。
- **风险与建议**：
  1. `isDark` 默认 `false`（未接入全局 `nsh-m3` theme context），独立调用且未传 `isDark` 时深色模式会回退浅色 surface；建议优先绑定 `nsh-m3` 语义 token（`surfaceContainerHighest` / `outlineVariant` / `onSurface`）或全局主题信号。
  2. `renderIconNode` 回退 `<Text>`（非 SVG、非 `LEGACY_GLYPH_SVGS`）未显式设 `color`，易与按钮前景色失配；建议继承内容色 token。
  3. overflow 菜单项为静态 `<Text>`，缺少 hover/pressed/disabled 色阶、state-layer 与点击回调。

## 2. `nsh-m3@0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **复用现状**：
  - 水平分支原生委托 `<ButtonGroup variant="connected">` 与 `<ButtonGroupItem>`。
  - 垂直分支因 `nsh-m3@0.3.3` `ButtonGroup` 无 `axis` prop，手动用 `<View>` 包裹 `<Button>` 并覆盖四角半径。
- **关键缺口与偏差**：
  1. **动效缺失**：垂直分支调用 `resolveConnectedButtonCorners` 硬编码 `pressed: false`，无按压/悬停状态信号与 Expressive 弹簧圆角 morphing；`overflowOpen` 展开/收起无过渡动效，且为静态 `<View>` 而非 `nsh-m3` `Menu`/`Popover`。
  2. **属性透传缺口**：水平分支忽略 `style`（`filled`/`tonal`/`outlined`）；垂直分支在 `selected` 时强制写死 `variant="tonal"`，覆盖外部 `filled`/`outlined`。
  3. **硬编码几何/尺寸**：`outerCorner`/`selectedCorner=999`、`pressedOuterCorner=12`、`spacing=2`、`borderRadius=12`、`minWidth=120`、`rowGap=6/4`、`paddingHorizontal=12`、`paddingVertical=8`、`borderWidth=1`；`M3_SIZE_MAP.s` 为数值 `36` 而非语义枚举。
  4. **图标别名语义偏差**：`LEGACY_GLYPH_SVGS` 将 `CROP_SQUARE`/`DASHBOARD` 均映射至 `APPS`、`HOME` 映射至 `EXPLORE`、`MORE_HORIZ` 映射至 `MORE_VERT`、`VIEW_AGENDA` 映射至 `LAYERS`。
  5. **溢出宽度估算偏差**：`estimateExpandedGroupWidth` 对所有字符统一按 `labelLen * spec.fontSize + 2` 估算，拉丁/窄字符易提前触发 `iconOnly`。

## 3. 硬编码文案与 `nsh-i18n` Key

| 位置 | 当前硬编码 | 建议 `nsh-i18n` Key | 默认值建议 |
| --- | --- | --- | --- |
| 垂直分支 overflow `Button.label` | `"更多"`（`props.overflowTooltip ?? "更多"`） | `chrome.connectedButtonGroup.more` | zh: `"更多"` / en: `"More"` |
| 水平分支 overflow `ButtonGroupItem.accessibilityLabel` | `"更多"`（`props.overflowTooltip ?? "更多"`） | `chrome.connectedButtonGroup.more` | zh: `"更多"` / en: `"More"` |

- 其他文案说明：
  - overflow 菜单项文本优先级为 `overflowLabel ?? tooltip ?? label ?? id`，fallback 至 `id` 可能暴露内部标识；建议在生产项中保证 `overflowLabel`/`label` 齐全。
  - `renderIconNode` 回退 `<Text>` 的未知符号字符缺少 `accessibilityHidden` 处理；`testID` 为测试标识，无需国际化。

## 4. 最小单测缺口

1. **几何纯函数**：`resolveConnectedButtonPosition`（`count=0/1/2/3+`）与 `resolveConnectedButtonCorners`（horizontal/vertical × single/leading/middle/trailing × `pressed > selected/hovered > default` 优先级）。
2. **溢出与菜单**：`maxVisibleItems < items.length` 时渲染 `connected-segment-__overflow__`，点击切换 `connected-overflow-menu` 显隐，校验 `overflowLabel > tooltip > label > id` 优先级。
3. **交互与选中态**：`enabled: false` 不触发 `onPress`/`onSelect`；`showSelectedCheckmark` 仅在 `selected && !icon` 时注入 `✓`。
4. **折叠策略**：`collapseLabelsOnOverflow` 在 `availableWidth` 充足/不足、以及存在无 icon item 时的切换行为，且 `vertical` 分支不折叠。
5. **包装器透传**：`PtiloConnectedPillGroup` 默认 `expand=true`、`size="s"`、`selectedValue` 同步与 `onSelected(value)` 回调。
6. **主题与 i18n 回归**：`isDark` 为 `true`/`false` 时 overflow 菜单颜色随 `VENIRE_EXPRESSIVE_SURFACES` 切换；未传 `overflowTooltip` 时默认文案与预期一致。

## 5. 约束核对

- 未调用 `run_command` / `grep_search` / `list_dir`；未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` 或 `done_queue.jsonl`。
- 测试/构建/提交交由宿主机 AGY 兜底。
