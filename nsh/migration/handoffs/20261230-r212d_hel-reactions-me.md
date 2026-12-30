# V29-R212D-HEL-REACTIONS-ME 回执

- **任务编号**: `V29-R212D-HEL-REACTIONS-ME`
- **范围**: `reactions` + `me` 分片，严格限定 17 个文件（实际改动 14 个文件；3 个文件无需改动）。
- **完成时间**: 2026-12-30（本地）
- **约束遵循**: 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` 或 `git commit`；未运行 `cargo` 或全仓测试。

## 文件清单（17 文件）

### 已改动（14）
1. `nsh/packages/venire-ui/src/components/me/ptilo_following_users_dialog.tsx`
2. `nsh/packages/venire-ui/src/components/me/ptilo_me_content_widgets.tsx`
3. `nsh/packages/venire-ui/src/components/me/ptilo_me_control_widgets.tsx`
4. `nsh/packages/venire-ui/src/components/me/ptilo_me_dialogs.tsx`
5. `nsh/packages/venire-ui/src/components/me/ptilo_me_page.tsx`
6. `nsh/packages/venire-ui/src/components/reactions/PtiloReactionRatingItem.tsx`
7. `nsh/packages/venire-ui/src/components/reactions/ptilo_keep_vault_header_controls.tsx`
8. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_batch_dialogs.tsx`
9. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_custom_emoji_sheet.tsx`
10. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_filter_section.tsx`
11. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_inline_row.tsx`
12. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_picker_sheet.tsx`
13. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_store.tsx`
14. `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_wheel_settings_section.tsx`

### 无需改动（3）
15. `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`（仅包含 `MeColorScheme` 类型字段 `errorContainer` / `onErrorContainer` 赋值与字符串 `accessibilityLabel`）
16. `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgetsParts.tsx`（仅包含 `PtiloMeWidgetCardShell` 组件 prop `id=`、`MeColorScheme` 十六进制色字段及字符串 `accessibilityLabel`）
17. `nsh/packages/venire-ui/src/components/me/me_tokens.ts`（仅包含 `MeColorScheme` 接口与 M3 十六进制色定义）

## 禁用 API 静态扫描计数（改动前 → 改动后）

| 检查项 | 改动前 | 改动后 | 说明 |
| --- | ---: | ---: | --- |
| `<Each>` / `</Each>` 标签 | 44 | 0 | 全部改为 `.map()`，同时移除 `Each` 导入（0 残留） |
| `<If>` / `</If>` 标签 | 8 | 0 | 全部改为三元条件 `cond ? (...) : null` |
| JSX `key=` 属性 | 23 | 1（非 JSX） | 剩余 1 处为 `ptilo_reaction_picker_sheet.tsx:127` 局部变量 `const key = ...` |
| `<Pressable>` | 0 | 0 | 无命中 |
| `<ScrollView>` | 0 | 0 | 无命中（已使用 `Scroll`） |
| `onCleanup` | 0 | 0 | 无命中 |
| `numberOfLines=` | 0 | 0 | 无命中 |
| `<Image fit=>` | 0 | 0 | 已在 `ptilo_reaction_store.tsx` 的 `<Image>` `style` 中补齐 `objectFit: "cover"` |
| `outline`（`colors.outline`） | 2 | 0 | `ptilo_keep_vault_header_controls.tsx` 与 `ptilo_reaction_batch_dialogs.tsx` 已改为 `colors.outlineVariant` |
| `accessibilityRole=` | 0 | 0 | 无命中 |
| 裸写 `tertiaryContainer` / `onTertiaryContainer` 字符串 | 0 | 0 | 无命中 |
| 裸写 `errorContainer` / `onErrorContainer` 字符串 | 0 | 0 | 无命中 |
| `errorContainer` / `onErrorContainer` 字段引用 | 8 / 8 | 8 / 8 | 均为 `MeColorScheme` / `VenireDetailScheme` 类型字段（十六进制色值），非非法 JSX 属性或裸 token 字符串 |
| `id=` 组件 prop | 4 | 4 | 均为 `PtiloMeWidgetCardShell` 组件入参 `id={props.placement.id}`，非 DOM `id=` |
| `accessibilityLabel={...}`（函数型箭头函数） | 0 | 0 | 48 处表达式均为 `string` / 模板字符串 / `string` 返回值函数调用，无 `() =>` |

## 变更统计（`git diff --stat` 限定 17 文件）

- `14 files changed, 520 insertions(+), 611 deletions(-)`

## 自检与验证结果

- **静态扫描**: Python 正则脚本前后对比退出码 `0`；禁用标签与过时 API（`<Each>`/`<If>`/JSX `key=`/`colors.outline`）已清零。
- **Zeron CLI**: 执行 `/Users/glow/.local/zeron-cli/zeron status` 返回 `/bin/sh: /Users/glow/.local/zeron-cli/zeron: Operation not permitted`（退出码被 `|| true` 吞为 `0`，当前会话未连接 `/Users/glow/.local/zeron-cli` 与 `/Users/glow/.zeron`）。
- **构建/截图/parity**: 按本单「不跑 cargo、不跑全仓测试」限制未运行 TypeScript/cargo 构建、终端截图与 `compare_parity.py` 四联图。

## 剩余风险

1. 本次仅做静态扫描与逐块 diff 核对，未执行 `tsc` / NSH 编译器验证及运行时截图回归；后续统一由调度/CI 或授权 Zeron 终端跑编译与 `compare_parity.py`。
2. `PtiloMeWidgetCardShell` 仍依赖 `id` prop，`MeColorScheme` 与 `VenireDetailScheme` 仍定义 `errorContainer` / `onErrorContainer` 字段（因超出本分片 17 文件边界且属类型契约，未擅自删除）。
3. `ptilo_following_users_dialog.tsx`、`ptilo_keep_vault_header_controls.tsx`、`ptilo_reaction_picker_sheet.tsx` 在三元表达式分支内直接调用 `.map()`（JSX 合法），建议在下次编译校验中确认 NSH TSX 转换器兼容性。
