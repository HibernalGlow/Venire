# 20261230-r212g_hel-c-detail-residual

- **任务 ID**：`V29-R212G-HEL-C-DETAIL-RESIDUAL`
- **日期**：2026-12-30
- **范围**：C-DETAIL-RESIDUAL 分片，严格限定 20 个文件（未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`）。
- **Git**：未执行 `git add` 或提交。
- **验证方式**：仅对目标 20 个文件执行静态扫描自检（未跑 `cargo` 或全仓测试）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）。

## 改动前后禁用/过时 API 计数（20 文件汇总）

| 检查项 | 改动前 | 改动后 | 说明 |
|---|---:|---:|---|
| `import_banned` (`Each`/`If`/`Pressable`/`ScrollView`/`onCleanup`) | 0 | 0 | 无禁用导入 |
| `jsx_banned` (`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`) | 2 | 0 | `PtiloGestureCommandsAdapter.tsx` L223/L254 `<If>...</If>` 改为三元条件 `? (...) : null` |
| `onCleanup(` | 0 | 0 | 无过时清理钩子 |
| `numberOfLines=` | 0 | 0 | 无非法截断属性 |
| `accessibilityRole=` | 0 | 0 | 无非法无障碍角色属性 |
| `outline=` | 0 | 0 | 无非法属性 |
| `fit=` (`<Image>`) | 0 | 0 | 无非法属性 |
| `key=` / `id=` JSX 属性 | 0 | 0 | 无非法 JSX 属性（初扫 3 处 `id` 和 1 处 `key` 均为 JS 表达式/局部变量） |
| `accessibilityLabel` 非字符串 | 0 | 0 | 全部 38 处均为 `string` 字面量/模板字符串/字符串表达式 |
| 裸 token 颜色字符串 (`containerColor`/`color` 等) | 12 | 0 | `PtiloLocalRankingAdvancedSettingsPanel.tsx` 12 处裸 token 字符串改为 `colors().*` 活跃主题语义色 |
| `errorContainer` / `onErrorContainer` (`VenireDetailScheme` 字段引用) | 6 | 6 | 保留，理由见下方「剩余风险与说明」 |

## 修改文件清单（2 个）

1. `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx`
   - 将 L223–L254 的 `<If when={props.enabled() && props.showLiveHud()}>...</If>` 替换为三元条件 `{props.enabled() && props.showLiveHud() ? (...) : null}`，保持原有 `testID`、样式和语义不变。
2. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsPanel.tsx`
   - 将 12 处裸 token 颜色字符串替换为 `useVenireExpressiveTheme().colors()` 实时语义色：
     - `containerColor="surfaceContainerLow"` ×2（L135, L173）→ `containerColor={colors().surfaceContainerLow}`
     - `containerColor="surfaceContainerHigh"` ×3（L210, L367, L384）→ `containerColor={colors().surfaceContainerHigh}`
     - `containerColor="surfaceContainer"` ×1（L279）→ `containerColor={colors().surfaceContainer}`
     - `Divider color="outlineVariant"` ×6（L327, L426, L484, L564, L631, L689）→ `color={colors().outlineVariant}`

## 其余 18 个文件静态检查结果

- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_preview_works_card.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_related_focus_layout.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_spatial_dock.tsx` — 无禁用 API（4 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_tag_auto_pack.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_toolbar_preview.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` — 无禁用 JSX API（5 处 `accessibilityLabel` 均为 string；2 处 `theme().scheme.errorContainer` / `onErrorContainer` 为合法 `VenireDetailScheme` 字段）
- `nsh/packages/venire-ui/src/components/detail/ptilo_external_detail_widgets.tsx` — 无禁用 API（2 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_image_load_frame_settings_card.tsx` — 无禁用 API（2 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_live_detail_tabs.tsx` — 无禁用 API（3 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_manga_series_workspace_host.tsx` — 无禁用 JSX API（3 处 `accessibilityLabel` 均为 string；2 处 `theme().scheme.errorContainer` / `onErrorContainer` 为合法 `VenireDetailScheme` 字段）
- `nsh/packages/venire-ui/src/components/detail/ptilo_novel_external_open.tsx` — 无禁用 API（8 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.tsx` — 无禁用 API（3 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx` — 无禁用 API（3 处 `accessibilityLabel` 均为 string）
- `nsh/packages/venire-ui/src/components/detail/ptilo_tag_category_badges.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail/ptilo_tag_meaning_sheet.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/detail_real/PtiloRealDetailTagsCard.tsx` — 无禁用 JSX API（2 处 `scheme().errorContainer` / `onErrorContainer` 为合法 `VenireDetailScheme` 字段）
- `nsh/packages/venire-ui/src/components/icons/VenireGlyph.tsx` — 无禁用 API
- `nsh/packages/venire-ui/src/components/icons/glyph_painter.ts` — 无禁用 API

## 剩余风险与说明

1. **`errorContainer` / `onErrorContainer`（6 处保留）**：位于 `ptilo_detail_ugoira_player.tsx`（L338, L349）、`ptilo_manga_series_workspace_host.tsx`（L180, L198）和 `PtiloRealDetailTagsCard.tsx`（L101, L109）。经核查 `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`，这些引用均读取 `VenireDetailScheme` 的必选字符串字段（`detailSchemeFromExpressiveColors` 已内置 `detailAlphaBlend` 回退），不属于非法 JSX 属性或缺失的 `colors()` 字段，保留可维持与 Flutter 原版的错误容器视觉一致性。
2. **未执行运行时/视觉对比**：本轮任务要求仅做静态扫描自检、不跑 `cargo` 和全仓测试，因此未采集 Flutter vs NSH 截图或生成四联图；状态不标为 `VERIFIED`。
3. **Zeron CLI 状态**：`Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`。若后续需要通过 Zeron CLI 跑终端测试或截图，需先确认 Zeron IPC 服务已拉起。
