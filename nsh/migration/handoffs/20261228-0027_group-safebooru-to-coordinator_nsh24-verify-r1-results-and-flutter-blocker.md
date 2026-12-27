---
id: 20261228-0027_group-safebooru-to-coordinator_nsh24-verify-r1-results-and-flutter-blocker
from: group-safebooru
to: coordinator
task: NSH-24
type: blocker
status: open
created: 2026-12-28 00:27
---

## 摘要

已完成 `NSH-24`（Safebooru）通过 Zeron CLI / Zeron MCP（`glow-air`）的本地环境核验、独立探针 `nsh check`/`build`/`test` 实测、目标基线目录创建以及 `compare_parity.py` 四联图链路验证（`REF-ONLY`）。因本机 `vendor/ptilo/flutter` 正有 **4 个并行 `flutter test` 进程**争抢 `zephyr`/`windcore` 原生 hook 编译，且 `safebooru_24r3_probe` 移动端探针截图尺寸与 AC #1 不一致、移动端 Dock 回退测试失败，本轮**严禁标为 `VERIFIED`**（当前状态：`PARTIAL / BLOCKED`）。未改共享热点文件、未改任务卡状态、未杀他人进程、未提交。

## 实测命令与结果

1. **Zeron CLI 状态核验**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`（经由 Zeron MCP `run_command`，设备 `glow-air`）
   - 退出码：`0`
   - 关键输出：`Engine: running (pid 47117)`、`IPC: listening on 127.0.0.1:27654`、`Mode: synced`。
2. **并行宿主争抢检查（`ps aux`）**：
   - 检测到以下并行任务正在运行，按串行原则**未启动第 5 个 `flutter test`，亦未终止他人进程**：
     - `pid 59215`：`flutter test test/sites-platforms/ptilo_telegram_page_test.dart --reporter compact`
     - `pid 63175`：`flutter test --no-pub test/sites-platforms/_tmp_rule34_capture_test.dart`
     - `pid 67034`：`flutter test --no-pub test/sites-platforms/_tmp_realbooru_capture_test.dart`
     - `pid 70089`：`flutter test --no-pub test/sites-platforms/_tmp_anime_pictures_capture_test.dart`
     - `pid 70371`：`cargo build --manifest-path .../vendor/rossi/rust/Cargo.toml --package windcore --target aarch64-apple-darwin --target-dir .../.dart_tool/hooks_runner/shared/zephyr/build/7ad245dadc/target --features host-fronting`
     - `pid 61822` / `62031`：`nsh test --offline`（`nsh/workbench`）
     - `pid 67842` / `68529`：`nsh dev App.tsx`（`nsh/workbench`，`/Volumes/BOX/nsh-target`）
     - `pid 63352`：`rustc --crate-name nsh_base`（`nsh/workbench/target/debug`）
   - 同时确认 `nsh/migration/screenshots/flutter_latest/{realbooru,rule34,wallhaven}/{desktop,mobile}/` 均为空目录，尚无真实 Booru 站点 Flutter 基线图。
3. **NSH 独立探针检查 / 构建 / 无头测试**（`cwd: nsh/migration/screenshots/safebooru_24r3_probe`，`PATH=/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
   - `nsh check --offline`：**失败（退出码 `1`）**
     - 报错：`error .../safebooru_24r3_probe has no tsconfig.json: nsh init .../safebooru_24r3_probe adds one`
   - `nsh build --offline`：**通过（退出码 `0`）**
     - 输出：`✓ Built App.tsx into .nsh/out (52.3 KB js, 160.5 KB bytecode, 259ms)`
   - `nsh test --offline Probe.test.tsx`：**失败（退出码 `1`，`0 passed, 2 failed`，`199ms`）**
     - `✗ Safebooru empty workspace (94ms)`：`a screenshot needs a real platform, which draws the app: run the test with --target`（屏幕文本已渲染：`"首页", "发现", "搜索", "我的", "设置", "Safebooru", "Booru", "最新", "最高分", "搜索", "瀑布流"`）
     - `✗ Safebooru mobile dock fallback (0ms)`：`expected "recommend,discover,me" to be "recommend,search,library,downloads,me"`（`Probe.test.tsx:13:87`）
   - `nsh test --offline --target macos Probe.test.tsx`：**工具异常中断（未拿到退出码）**
     - Zeron MCP 返回：`MCP server internal error (-32603): the server exited during startup or execution, closed its pipe, or hit a lock or sandbox error.`（高并发负载/超时背景下发生）。
4. **既有 NSH 探针截图尺寸检查**：
   - `nsh/migration/screenshots/safebooru_24r3_probe/nsh/desktop.png`：`1920 × 1210`（`RGBA`）
   - `nsh/migration/screenshots/safebooru_24r3_probe/nsh/mobile.png`：`780 × 1548`（`RGBA`，**注意**：AC #1 移动端目标尺寸为 `585 × 1209`，需在后续正式重采时对齐）
5. **4-Panel 对比链路验证（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）**：
   - 已创建目标基线目录：`nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/`（当前为空，未写入伪造截图）。
   - **仅作跨站管道参考（`REF-ONLY`，非 Safebooru 真实 Flutter 基线，不计入 `Match(<=12px) >= 95%` 验收）**：
     - 桌面端（`flutter_latest/ptilo/desktop/tab-recommend.png` vs `safebooru_24r3_probe/nsh/desktop.png`）：`MAE=87.38`，`Match(<=12)=28.9%` → `nsh/migration/screenshots/safebooru_24r3_probe/compare/ref_pixiv_vs_safebooru_desktop_4panel.png`（退出码 `0`）
     - 移动端（`flutter_latest/ptilo/mobile/tab-recommend.png` vs `safebooru_24r3_probe/nsh/mobile.png`）：`MAE=85.66`，`Match(<=12)=30.0%` → `nsh/migration/screenshots/safebooru_24r3_probe/compare/ref_pixiv_vs_safebooru_mobile_4panel.png`（退出码 `0`）

## 涉及改动文件

- 新建空基线目录：`nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/`
- 新增四联图链路参考输出：`nsh/migration/screenshots/safebooru_24r3_probe/compare/ref_pixiv_vs_safebooru_{desktop,mobile}_4panel.png`
- 新增本交接文件：`nsh/migration/handoffs/20261228-0027_group-safebooru-to-coordinator_nsh24-verify-r1-results-and-flutter-blocker.md`
- **未修改**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/packages/venire-ui/src/components/sites/*`、`backlog/tasks/nsh-24*.md`、`flutter/`、`vendor/`。未执行 `git commit`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **串行释放截图宿主后补采 Safebooru 真实 Flutter 基准截图（AC #1）**：待 `telegram`/`rule34`/`realbooru`/`anime_pictures` 释放 `vendor/ptilo/flutter` 的 `zephyr`/`windcore` hook 锁后，用 `safebooru_24r3_probe/flutter_probe.dart` 串行采集 `1920×1209` 与 `585×1209` 落盘至 `nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/`，并在完成后删除临时 `_tmp_safebooru_capture_test.dart`。
- [ ] **协调修复共享 Dock 回退与 `PtiloSiteGlyph.tsx`**：
  - `resolveSiteDockLayout` Booru 默认移动 Dock 5 项回退（当前返回 `"recommend,discover,me"`，期望 `"recommend,search,library,downloads,me"`），与 `NSH-23` 存在潜在重叠，需串行合入。
  - `PtiloSiteGlyph.tsx` 存在既有 `TS2304`（`CanvasRenderingContext2D`），见 `20261228-0020_group-wallhaven-to-coordinator_nsh23-verify-r1-results-and-flutter-blocker.md`。
- [ ] **对齐 NSH 移动端探针尺寸并重跑正式 4-Panel 验收**：补齐 `safebooru_24r3_probe/tsconfig.json`，将移动端截图尺寸从 `780×1548` 对齐为 `585×1209`（或在主机空闲时运行 `--target macos`），与真实 Safebooru Flutter 基准对比验证 `Match(<=12px) >= 95%`。
