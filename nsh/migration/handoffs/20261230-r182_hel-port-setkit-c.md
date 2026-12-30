# V29-R182-HEL-PORT-SETKIT-C Handoff

- **Date**: 2026-12-30
- **Task**: Flutter -> NSH 1:1 `venire_settings_kit` 紧凑与卡片控件复刻
- **Target**: `nsh/packages/venire-ui/src/components/settings/settings_kit_controls_parity.tsx`
- **Sources**:
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_compact_controls.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_controls.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_setting_widget.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_mode_switcher.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_wide_slot.dart`

## Replicated Same-Name Symbols (13)

- `VenireExpressiveToggleChip` (紧凑切换胶囊，支持 selected 圆角/边框、disabled 透明度、glyph/icon/leading 与勾选态)
- `VenireExpressiveScrubPill` (单行触感直拖数值胶囊，含 divisions 吸附、刻度点、点击定位与 −/+ 步进按钮)
- `VenireCompactBentoRow` (按 breakpoint=560 在宽屏双列与窄屏单列间自适应切换)
- `VenireSettingSliderCard` (M3E/EnergyUI 滑块卡片，集成标题、leadingIcon、trailing、摘要胶囊与 ScrubPill)
- `VenireSettingOptionCard` (M3E/EnergyUI 单选卡片，支持 expand 分段切换与 Wrap 胶囊模式)
- `VenireSettingSegmentedTabs` (连接式分段单选按钮条，支持图标/glyph 与 iconOnly 模式)
- `VenireSettingSummaryChip` (胶囊摘要值标签，支持 emphasized 主色容器高亮)
- `VenireSettingWidgetStrings` (默认文案类：`已开启`/`已关闭`/`在设置中打开`/`原样`/`小组件`)
- `VenireSettingWidget` (统一设置小组件外壳，支持 native 与 widget 模式及 choice/slider/toggle 自动降级)
- `VenireSettingsMode` (多选一模式描述接口)
- `VenireSettingsModeSwitcher` (顶部 `VenireSettingSegmentedTabs` + 下方当前模式自然高度内容切换容器)
- `VenireSettingsWideSlot` (宽屏舞台槽位容器，默认 maxWidth 1200)
- `VenireSettingsColumnWidths` (列宽配置类：`reading=600`, `wide=1200`)

## Constraint Check

- 严禁调用 `run_command` / `grep_search` / `list_dir`：已遵守（仅使用 `connect_folders` / `view_file` / `write_to_file`）
- 无箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，无 `numberOfLines` / `accessibilityRole`
- 仅引用 `VENIRE_EXPRESSIVE_SURFACES` / `VENIRE_ENERGY_SURFACES` 已定义颜色 token（无 `errorContainer` / `outline`）
- 所有 `role="button"` 均提供准确中文 `accessibilityLabel`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 零编译/测试/构建/提交，交由宿主机 AGY 兜底校验
