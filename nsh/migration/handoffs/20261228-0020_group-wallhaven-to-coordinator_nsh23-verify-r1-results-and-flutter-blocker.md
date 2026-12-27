---
id: 20261228-0020_group-wallhaven-to-coordinator_nsh23-verify-r1-results-and-flutter-blocker
from: group-wallhaven
to: coordinator
task: NSH-23
type: blocker
status: open
created: 2026-12-28 00:20
---

## 摘要

已完成 `NSH-23`（Wallhaven）独立 NSH 截图 harness 搭建、无头测试、桌面/移动端截图采集与 `compare_parity.py` 四联图链路验证，但**尚缺真实 Flutter Wallhaven 基准截图**（本机无运行中 Flutter App 且 `vendor/ptilo/flutter` `flutter test` 受并行 `nsh24r3` 原生 hook 编译争抢与 macFUSE `zephyr` Rust hook 时长阻塞），且共享组件 `PtiloSiteGlyph.tsx` 存在 `TS2304` 类型错误。本轮**严禁标为 `VERIFIED`**（当前状态：`PARTIAL / BLOCKED`），未改共享组件、未改热点文件、未改任务卡状态、未提交。

## 实测命令与结果

1. **Zeron CLI 状态核验**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`（经由 Zeron MCP `run_command`，设备 `glow-air`）
   - 退出码：`0`（`60ms`）
   - 关键输出：`Engine: running (pid 47117)`、`IPC: listening on 127.0.0.1:27654`、`build/nsh/nsh-latest/bin/nsh` 存在。
2. **NSH 独立 Harness 类型检查 / 构建 / 无头测试与截图**（目录 `nsh/migration/screenshots/group_multisite_wallhaven_real`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
   - `nsh check --offline`：**失败（退出码 `1`）**
     - 真实报错：`../../../packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx(16,8)` 与 `(42,8)`：`error TS2304: Cannot find name 'CanvasRenderingContext2D'.`
   - `nsh build --offline`：**通过（退出码 `0`）**（含上述 TS warn：`55.6 KB js, 164.5 KB bytecode, 4 assets, 32ms`）
   - `nsh test --offline --target macos WallhavenRealParity.test.tsx`：**通过（退出码 `0`，`1 passed, 0 failed`，`4.4s`）**
     - 实测产出 NSH 截图：
       - `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh/wallhaven_desktop_dark_latest.png`（`1920×1208`）
       - `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh/wallhaven_desktop_dark_day_dated.png`（`1920×1208`）
       - `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh/wallhaven_desktop_light_day.png`（`1920×1208`）
       - `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh/wallhaven_mobile_dark_latest.png`（`586×1208`）
3. **真实 Flutter Wallhaven 基准截图采集尝试**：
   - 命令：`flutter test --no-pub test/sites-platforms/ptilo_site_home_test.dart --plain-name "Gelbooru single feed, alias mirror and visibility at 400.0"`（`cwd: vendor/ptilo/flutter`）
   - 结果：**阻塞超时（`CLIENT_TIMEOUT`）**。
   - 根因证据：本机无预编译 `.app` 且无运行中 Venire/Ptilo Flutter 进程；同时检测到并行任务 `nsh24r3`（PID `51394`/`51573`/`51593`）正在运行 `vendor/ptilo/flutter` 的 `flutter test` 并编译 `.dart_tool/hooks_runner/cnativeapi`，叠加 `/Volumes/BOX` macFUSE 下 `zephyr` Rust hook `-j 1` 冷编约 `397s`。已提前建好目标目录 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/`（当前为空，未写入伪造截图）。
4. **4-Panel 对比链路验证（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）**：
   - 因系统 `python3` 缺 `PIL`，改用 `uv run --no-project --with pillow python` 执行，**退出码 `0`**。
   - **仅作跨站参考（`REF-ONLY`，非 Wallhaven 真实 Flutter 基线，不计入 `>= 95%` 验收）**：
     - 桌面端（`flutter_latest/ptilo/desktop/tab-recommend.png` vs `wallhaven_desktop_dark_latest.png`）：`MAE=84.02`，`Match(<=12)=25.3%` → `nsh/migration/screenshots/group_multisite_wallhaven_real/compare/ref_pixiv_vs_wallhaven_desktop_4panel.png`
     - 移动端（`flutter_latest/ptilo/mobile/tab-recommend.png` vs `wallhaven_mobile_dark_latest.png`）：`MAE=79.44`，`Match(<=12)=22.5%` → `nsh/migration/screenshots/group_multisite_wallhaven_real/compare/ref_pixiv_vs_wallhaven_mobile_4panel.png`
     - 差异说明：跨站页面布局/内容完全不同（Pixiv 推荐流 + 排行榜横条 vs Wallhaven 独立 harness 4 张横屏壁纸样例），仅证明 `compare_parity.py` 与四联图输出链路正常。

## 涉及改动文件（全部隔离在独立目录，零共享文件改动）

- 新增独立目录 `nsh/migration/screenshots/group_multisite_wallhaven_real/`（`nsh.json`、`tsconfig.json`、`App.tsx`、`WallhavenRealParity.tsx`、`WallhavenRealParity.test.tsx`、`assets/`、`nsh/`、`compare/`）
- 新建空基线目录 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/`
- 新增本交接文件 `nsh/migration/handoffs/20261228-0020_group-wallhaven-to-coordinator_nsh23-verify-r1-results-and-flutter-blocker.md`
- **未修改**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/packages/venire-ui/src/components/sites/*`、`backlog/tasks/nsh-23*.md`、`flutter/`、`vendor/`。

## 需要对方处理的事项 / 剩余步骤

- [ ] **串行补采 Wallhaven 真实 Flutter 基准截图（AC #1）**：待 `nsh24r3` 释放 `vendor/ptilo/flutter` 原生 hook 锁或启动实机 Venire/Ptilo Flutter App 后，按 `1920×1209`（桌面端）与 `585×1209`（移动端）落盘至 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/`。
- [ ] **修复共享组件 `PtiloSiteGlyph.tsx` 的 `TS2304` 类型错误**：将 `CanvasRenderingContext2D` 替换为 NSH `Canvas` 提供的上下文类型或兼容声明，使 `nsh check --offline` 恢复 0 error。
- [ ] **协调 NSH-23 / NSH-24 共享组件合入顺序**：统一调度 `site_archetype_config.ts`（`WALLHAVEN_SITE_PRESET` + Booru 默认移动 Dock 5 项回退）、`PtiloSiteGlyph.tsx`（`_gSiteWallhaven`）与 `PtiloSiteHomeView.tsx`（`booruTitleMode: "HIDDEN"` 修复），避免与 NSH-24 并行冲突。
- [ ] **正式 4-Panel 验收（AC #4）**：真实 Wallhaven Flutter 截图落盘后，同尺寸同主题同状态重跑 `WallhavenRealParity.test.tsx` + `compare_parity.py` 验证 `Match(<=12px) >= 95%`。
