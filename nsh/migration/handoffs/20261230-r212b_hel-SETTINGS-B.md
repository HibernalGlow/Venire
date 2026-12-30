# V29-R212B-HEL-SETTINGS-B 回执

- **任务**: 【V29-R212B-HEL-SETTINGS-B】NSH 禁用 API 清零（SETTINGS-B 分片，15 文件）
- **时间**: 2026-12-30
- **状态**: STATIC_CLEAN（已按要求完成 15 文件静态清零；未跑 `cargo`、未跑全仓测试、未执行 `git add`/`git commit`）

## 文件清单与改动前后禁用 API 计数

统计口径：严禁 API 项（`<Each>`/`</Each>`、`<If>`/`</If>`、JSX `key=`、`<Pressable>`/`</Pressable>`、`<ScrollView>`/`</ScrollView>`、`onCleanup`、`numberOfLines=`、`<Image fit=>`、`theme().colors.errorContainer`、`theme().colors.onErrorContainer`、`theme().colors.outline`、`accessibilityRole=`、JSX `id=`、裸 token 颜色字符串）。

| # | 文件 | 改动前 | 改动后 | 变更摘要 |
| --- | --- | ---: | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bento_visual_tiles_parts.tsx` | 8 | 0 | 8× `numberOfLines={1}` → `style={{ maxLines: 1, textOverflow: "ellipsis", ... }}` |
| 2 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_detail_scaffold.tsx` | 4 | 0 | `<ScrollView>`→`<Scroll>`（导入同步）；`numberOfLines={1}`→`maxLines/textOverflow`；移除 `key={bucket.id}` |
| 3 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_mute_live_stage.tsx` | 5 | 0 | `theme().colors.errorContainer`→`error`、`onErrorContainer`→`onError`（2处）；移除 `key={opt.key}` 与 `key={tag}` |
| 4 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_navigation_workspaces.tsx` | 3 | 0 | 移除 `key={opt.id}`；2× `numberOfLines={1}`→`maxLines/textOverflow` |
| 5 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_outline_catalog.tsx` | 1 | 0 | 移除 `key={item.id}` |
| 6 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_schema_model.tsx` | 2 | 0 | `<Each items={fields}>`→`fields.map(...)`（无 `key=`），移除 `Each` 导入 |
| 7 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_sections.tsx` | 2 | 0 | `<Each items={items}>`→`items.map(...)`（无 `key=`），移除 `Each` 导入 |
| 8 | `nsh/packages/venire-ui/src/components/settings/ptilo_settings_view.tsx` | 4 | 0 | 2× `<Each items={categories}>`→`categories.map(...)`（无 `key=`），移除 `Each` 导入 |
| 9 | `nsh/packages/venire-ui/src/components/settings/ptilo_sync_backup_sections.tsx` | 2 | 0 | `<Each items={domains}>`→`domains.map(...)`（无 `key=`），移除 `Each` 导入 |
| 10 | `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_dialogs.tsx` | 2 | 0 | `<Each items={versions}>`→`versions.map(...)`（无 `key=`），移除 `Each` 导入 |
| 11 | `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_preset_card.tsx` | 4 | 0 | 2× `theme().colors.errorContainer`→`error`；2× `theme().colors.onErrorContainer`→`onError` |
| 12 | `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_workbench_tabs.tsx` | 6 | 0 | 3× `<Each>`→`.map(...)`（`entries`/`rules`/`observed`，无 `key=`），移除 `Each` 导入 |
| 13 | `nsh/packages/venire-ui/src/components/settings/settings_kit_controls_parity.tsx` | 6 | 0 | `<ScrollView>`→`<Scroll>`（导入同步）；移除 4× `key=`（`dot-${i}`/`seg-${i}-${label}`/`opt-${i}-${title}`/`wc-${opt.value}`） |
| 14 | `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx` | 0 | 0 | 原文件已无禁用 API（`outline` 仅出现在 testID/注释，`.id` 为 TS 对象属性） |
| 15 | `nsh/packages/venire-ui/src/components/settings/settings_tokens.ts` | 0（定义） | 0（定义） | 未改动：见下方剩余风险 |
| **合计** | **15 文件（实改 13 文件）** | **49** | **0** | 全部严格禁用 API 计数归零 |

> 注：初扫粗正则同时命中了注释、testID、TS 对象 `.id` 属性、`accessibilityLabel`（75 处均为字符串/模板字符串）及 `settings_tokens.ts` 的 `SettingsScheme` 类型/常量字段定义；以上表格仅计入真正需要清除的禁用 API。

## 自检结果

- **静态扫描（修改后）**: `GRAND TOTAL: 0`（`Each_tag` / `If_tag` / `key_prop` / `Pressable_tag` / `ScrollView_tag` / `onCleanup` / `numberOfLines` / `fit_prop` / `theme().colors.errorContainer` / `theme().colors.onErrorContainer` / `theme().colors.outline` / `accessibilityRole` / JSX `id=` / 裸 token 颜色字符串均为 0）。
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。
- **未改动禁区**: 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。
- **Git 状态**: `git diff --stat` 显示目录下存在并行分片的历史未提交改动；本轮仅修改上述 13 个授权文件，未执行 `git add` 或 `git commit`。

## 剩余风险

1. `settings_tokens.ts` 的 `SettingsScheme` 接口与 4 套常量（`CALM_DARK` / `CALM_LIGHT` / `ENERGY_DARK` / `ENERGY_LIGHT`）仍保留 `outline`、`errorContainer`、`onErrorContainer` 字段，因范围外的 4 个文件仍在读取 `.outline`（`PtiloCardsSettingControls.tsx`、`PtiloDirectTestLeaves.tsx`、`PtiloSettingsBoundLeaves.tsx`、`ptilo_cards_setting_controls.tsx`）；待相关分片解耦后再统一清理 `SettingsScheme`。
2. `ptilo_settings_mute_live_stage.tsx` 与 `ptilo_tag_dictionary_preset_card.tsx` 中原 `errorContainer`/`onErrorContainer` 已改用活跃主题 `theme().colors.error` / `theme().colors.onError`（语义与对比度安全，视觉饱和度略高于原容器色，如需淡底效果需后续用主题语义 `alphaBlend` 调整）。
3. 按任务约束未执行 `cargo`、全仓测试与实机截图对比，因此本回执仅标记为 `STATIC_CLEAN`，未标为 `VERIFIED`。
