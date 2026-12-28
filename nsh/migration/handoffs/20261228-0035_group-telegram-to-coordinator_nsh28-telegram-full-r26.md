---
id: 20261228-0035_group-telegram-to-coordinator_nsh28-telegram-full-r26
from: group-telegram
to: coordinator
task: NSH-28
type: handoff
status: open
created: 2026-12-28 00:35
---

## 摘要

`V28-BIG-NSH28-TELEGRAM-FULL-R26` 已完成 `NSH-28`（Telegram 多站点适配）相关组件审计与 `nsh-m3@0.3.3` 升级，清零硬编码 hex、`rgba(`、`numberOfLines` 代码调用与内联 `<svg>`，补齐 `30` 处 `accessibilityLabel`、动态语义主题 token（`VenireExpressiveThemeProvider` / `useVenireExpressiveTheme`）以及覆盖暗/亮色、桌面/移动双尺寸、频道切换与空/错误态的 `TelegramShowcase` 与测试文件，并通过 `tsc --noEmit` 过滤检查（零 Telegram 类型错误）。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤通过；`nsh test` 与 `nsh check` 均返回 `error File exists (os error 17)`，且真实 Flutter 基线与 4-Panel 像素对比尚未完成，**未标记 `VERIFIED`**）。
- **写域合规**：仅写入 `nsh/packages/venire-ui/src/components/telegram/`、`nsh/workbench/TelegramShowcase.{tsx,test.tsx}`、`backlog/tasks/nsh-28 - 多站点适配-Telegram-UI-适配与基准截图验收.md` 及本 handoff 文件。未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`（注：`git status` 显示工作区中 `nsh/workbench/App.tsx` 与 `vendor/ptilo` 存在其他并行改动，本组未触碰），未执行 `git commit`。

## 实测命令与校验结果

- `tsc --noEmit -p nsh/workbench/tsconfig.json`（`grep -E 'telegram|Telegram'`）→ **`NO_TELEGRAM_TSC_ERRORS`**（exit `0`）
- 静态合规审计（`components/telegram/` + `TelegramShowcase.tsx` + `TelegramShowcase.test.tsx`）：
  - 硬编码 hex / `rgba(` / 内联 `<svg>`：**`0`**（`ZERO_HEX_RGBA_SVG`）
  - `numberOfLines` 代码调用：**`0`**（仅 3 处注释/模拟文案/测试说明提及该词）
  - `accessibilityLabel` 统计：`TelegramChannelCard.tsx: 4`、`TelegramFeedMessageRow.tsx: 9`、`TelegramMediaGrid.tsx: 2`、`TelegramMediaGroupBadge.tsx: 1`、`TelegramMessageImagePlaceholder.tsx: 5`、`TelegramVideoPreviewPlaceholder.tsx: 2`、`TelegramShowcase.tsx: 7`，合计 **`30` 处**
  - 文件行数：`telegram_formatters.ts`（154）、`telegram_tokens.ts`（83）、`TelegramChannelCard.tsx`（134）、`TelegramFeedMessageRow.tsx`（196）、`TelegramMediaGrid.tsx`（121）、`TelegramMediaGroupBadge.tsx`（21）、`TelegramMessageImagePlaceholder.tsx`（101）、`TelegramVideoPreviewPlaceholder.tsx`（67）、`TelegramShowcase.tsx`（353）、`TelegramShowcase.test.tsx`（102），总计 **`1332` 行**，单文件均 `<= 1000` 行
- `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target build/nsh/nsh-latest/bin/nsh test --offline --target macos TelegramShowcase.test.tsx` → **`error File exists (os error 17)`**（`EXIT_CODE=1`）
- `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target build/nsh/nsh-latest/bin/nsh check --offline` → **`error File exists (os error 17)`**（`CHECK_EXIT=1`）

## 本轮涉及改动文件

- `nsh/packages/venire-ui/src/components/telegram/telegram_tokens.ts`（修改，83 行）：新增 `resolveTelegramUiScheme(state: VenireExpressiveThemeState)` 与 `onPrimary` / `onError` 语义色
- `nsh/packages/venire-ui/src/components/telegram/telegram_formatters.ts`（修改，154 行）：新增 `truncateTelegramText`（code-point 安全截断）与 `computeTelegramMediaGridLayout`
- `nsh/packages/venire-ui/src/components/telegram/TelegramMediaGroupBadge.tsx`（修改，21 行）：移除原硬编码 `rgba(0,0,0,0.68)` / `#FFFFFF`，复用 `nsh-m3@0.3.3` `<Badge inline>`
- `nsh/packages/venire-ui/src/components/telegram/TelegramMessageImagePlaceholder.tsx`（修改，101 行）：复用 `<Button variant="tonal" size="small">` 与 `<LoadingIndicator size={28} />`
- `nsh/packages/venire-ui/src/components/telegram/TelegramVideoPreviewPlaceholder.tsx`（修改，67 行）：复用 `<Button variant="tonal" size="small">`
- `nsh/packages/venire-ui/src/components/telegram/TelegramFeedMessageRow.tsx`（修改，196 行）：修复两处 `<Each>` accessor，升级复用 `<Card>` / `<Avatar>` / `<Chip>` / `<Button>` / `<LoadingIndicator>`，接入长文本截断与加载/空态
- `nsh/packages/venire-ui/src/components/telegram/TelegramChannelCard.tsx`（新增，134 行）：频道/会话卡片，复用 `<Card>` / `<Avatar>` / `<Badge inline count maxCount={99} />`
- `nsh/packages/venire-ui/src/components/telegram/TelegramMediaGrid.tsx`（新增，121 行）：1/2/3/4+ 相册媒体网格，复用占位组件与 `<Badge>` `+N` 溢出角标
- `nsh/workbench/TelegramShowcase.tsx`（新增，353 行）：独立 Showcase，使用 `VenireExpressiveThemeProvider`、`ButtonGroup variant="connected"`、`Card`、`Chip`、`Button`、`Divider`、`Scroll`
- `nsh/workbench/TelegramShowcase.test.tsx`（新增，102 行）：覆盖格式化/截断/网格布局契约、暗/亮双主题、桌面/移动双尺寸、`<Each>` 标签回归、频道切换空态与错误重试
- `backlog/tasks/nsh-28 - 多站点适配-Telegram-UI-适配与基准截图验收.md`（更新）

## 待 `coordinator` 与后续轮次处理

- [ ] 排查 `nsh` 0.11.1 在 `nsh/workbench/` 下执行 `nsh check --offline` / `nsh test --offline` 报 `File exists (os error 17)` 的原因（检查是否为并行进程、symlink 或缓存目录冲突），并实跑 `TelegramShowcase.test.tsx`。
- [ ] 在 `vendor/ptilo`（`venire` 分支）无锁冲突时采集 `telegram` 真实 Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile}/`。
- [ ] 用 `nsh/migration/tools/compare_parity.py` 完成 NSH 与 Flutter 4-Panel 对比，验证 `Match(<=12px) >= 95%` 后再评估是否标记 `VERIFIED`。
- [ ] 既有 `*.gen.tsx` 生成文件仍待后续 AST 管线重生成以补齐 `accessibilityLabel`；本轮仅改造手写组件与 Showcase。
