# V29-R174-HEL-SET-CATALOG 回执

- **批次**：设置目录与文案模型闭环包（5 文件）
- **目录**：`nsh/packages/venire-ui/src/components/settings/`
- **验证策略**：零编译（测试 / 构建 / 提交统一由宿主机 AGY 兜底）

## 逐文件改动摘要

1. `ptilo_settings_l10n.tsx`
   - 消除语言徽章英文缩写（`"ZH"`/`"EN"` → `"中文"`/`"English"`），补齐中文 `accessibilityLabel` 与 `flexShrink: 0`。
   - 对齐 `SettingsGlyph` 类型签名（引入 `SettingsGlyphName`，调用端传 `name={() => trailingGlyph}` 与 `color={() => theme().colors.onSurfaceVariant}`）。
   - 为 `Tree_PtiloLabeledSliderRow_build` 外层补齐 `accessibilityLabel`（含当前值）及窄宽防裁切（`minWidth: 0` / `flexShrink: 0` / 刻度文案 `flexShrink: 1`）。
2. `ptilo_settings_navigation_glyphs.tsx`
   - 为 4 个微缩线框图组件补齐中文 `accessibilityLabel`、`accessibilityState={{ selected }}` 与 `flexShrink: 0`。
   - 全量沿用动态语义色 token（`primary` / `secondary` / `tertiary` / `tertiaryContainer` / `surfaceContainerLowest` / `outlineVariant` / `onSurfaceVariant`），无硬编码色值。
3. `ptilo_settings_outline_catalog.tsx`
   - 补齐 `isLoading`、`errorMessage`、`onRetry`、`selectedId` 可选属性与中文空态/加载/错误重试恢复提示。
   - 为子分区按钮补齐 `accessibilityLabel`、`accessibilityState={{ selected, disabled }}` 及 `minWidth: 0` / `flexShrink: 1`。
4. `ptilo_settings_schema_model.tsx`
   - 为 `Tree__SchemaFieldRow_build` 补齐 `accessibilityLabel`、`accessibilityState={{ checked }}`（仅 toggle）、文本列 `flex: 1, minWidth: 0` 及 `Switch` 外层 `flexShrink: 0`。
   - 为 `Tree__PtiloSchemaSettingsSectionState_build` 补齐空态/加载/错误重试中文恢复提示、`minWidth: 0` 及透传 `onChangeBool`/`onChangeText`。
5. `SettingsGlyph.tsx`
   - 新增 `SETTINGS_GLYPH_LABELS` 中文映射与可选 `accessibilityLabel` prop，在 `<Canvas>` 上直接传字符串 `accessibilityLabel` 并加 `flexShrink: 0`。

## 约束自检

- 未使用 `run_command` / `grep_search` / `list_dir`
- 未将 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数
- 未使用 `numberOfLines` / `accessibilityRole` / 未定义色值 token（如 `errorContainer` / `outline`）
- 零硬编码 Hex / 固定黑白 / 橄榄绿 / 青色
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`、`App.tsx`

## 宿主机 AGY 待办

- 执行 NSH TypeScript 类型检查（`tsc --noEmit`）与相关单测，确认 `ptilo_settings_l10n.tsx` 的 `trailingGlyph?: SettingsGlyphName` 与调用端兼容。
