# Handoff: V29-R236-HEL-NSH-15 (`NSH-15` Pawchive 实机验证与 R236 隔离四联图对照)

- **时间**: 2026-12-31 08:25 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-15`
- **方向**: worker (`@group-pawchive`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-15 - 多站点适配-Pawchive-UI-适配与基准截图验收.md`（`ordinal: 15000`，依赖 `NSH-13` / `NSH-14`，原状态 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（本轮已在 `glow-air` 通过 Zeron MCP 真实跑通 `nsh test --target macos --offline PawchiveM3Parity.test.tsx` 2/2 通过并产出 7 张新鲜截图与 2 张诊断四联图；因 `nsh/migration/screenshots/flutter_latest/pawchive/` 真实 Pawchive Flutter 基准截图仍缺失，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与文件

遵循并行隔离与不覆盖原则，本轮所有产物全部落在独立目录 `nsh/migration/screenshots/group_pawchive_r236/`（未覆盖原 `group_pawchive/`、未触碰任何共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_pawchive_r236/nsh.json`
   - 参照已完成的 NSH-21（`group_aibooru_r230/`）采用零依赖 `resolve.alias` shim 配置，避开 `nsh-m3: 0.3.3` 在 `.nsh` 缓存/锁下的离线冲突。
2. `nsh/migration/screenshots/group_pawchive_r236/nsh-m3.shim.tsx`
   - 在 `group_aibooru_r230/nsh-m3.shim.tsx` 基础上补齐 `AppBar`、`NavigationRail`、`NavigationRailItem`、`NavigationBar`、`NavigationBarItem`、`Chip(closeable/onClose)` 与 `ThemeProvider(seed/scheme/appearance)`，并收紧窄屏 `AppBar` 与 `ButtonGroupItem` 横向间距，使移动端 `293pt` 视口完整容纳 `最新 / 日榜 / 周榜 / 月榜` 四项 Tab。
3. `nsh/migration/screenshots/group_pawchive_r236/PawchiveM3SiteHome.tsx`
   - 复制自 `group_pawchive/PawchiveM3SiteHome.tsx` 并修复两处实测渲染缺陷：
     - 提高作品卡片最小高度（桌面 `>=210pt`、移动 `>=190pt`），并将移动端卡片宽度从 `130pt` 调整为 `265pt`，彻底消除标题/标签上下裁切；
     - 将测试状态控制条改为 `left: 0, right: 0, flexWrap: "wrap"`，确保 `toggle-theme` 在移动端 `293pt` 视口下不越界。
4. `nsh/migration/screenshots/group_pawchive_r236/nsh/`（7 张新鲜截图）：
   - `pawchive_m3_desktop_dark_latest.png` (497,281 B, `1920x1208`)
   - `pawchive_m3_desktop_dark_day_date.png` (454,909 B)
   - `pawchive_m3_desktop_dark_creators.png` (222,824 B)
   - `pawchive_m3_desktop_light_latest.png` (415,327 B)
   - `pawchive_m3_mobile_dark_latest.png` (191,489 B, `586x1208`)
   - `pawchive_m3_mobile_dark_day.png` (152,760 B)
   - `pawchive_m3_mobile_light_latest.png` (192,384 B)
5. `nsh/migration/screenshots/group_pawchive_r236/compare/`（2 张诊断四联图，**仅同原型 Ptilo `tab-following` 参考，非真实 Pawchive 基线**）：
   - `pawchive_vs_ptilo_following_ref_desktop_4panel.png` (`7740x1265`)
   - `pawchive_vs_ptilo_following_ref_mobile_4panel.png` (`2400x1265`)

## 2. 执行命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status`（本地回环开启）→ `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
- 沙箱 `client:run_command` 直跑 `nsh test` → `exit_code: 1`（`cannot start a dev server: Operation not permitted (os error 1)`，已改走 Zeron MCP `run_command`）
- **Zeron MCP (`glow-air`) 跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PawchiveM3Parity.test.tsx`**：
  - 首轮 → `exitCode: 1`（1/2 通过；移动端 `130pt` 卡片裁切了 `"2026-12 Character Sheet (3P)"`）
  - 次轮（调整卡片最小高度与移动端宽度后）→ `exitCode: 1`（1/2 通过；移动端 `id:toggle-theme` 越出 `293pt` 左边界）
  - **终轮（控制条 `left: 0, right: 0, flexWrap: "wrap"` 后）→ `exitCode: 0`（`✓ 2 tests: 2 passed, 0 failed (9.5s)`）**
- **诊断四联图**：
  - `uv` 在当前 shell 未入 `PATH`（`exit_code: 127`），已使用受管 `python3 nsh/migration/tools/compare_parity.py` 实跑 → `exit_code: 0`：
    - Desktop（vs `flutter_latest/ptilo/desktop/tab-following.png`）：**`MAE=64.00, Match(<=12)=23.2%`**
    - Mobile（vs `flutter_latest/ptilo/mobile/tab-following.png`）：**`MAE=66.30, Match(<=12)=19.8%`**

## 3. 目检差异与剩余阻塞

1. **真实基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/` 不存在；当前诊断参照图为 Ptilo 主站「关注动态」（含真实插画、画师轮播与右侧详情预览栏），而 Pawchive R236 截图为独立 `creator_archive` 适配台（含账户快捷卡与占位封面），非同构页面，故 `MAE / Match` 仅作布局诊断参考，不代表最终验收分。
2. **本轮已目检修复的 UI 问题**：桌面端 4 张卡片标题、标签与作者/点赞数全部完整无裁切；移动端 `293pt` 顶栏四项 Tab（`最新 / 日榜 / 周榜 / 月榜`）无右溢出，平台筛选 Chip 正常换行，单列全宽卡片与底部 Dock（`首页 / 关注创作者 / 我的`）完整清晰。
3. **待 `coordinator` 推进项**：实机启动 `vendor/ptilo` 切换至 `Pawchive` 采集真实 `flutter_latest/pawchive/{desktop,mobile}/` 基线后，重跑四联图验收（目标 `Match(<=12px) >= 95%`）再推进 AC #1/#3/#4。

## 4. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → 仅见任务前既有的 `M flutter/modules/module_prisma/lib/module_prisma.dart`、`? vendor/ptilo`、`? vendor/rossi`。
- 未修改任何共享热点文件、未覆盖原 `group_pawchive/`、未重启应用、未改系统设置、未执行 `git commit`。
