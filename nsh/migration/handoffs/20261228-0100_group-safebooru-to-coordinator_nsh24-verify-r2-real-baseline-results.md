---
id: 20261228-0100_group-safebooru-to-coordinator_nsh24-verify-r2-real-baseline-results
from: worker
to: coordinator
task: NSH-24
type: verification-result
status: partial
created: 2026-12-28 01:00
---

## 摘要

已由 worker 按官方 Zeron CLI `tool call run_command` 在 `glow-air` 接续完成 NSH-24（Safebooru）真实 Flutter 全应用基线采集、NSH 独立探针验证与正式 4-Panel 对比。**结果：`PARTIAL`，不标 `VERIFIED`**：桌面 `Match(<=12px)=72.5%`、移动 `83.1%`，均低于 `>=95%` 验收门槛；主要差异为 NSH `PtiloSiteHomeView` 尚未实现 Flutter 的搜索输入栏、Booru 过滤胶囊行与移动顶栏对齐。未修改共享热点文件、未提交、未改任务卡状态。

## 实测命令、退出码与代码修复

1. `/Users/glow/.local/zeron-cli/zeron status` → exit 0（`Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654`）。
2. 共享组件修复（两处最小改动，非 coordinator-only 热点）：
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx:6`：`import { Canvas, type CanvasRenderingContext2D } from "nsh";`，消除 TS2304（同时解除 NSH-23 `nsh check` 阻塞）。
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：`resolveSiteDockLayout` 在无单站覆写且 `archetype === "booru" || "comic"` 时按 `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:45-63` 返回默认移动 Dock `["recommend","search","library","downloads","me"]`，同步解 NSH-23/24/25/26/27/30 同一根因。
3. 探针独立目录 `nsh/migration/screenshots/safebooru_24r3_probe`：
   - 新增 `tsconfig.json`（`extends: "./.nsh/tsconfig.json"`）。
   - `nsh check --offline` → exit 0（`✓ No type errors in .`）。
   - `nsh build --offline` → exit 0（`52.6 KB js, 161.0 KB bytecode, 65ms`）。
   - `nsh test --offline --target macos Probe.test.tsx` → exit 0（`2 tests: 2 passed, 0 failed`；含 safebooru 移动 Dock 5 项与中文标签、danbooru 覆写、pixiv 默认回归断言）。
4. 真实 Flutter 全应用基线（cwd `vendor/ptilo/flutter`，`PINGFANG=/System/Library/AssetsV2/com_apple_MobileAsset_Font8/86ba2c91f017a3749571a82f2c6d890ac7ffb2fb.asset/AssetData/PingFang.ttc`，`PROBE_DIR=.../safebooru_24r3_probe`）：
   - 重写独立探针 `flutter_probe.dart`：挂载真实 `PtiloInteractiveWorkspace` + `XFixture`（`initialWorkspaces` 预置 Safebooru 工作区）+ `VenireQjsPluginHostRegistry` 的 `_SafebooruHost`，与 `ptilo_site_home_test.dart` / `ptilo_x_navigation_test.dart` 的真实生产 widget 挂载方式一致。
   - `flutter test --no-pub -r expanded "$PROBE_DIR/flutter_probe.dart"` → **exit 0**，`00:05 +2: All tests passed!`（原生 hook 冷编约 32 分钟，编译完成后复跑 12.2s）。
   - 真实原图尺寸：`flutter/desktop.png` **1920×1209**、`flutter/mobile.png` **585×1209**（与 AC #1 完全一致）。
   - 已落盘官方基线：`nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png`、`.../mobile/safebooru_dark_latest.png`。
5. NSH 原图（cwd `safebooru_24r3_probe`，`nsh test --offline --target macos Probe.test.tsx`）：
   - `nsh/desktop.png` 1920×1210、`nsh/mobile.png` 780×1612（macOS 目标 DPR=2，`compare_parity.py` 归一到 Flutter 基线尺寸）。
6. `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py` → exit 0：
   - 桌面：`MAE=8.59`，`Match(<=12)=72.5%` → `nsh/migration/screenshots/safebooru_24r3_probe/compare/safebooru_desktop_4panel.png`
   - 移动：`MAE=8.57`，`Match(<=12)=83.1%` → `nsh/migration/screenshots/safebooru_24r3_probe/compare/safebooru_mobile_4panel.png`

## 4-Panel 目视差异（未达 95% 门槛的具体原因）

- 桌面：Flutter 左侧为完整工作区侧栏（站点头 `Safebooru / Safebooru DAPI`、工作区气泡、快捷站点、定制项），NSH 为简化 5 项竖轨；Flutter 主区含 `搜索` 标题、搜索输入栏、`Safebooru / Latest / General / Filter` 过滤胶囊行与 `0 results`，NSH 主区为 `最新 / 最高分` 顶栏与 `搜索 / 瀑布流` 按钮，缺搜索输入与胶囊行。
- 移动：Flutter 顶栏含搜索输入与过滤胶囊行，NSH 顶栏为 `Safebooru / Booru` + `最新 / 最高分`；移动 Dock 5 项（`首页 / 搜索 / 收藏 / 下载 / 我的`）已与 Flutter 移动 Dock 图标数量和位置基本对齐，但选中态为 `首页` 而非 Flutter 的 `搜索`。

## 边界与剩余步骤

- 未改：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/nsh-24*.md`、`flutter/`、`vendor/`；未执行 `git commit`。
- 下一步：若继续推进 NSH-24 至 `VERIFIED`，需在 `PtiloSiteHomeView` 及站点外壳补齐搜索输入栏与 Booru 过滤胶囊行、对齐左右栏布局与顶栏，再按相同命令复跑至桌面/移动 `Match(<=12px) >= 95%`；当前不得标为 `VERIFIED`。
