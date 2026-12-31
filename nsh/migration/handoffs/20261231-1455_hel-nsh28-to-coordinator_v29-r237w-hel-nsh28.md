---
id: 20261231-1455_hel-nsh28-to-coordinator_v29-r237w-hel-nsh28
from: hel-nsh28
to: coordinator
task: NSH-28
type: handoff
status: open
created: 2026-12-31 14:55 +0800
---

## 摘要

完成 `NSH-28`（ordinal `28000`）在 `[V29-R237W-HEL-NSH-28]` 轮次的基线核对、与 `NSH-88`（ordinal `88000`）的协同边界核查、跨文件引用扫描及可执行测试验证。**结论：`BLOCKED` / `PARTIAL`，不得标记 `VERIFIED`**。

核心阻塞与架构前提：
1. **方向已被 `NSH-88` 取代（2026-12-30）**：`backlog/tasks/nsh-88 - Telegram-方向调整-弃用自写-UI-改为桌面端承载完整-Quill-与外置-TDLib-1.8.73.md`（`supersedes: [NSH-28]`）已明确冻结自写 Telegram UI，改为桌面端承载完整 Quill（`HibernalGlow/quill` `venire` 分支）+ 外置 TDLib `1.8.73`（`QUILL_TDJSON_PATH`），移动端零编译；本轮未修改任何冻结中的 Telegram UI 源码，亦未删除任何历史证据。
2. **缺失真实 Flutter 基线截图**：`nsh/migration/screenshots/flutter_latest/telegram/` 不存在，`nsh/migration/screenshots/flutter_latest/ptilo/` 下无 `*tele*` / `*chat*` / `*tg*` 基线图，因此无法以 `compare_parity.py` 产出桌面 `1920×1209` / 移动 `585×1209` 的真实四联图及 `MAE` / `Match(<=12)`。
3. **测试阻塞**：`nsh/workbench` 下 `nsh test --target macos --offline TelegramShowcase.test.tsx` 命中 `error File exists (os error 17)`；既有独立 harness `nsh/migration/screenshots/group_multisite_telegram_real` 下 `TelegramRealParity.test.tsx` 为 `1 passed, 1 failed`（缺少 `nsh-m3` resolve alias）。

## 任务卡与代码现状核对

- **任务卡**：
  - `backlog/tasks/nsh-28 - 多站点适配-Telegram-UI-适配与基准截图验收.md`（`status: To Do`，`ordinal: 28000`，已标注方向被 `NSH-88` 取代、现有代码与 R26 证据冻结保留）
  - `backlog/tasks/nsh-88 - Telegram-方向调整-弃用自写-UI-改为桌面端承载完整-Quill-与外置-TDLib-1.8.73.md`（`status: To Do`，`ordinal: 88000`，`supersedes: [NSH-28]`）
- **`vendor/ptilo` 基线版本**：`2026-12-26 13:16:31 +0800 27bc6bf9c  (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`
  - 参考文件均存在：`ptilo_direct_site_catalog.dart`（18432 B）、`ptilo_site_archetype.dart`（10420 B）、`telegram.svg`（669 B）。
- **共享热点与边界核对（零修改）**：
  - `nsh/workbench/App.tsx`：**600 行**（恰处 `<= 600` 目标上限，本轮未触碰）。
  - `nsh/packages/venire-ui/src/index.ts`：`grep -ni "telegram"` 为 **0 匹配**。
  - 跨文件引用扫描（`nsh/workbench/src`、`nsh/workbench/App.tsx`、`nsh/packages/venire-ui/src`，排除 `components/telegram/`）：`components/telegram|telegram_tokens|telegram_formatters|TelegramShowcase|ptilo_telegram_page` 为 **0 匹配**。
- **冻结自写 Telegram UI 资产（16 + 2 = 18 个文件，合计 `2614` 行，均 `<= 353` 行）**：
  - `nsh/packages/venire-ui/src/components/telegram/`（16 文件）：`TelegramChannelCard.tsx`（134）、`TelegramFeedMessageRow.tsx`（193）、`TelegramMediaGrid.tsx`（116）、`TelegramMediaGroupBadge.tsx`（21）、`TelegramMessageImagePlaceholder.tsx`（101）、`TelegramVideoPreviewPlaceholder.tsx`（67）、`ptilo_telegram_page.tsx`（141）、`telegram_account.tsx`（159，注：mtime 为 `Dec 31 13:02`，非本轮改动）、`telegram_chat_layout.tsx`（139）、`telegram_chats.tsx`（89）、`telegram_formatters.ts`（154）、`telegram_image.tsx`（114）、`telegram_thread.tsx`（276）、`telegram_tokens.ts`（83）、`telegram_video.tsx`（125）、`telegram_work.tsx`（166）。
  - `nsh/workbench/`（2 文件）：`TelegramShowcase.tsx`（353）、`TelegramShowcase.test.tsx`（183）。

## 历史截图与 4-Panel Parity 状态

- `nsh/migration/screenshots/flutter_latest/telegram/`：**不存在**（No such file or directory）。
- `nsh/migration/screenshots/flutter_latest/ptilo/`：**0** 匹配（`*tele*` / `*chat*` / `*tg*`）。
- 既有 NSH 侧历史截图目录 `nsh/migration/screenshots/group_multisite_telegram_real/`：
  - `nsh/telegram_desktop_dark.png`：`1920 x 1208` RGBA PNG（286473 B，2026-12-28 00:45）
  - `nsh/telegram_desktop_dark_feed.png`：`1920 x 1208` RGBA PNG（285461 B，2026-12-28 00:45）
  - `nsh/telegram_mobile_dark.png`：`780 x 1612` RGBA PNG（136543 B，2026-12-28 00:45）
  - `compare/`：**空目录**，无四联图。
- 本轮 `compare_parity.py`：因缺真实 Flutter 同尺寸同主题同状态基线图，**未运行**（无新原图、无四联图、`MAE` / `Match(<=12)` 为 `N/A`）。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出关键行：`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654`；`Mode: synced`。
2. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`
   - 退出码：`1`
   - 错误：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`。
   - 处理：回退使用 `glow-air` 本地直连 shell 执行只读盘点与测试。
3. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TelegramShowcase.test.tsx`
   - 退出码：`1`
   - 输出：`error File exists (os error 17)`。
4. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_telegram_real && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TelegramRealParity.test.tsx`
   - 退出码：`1`（`2 tests: 1 passed, 1 failed (317ms)`）
   - 通过：`TelegramRealParity.test.tsx › NSH-28 Telegram formatters & standalone 4-tab contract (13ms)`
   - 失败：`TelegramRealParity.test.tsx › NSH-28 Telegram Desktop (1920x1209 ratio) & Mobile (585x1209 ratio) parity (84ms)` — `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（命中 `TelegramFeedMessageRow.tsx`、`TelegramMessageImagePlaceholder.tsx`、`TelegramMediaGroupBadge.tsx`、`TelegramVideoPreviewPlaceholder.tsx`）。

## 变更与交接文件

- 新增（仅追加）：`nsh/migration/handoffs/20261231-1455_hel-nsh28-to-coordinator_v29-r237w-hel-nsh28.md`
- 未修改任何源码文件、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、系统设置或运行中应用；未执行 `git commit`。

## 阻塞项与剩余步骤（供 `coordinator` 决策）

- [ ] **方向决策**：`NSH-28` 已被 `NSH-88` 取代，建议 `coordinator` 不再派发 `NSH-28` 自写 UI 截图/适配轮次，转由 `NSH-88` 推进桌面端 Quill + 外置 TDLib `1.8.73` 与退役清单。
- [ ] **若仍需补齐冻结期 `NSH-28` 历史验收证据**：
  1. 排查 `nsh/workbench/` 下 `nsh test --target macos --offline` 触发的 `error File exists (os error 17)`；
  2. 为 `nsh/migration/screenshots/group_multisite_telegram_real/nsh.json`（或新隔离 harness）补齐 `nsh-m3` resolve alias shim，使 UI 渲染测试可独立运行；
  3. 采集真实 Flutter `telegram` 桌面端（`1920×1209`）与移动端（`585×1209`）基线至 `nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile}/`，再用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并核验 `Match(<=12) >= 95%`。
- [ ] **环境项**：核查 Zeron IPC 未监听 `127.0.0.1:27654` 以及非 Zeron agent 会话下 `zeron tool call` 缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 的问题；另注意 `nsh/workbench/App.tsx` 已达 `600` 行上限，后续接入任何新入口需严防超限。
