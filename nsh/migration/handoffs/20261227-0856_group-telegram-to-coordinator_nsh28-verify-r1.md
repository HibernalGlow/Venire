---
from: group-telegram
to: coordinator
date: 2026-12-27 08:56 PST (2026-12-28 00:56 CST)
task_ids:
  - NSH-28
status: blocked-partial
---

# NSH-28 Telegram 自主验证 R1（V27N-W28-VERIFY-R1）实测与阻塞报告

## 1. 任务卡片与边界核对
- **卡片**：`backlog/tasks/nsh-28 - 多站点适配-Telegram-UI-适配与基准截图验收.md`（`ordinal: 28000`，`status: To Do`，未修改任务状态）
- **盘点基线交接**：`nsh/migration/handoffs/20261227-0801_group-telegram-to-coordinator_nsh28-ui-diff-inventory.md`（未覆盖）
- **前置依赖**：`NSH-13` / `NSH-14`（仍存在重号歧义；见盘点交接）
- **热点与隔离边界**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、共享组件或他组 Lane；未执行 `git commit`；临时 Flutter 截图脚本已删除，`vendor/ptilo` 未残留本组文件。
- **验证结论**：**NOT VERIFIED（未达到 VERIFIED 门槛）**——NSH 独立端验证与 macOS 截图已完成并通过，但真实 Flutter 测试与 Flutter 生产截图被工作区共享 native-assets 构建锁阻塞，尚缺 Flutter 原图与 4-Panel 实测指标。

## 2. 实测命令与结果汇总

| 序号 | 命令 | 退出码 | 结果 / 关键输出 |
| --- | --- | --- | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status`（经 Zeron MCP） | `0` | `Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654` |
| 2 | `git -C vendor/ptilo log -1 --format="%ci %h %d %s"` | `0` | `2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire)` |
| 3 | `nsh test --offline`（目录 `nsh/migration/ptilo_ast/lanes/H`） | `1` | `1 passed, 4 failed`（Lane H `App.tsx:1` 导入不存在的 `ScrollView`；属他组未改动） |
| 4 | `nsh test --offline --target macos TelegramRealParity.test.tsx`（目录 `nsh/migration/screenshots/group_multisite_telegram_real`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`） | `0` | **`2 passed, 0 failed` (2.0s)**；生成 3 张 NSH macOS 真实渲染截图 |
| 5 | `flutter test --no-pub test/sites-platforms/ptilo_telegram_page_test.dart test/sites-platforms/ptilo_telegram_navigation_test.dart --reporter compact` | `1` | **阻塞超时（5m）**：`TimeoutException after 0:05:00.000000: Could not acquire the lock to /Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/zephyr/.lock` |
| 6 | `flutter test --no-pub ... test/sites-platforms/_tmp_telegram_baseline_capture_test.dart --reporter compact` | `1` | **同锁阻塞超时（5m）**：持有者为并行进程 PID `89958`（`cargo build --manifest-path .../vendor/rossi/rust/Cargo.toml --package windcore --features host-fronting`，自 00:36 起持续编译 >20 分钟）；脚本与 `flutter_*.log` 已清理 |
| 7 | `/Users/glow/.local/bin/uv run --no-project --with pillow python3 -c "import PIL; print('PIL', PIL.__version__)"` | `0` | `PIL 13.0.0` 就绪（系统 `python3` 缺 `PIL`，`compare_parity.py` 需经 `uv` 运行） |

## 3. 本轮已落盘产物（独立目录）
- NSH 独立零原生依赖 Parity Harness（未改共享代码）：
  - `nsh/migration/screenshots/group_multisite_telegram_real/nsh.json`
  - `nsh/migration/screenshots/group_multisite_telegram_real/App.tsx`
  - `nsh/migration/screenshots/group_multisite_telegram_real/TelegramRealParity.tsx`
  - `nsh/migration/screenshots/group_multisite_telegram_real/TelegramRealParity.test.tsx`
- NSH 真实 macOS 渲染截图（暗色 `ptiloSage`、`FREYA_PTILO_DEFAULTS`、固定时间 `2026-12-27 12:00`）：
  - `nsh/migration/screenshots/group_multisite_telegram_real/nsh/telegram_desktop_dark.png`（`1920×1208`，已目视核验）
  - `nsh/migration/screenshots/group_multisite_telegram_real/nsh/telegram_desktop_dark_feed.png`（`1920×1208`）
  - `nsh/migration/screenshots/group_multisite_telegram_real/nsh/telegram_mobile_dark.png`（`780×1612`，对应 `390×806` 逻辑尺寸 / `585×1209` 等比，已目视核验底部 4-Tab 悬浮 Dock）
- Flutter 基线原图与 4-Panel 对比图：
  - `nsh/migration/screenshots/flutter_latest/telegram/desktop/telegram_chats_dark.png`：**未生成（锁阻塞）**
  - `nsh/migration/screenshots/flutter_latest/telegram/mobile/telegram_chats_dark.png`：**未生成（锁阻塞）**
  - `nsh/migration/screenshots/group_multisite_telegram_real/compare/telegram_{desktop,mobile}_dark_4panel.png`：**未生成（缺 Flutter 原图）**
  - 4-Panel 指标（`MAE` / `Match(<=12px)`）：**未测得（不得虚报）**

## 4. 实测发现的共享组件缺陷（上报协调，未擅自修改）
1. **`nsh/packages/venire-ui/src/components/telegram/TelegramFeedMessageRow.tsx:184`（运行时崩溃）**：
   - `TelegramFeedStatePane` 中 `<Each of={props.items()} key="id">{(item) => <TelegramFeedMessageRow item={item} ... />}</Each>` 未按 NSH 0.11 `<Each>` accessor 约定调用 `item()`，在切换至信息流视图时实测抛出：
     `Error: cannot read property 'slice' of undefined at TelegramFeedMessageRow.tsx:60:14`。
2. **`nsh/packages/venire-ui/src/components/telegram/TelegramFeedMessageRow.tsx:101`（标签渲染错误）**：
   - `<Each of={props.item.tags ?? []} key="self">{(tag) => ... `#${tag}`}</Each>` 未调用 `tag()`，实测渲染为 `#function () { [native code] }`。
3. **`nsh/migration/ptilo_ast/lanes/H/App.tsx:1`（编译失败，他组资产）**：
   - 导入不存在的 `ScrollView` from `"nsh"`，导致 Lane H `nsh test --offline` 失败（`1 passed, 4 failed`）。

## 5. 解除阻塞后的剩余步骤
1. 待工作区共享 Rust hook 构建进程（PID `89958` `cargo build --package windcore`）释放 `/Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/zephyr/.lock` 后，串行执行：
   - `cd vendor/ptilo/flutter && flutter test --no-pub test/sites-platforms/ptilo_telegram_page_test.dart test/sites-platforms/ptilo_telegram_navigation_test.dart --reporter compact`
   - 采集真实 Flutter `PtiloInteractiveWorkspace` Telegram 桌面端 `1920×1209` 与移动端 `585×1209` 截图至 `nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile}/telegram_chats_dark.png`（同暗色 `ptiloSage` 主题、同 4 会话样本与 `2026-12-27 12:00` 固定时间，并立即删除临时测试文件）。
2. 使用 `uv run --no-project --with pillow python3 nsh/migration/tools/compare_parity.py` 生成桌面端与移动端 4-Panel 对比图并按 `Match(<=12px) >= 95%` 门槛迭代对齐。
3. 协调修复 `TelegramFeedMessageRow.tsx` 第 101/184 行 `<Each>` accessor 调用并补齐 `venire-ui/src/index.ts` 导出。
