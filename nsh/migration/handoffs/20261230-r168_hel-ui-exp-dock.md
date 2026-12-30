# V29-R168-HEL-UI-EXP-DOCK Handoff

- **日期**: 2026-12-30 (本地时间 2026-12-29T19:16-08:00)
- **修改文件**:
  - `nsh/packages/venire-ui/src/components/expressive/VenireFloatingDock.tsx`
- **未触碰**: `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`

## 实质性改动

1. **动态明暗语义色**：
   - `disabled && isSelected()` 背景改为 `theme().colors.surfaceContainerHighest`（避免禁用态仍渲染亮色 `primary`），禁用前景保持 `onSurfaceVariant` + `opacity: 0.38`。
   - 深色模式（`isDark`）且处于 `isEnergy` 或 `amoledBlack` 时，为选中胶囊补齐 `1px` `outlineVariant` 语义描边以增强层级分离度；其余场景维持无描边透明态。
2. **无障碍属性与状态**：
   - 为每个导航 `<Button>` 增加 `accessibilityState={{ selected: isSelected(), disabled }}`（与 `VenireEnergyFloatingDock` 约定一致）。
   - `accessibilityLabel` 增加空串回退 `dest.label.trim().length > 0 ? dest.label : dest.id`。
3. **防裁切布局与弹性动画保留**：
   - 外层容器补齐 `maxWidth: "100%"`、`justifyContent: "center"`、`paddingHorizontal: 8`、`overflow: "visible"`，防止窄屏边缘与阴影被裁切。
   - 按钮补齐 `minHeight: 48`、`flexShrink: 0`；标签 `<Text>` 补齐 `lineHeight: 18`、`flexShrink: 1`；`hub` 插槽容器补齐 `flexShrink: 0` 与居中对齐。
   - 完整保留 `useVenireMotion()`、`useVenireMotionRole("navTab")` 与 `configureVenireLayoutSpring("navTab", m.tier, motion().systemReducedMotion)` 弹性动画调用。
   - 原有 props/export 契约与 import 列表零变更、零新增未核实导入。

## 验证说明

- 按任务要求零调用 `run_command` / `grep_search` / `list_dir`；编译、测试、构建与提交交由宿主机 AGY 兜底。
