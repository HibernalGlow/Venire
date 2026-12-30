# V29-R212B-HEL-SETTINGS-A 回执

- 日期：2026-12-30
- 任务：NSH 禁用 API 清零（SETTINGS-A 分片，16 文件）
- 执行边界：仅修改清单内 16 个文件；未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` / commit；未跑 cargo / 全仓测试。

## 文件清单与改动前后计数

| 文件 | `<Each>` 前→后 | `<If>` 前→后 | `numberOfLines=` 前→后 | JSX `key=` 前→后 | `errorContainer`/`onErrorContainer` 前→后 | token 字符串色值 前→后 | 说明 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `PtiloCardsSettingControls.tsx` | 0→0 | 0→0 | 0→0 | 0→0 | 0→0 | 2→0 | `Badge` 的 `containerColor`/`contentColor` 由裸 token 字符串改为 `props.scheme().secondaryContainer` / `onSecondaryContainer` |
| `PtiloCardsSettingControlsParts.tsx` | 0→0 | 4→0 | 0→0 | 0→0 | 0→0 | 0→0 | 2 处 `<If>` 改为三元条件 |
| `PtiloDirectTestLeaves.tsx` | 0→0 | 0→0 | 0→0 | 0→0 | 0→0 | 0→0 | 无需改动（`outline` 为 `SettingsScheme` 合法字段，`accessibilityLabel` 为 string） |
| `PtiloSettingsBoundLeaves.tsx` | 0→0 | 2→0 | 0→0 | 0→0 | 0→0 | 0→0 | 1 处 `<If>` 改为三元条件 |
| `ptilo_cards_setting_controls.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `ptilo_cards_setting_entries.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `ptilo_composable_setting_widgets.tsx` | 4→0 | 0→0 | 0→0 | 2→0 | 0→0 | 0→0 | 移除 `Each` 导入，2 处改为 `.map()`（无 `key=`） |
| `ptilo_direct_test_pane.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `ptilo_fushi_video_diagnostic_probes_part.tsx` | 6→0 | 0→0 | 0→0 | 3→0 | 0→0 | 0→0 | 移除 `Each` 导入，3 处改为 `.map()`（无 `key=`） |
| `ptilo_network_mode_settings.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `ptilo_network_probe_card.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`）；其余 25 处 `key` 为 JS 局部变量/比较，非 JSX 属性 |
| `ptilo_permission_center_pane.tsx` | 2→0 | 0→0 | 0→0 | 1→0 | 0→0 | 0→0 | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `ptilo_settings_bento_home.tsx` | 0→0 | 0→0 | 0→0 | 0→0 | 2→0 | 0→0 | `theme().colors.errorContainer` / `onErrorContainer`（`VenireResolvedColors` 未定义）改为 `theme().colors.error` / `onError` |
| `ptilo_settings_bento_home_parts.tsx` | 0→0 | 0→0 | 9→0 | 0→0 | 0→0 | 0→0 | 9 处 `numberOfLines={1}` 合并至 `style={{ maxLines: 1, textOverflow: "ellipsis", ... }}` |
| `ptilo_settings_bento_interaction_tiles.tsx` | 0→0 | 0→0 | 12→0 | 0→0 | 0→0 | 0→0 | 12 处 `numberOfLines={1}` 合并至 `style={{ maxLines: 1, textOverflow: "ellipsis", ... }}` |
| `ptilo_settings_bento_visual_tiles.tsx` | 0→0 | 0→0 | 8→0 | 2→0 | 0→0 | 0→0 | 8 处 `numberOfLines={1}` 改为 `style`；移除 `<View key={row}>` 与 `<View key={col}>` |

## 汇总计数

- `<Each>` / `</Each>`：22 → 0
- `<If>` / `</If>`：6 → 0
- `numberOfLines=`：29 → 0
- JSX `key=`：13 → 0（基线正则含 `ptilo_network_probe_card.tsx` 中 25 处 JS 变量 `key`）
- `errorContainer` / `onErrorContainer`（`VenireResolvedColors` 缺失字段）：2 → 0
- 裸 token 字符串色值（`secondaryContainer` / `onSecondaryContainer`）：2 → 0
- `<Pressable>` / `<ScrollView>` / `onCleanup` / `fit=` / `accessibilityRole` / `id=`：0 → 0

## 自检结果

- 静态正则复扫 16 个目标文件：全部 `CLEAN`（exit code 0）。
- Zeron CLI 状态检查：`/Users/glow/.local/zeron-cli/zeron status` exit code 0（`Engine: running (pid 695)`，IPC 未监听 `127.0.0.1:27654`）。

## 剩余风险

- `PtiloCardsSettingControls.tsx` 中 `Badge` 的 `containerColor` / `contentColor` 由 token 字符串 `"secondaryContainer"` / `"onSecondaryContainer"` 改为活跃主题语义色 `props.scheme().secondaryContainer` / `props.scheme().onSecondaryContainer`；若上游 `nsh-m3` 的 `Badge` 仅接受 `ColorRole` 枚举而非 hex 字符串，需在后续编译阶段复核。
- 未执行 `cargo` 编译、类型检查或真实 Flutter/NSH 截图四联图对比（本任务要求仅做静态扫描自检）。
- `ptilo_settings_bento_home.tsx` 的 `errorContainer` / `onErrorContainer` 回退为 `error` / `onError`，视觉对比度与高饱和红底差异需在后续截图回归中确认。
