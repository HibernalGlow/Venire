# 20261230-r186_hel-port-ds-root1

- **任务**: `V29-R186-HEL-PORT-DS-ROOT1` — Flutter → NSH 1:1 `venire_design_system` 根主题与动效
- **产出文件**: `nsh/workbench/src/flutter_parity/venire_design_system/root_theme_and_motion.tsx`（470 行，≤580 行）
- **未触碰**: `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`App.tsx`、共享热点、`done_queue.jsonl`

## 1:1 映射与导出符号
- `expressive_motion.dart`: `VenireSpringCurve`, `VenireMotion`（临界阻尼零过冲弹簧 + 时长令牌，复用 `venire-ui/src/components/expressive/expressive_motion`）
- `expressive_shapes.dart`: `VenireShapes`, `VenireExpressiveShapeEntry`, `VenireExpressiveShapes`, `VenireEntityShape`, `VenireEntityShapeBorder`（35 形状目录 + 确定性随机 + 实体语义形状，复用 `expressive_shapes`）
- `venire_ui_strings.dart`: `VenireUiStrings`, `VenireUiStringsData`, `VenireUiStringsScope`, `useVenireUiStrings`（纯英文默认值 + 占位符 `format`）
- `venire_system_colors.dart`: `VenireColorSchemes`, `VenireColorScope`, `VenireSystemColorsBuilder`
- `theme_pack.dart` / `venire_theme.dart`: `VenireDesignTokens`, `VenireDesignTokensData`, `VenirePalettePreset`, `VenireThemePack`, `ExpressiveThemePack`, `VenireThemeRegistry`, `VenireTheme`, `useVenireTokens`（内置 MD3E 与 EnergyThemePack 适配，复用 `expressive_theme`）
- `expressive_theme_bridge.dart`: `VenireExpressiveThemeBridge`
- `expressive_settings_list.dart`: `VenireSwitchListTile`, `VenireSettingToggle`, `VenireSettingsToggleList`, `VenireSheetSectionHeader`, `VenireTonalIconBadge`（复用 `nsh-m3` `Switch` 与 `resolveSegmentedListCorners`）

## 验证结果
- 行数核对: `wc -l` = **470** 行（符合 ≤580 行约束）
- 禁用 API 检查: `ScrollView` / `Pressable` / `TextInput` / `onCleanup` / `resizeMode` 均为 **0 命中**
- 相对路径检查: 全部引用 `../../../../packages/venire-ui/src/...`（4 个 `../`）
- `nsh check --offline --format json`: 沙箱内 `cargo metadata` 返回 `No such file or directory (os error 2)`（未找到 `cargo` 可执行文件），已完成静态核对，待本地含 cargo 环境复跑确认零错误。
