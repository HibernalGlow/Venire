---
from: group-realbooru
to: coordinator
date: 2026-12-28 00:35
scope: NSH-25
status: blocked
---

# NSH-25 Realbooru 本地自主验证（V27N-W25-VERIFY-R1）实测与阻塞报告

## 1. 背景与本次目标
- 卡片：`backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md`（`ordinal: 25000`，依赖 `NSH-13`、`NSH-14` 重号卡片）。
- 前序 AC #2 盘点交接：`nsh/migration/handoffs/20261227-2358_group-realbooru-to-coordinator_nsh25-ui-diff-inventory.md`。
- 本次按 `V27N-W25-VERIFY-R1` 要求，通过 Zeron CLI MCP（`glow-air`）在独立目录执行 NSH Realbooru 测试与截图、尝试采集 Flutter 真实 `PtiloSiteHome` 基准截图并执行 4-Panel 对比；未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/packages/venire-ui/src/components/sites/*`），未提交，未标为 `VERIFIED`。

## 2. 实测命令与结果

| 步骤 | 命令（Zeron MCP `glow-air`） | 退出码 / 状态 | 结论与实测细节 |
|---|---|---|---|
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `running (pid 47117)`，`IPC: listening on 127.0.0.1:27654` |
| NSH 独立 Harness 测试与截图 | `export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH" CARGO_TARGET_DIR="/Volumes/BOX/rossi-target" && nsh test --offline --target macos RealbooruRealParity.test.tsx`（目录：`nsh/migration/screenshots/group_multisite_realbooru_real`） | `0`（`4.8s`） | **PASS（1 passed, 0 failed）**；验证 2 个顶栏 Tab（`最新`、`最高分`）、无 `日榜/周榜/月榜/随机/日期`、语义标题、暗/亮色与桌面/移动端布局，落盘 4 张 NSH 真实截图 |
| Pillow / 对比环境验证 | `/Users/glow/.local/bin/uv run --no-project --with pillow python -c "import PIL; print('PIL_OK', PIL.__version__)"` | `0` | `PIL_OK 13.0.0`（`compare_parity.py` 依赖就绪，待 Flutter 真机/Widget 基准图落盘后即可出四联图） |
| Flutter 现有站点测试 | `flutter test test/sites-platforms/ptilo_qjs_all_sites_test.dart test/sites-platforms/ptilo_site_logo_test.dart test/sites-platforms/ptilo_site_home_test.dart`（目录：`vendor/ptilo/flutter`） | 超时退出（5m） | **BLOCKED**：`TimeoutException after 0:05:00.000000: Could not acquire the lock to /Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/cnativeapi/.lock.` |
| Flutter Realbooru 基准采集（第 1 次） | `flutter test --no-pub test/sites-platforms/_tmp_realbooru_capture_test.dart`（目录：`vendor/ptilo/flutter`） | `1`（5m 超时） | **BLOCKED**：`TimeoutException after 0:05:00.000000: Could not acquire the lock to /Users/glow/Base/Code/Freya/Venire/.dart_tool/hooks_runner/shared/zephyr/.lock.`（已清理临时文件 `_tmp_realbooru_capture_test.dart` 与 `flutter_20.log`） |
| Flutter Realbooru 基准采集（第 2 次，`--no-test-assets`） | `flutter test --no-pub --no-test-assets test/sites-platforms/_tmp_realbooru_capture_test.dart`（`timeout_secs: 45`） | 客户端超时（45s） | **BLOCKED**：`--no-test-assets` 仍触发 `testCompilerBuildNativeAssets`，继续等待 `zephyr/.lock`（同机并行 `cargo build --package windcore` 进程 `pid 70371` 持续占用锁） |

## 3. 已产出产物路径（独立目录）
- NSH 独立验证 Harness（未改共享组件）：
  - `nsh/migration/screenshots/group_multisite_realbooru_real/nsh.json`
  - `nsh/migration/screenshots/group_multisite_realbooru_real/App.tsx`
  - `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.tsx`
  - `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.test.tsx`
- 已落盘 NSH 真实截图：
  - `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_dark_latest.png`（`1920 × 1208` RGBA）
  - `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_dark_score.png`（`1920 × 1208` RGBA）
  - `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_light_score.png`（`1920 × 1208` RGBA）
  - `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_mobile_dark_latest.png`（`780 × 1548` RGBA）
- 未产出项（因 Flutter 锁阻塞）：
  - `nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/`：当前为空目录
  - `nsh/migration/screenshots/group_multisite_realbooru_real/compare/`：当前无四联图，`MAE` / `Match(<=12px)` 尚未计算

## 4. NSH 实拍目视确认的共享组件差异（供协调合入）
1. **站点图标（`PtiloSiteGlyph.tsx`）**：桌面左侧轨徽标与顶栏站点图标均回退为通用圆角方框（`□`），缺失 Flutter `ptilo_site_glyphs.dart:240-264` 的 `_gSiteRealbooru`（RB 双字母折线图标）。
2. **导航栏与移动 Dock（`site_archetype_config.ts`）**：因无 `REALBOORU_SITE_PRESET` 与站点 Dock 预设，桌面侧栏显示 5 项（含 `发现`），移动端浮动 Dock 回退为 Pixiv 默认 3 项（`首页 / 发现 / 我的`），而非 Booru 原型 5 项（`首页 / 搜索 / 收藏 / 下载 / 我的`）。
3. **顶栏分段 Tab（已对齐）**：实拍确认仅展示 `最新` 与 `最高分` 2 个 Tab，无 `日榜/周榜/月榜/随机` 及 `日期` 按钮，切换 `最高分` 后显示 `#1` 排名角标且仍无日期按钮。
4. **隐藏标题模式缺陷（`PtiloSiteHomeView.tsx:86-98`）**：源码已核实当 `booruTitleMode === "HIDDEN"` 时仍会通过 `semanticTitle || item.fallbackTitle` 泄露回退标题。

## 5. 剩余解阻步骤（待 `windcore` / `zephyr` hook 锁释放后执行）
1. 待同机并行 `cargo build --package windcore`（`pid 70371`）结束并释放 `.dart_tool/hooks_runner/shared/zephyr/.lock` 后，串行运行：
   - `flutter test --no-pub test/sites-platforms/ptilo_qjs_all_sites_test.dart test/sites-platforms/ptilo_site_logo_test.dart test/sites-platforms/ptilo_site_home_test.dart`
   - 临时 Realbooru `PtiloSiteHome` 截图测试（桌面 `960×604.5 @ 2.0x = 1920×1209`，移动 `390×806 @ 1.5x = 585×1209`，落盘至 `nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/`，跑完立即删除临时脚本）
2. 执行 4-Panel 对比：
   - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/realbooru/desktop/home-latest.png nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_dark_latest.png nsh/migration/screenshots/group_multisite_realbooru_real/compare/realbooru_desktop_4panel.png "NSH-25 Realbooru Desktop"`
   - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/realbooru/mobile/home-latest.png nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_mobile_dark_latest.png nsh/migration/screenshots/group_multisite_realbooru_real/compare/realbooru_mobile_4panel.png "NSH-25 Realbooru Mobile"`
3. 协调共享组件修改（`site_archetype_config.ts`、`PtiloSiteGlyph.tsx`、`PtiloSiteHomeView.tsx`）后复跑至桌面/移动端 `Match(<=12px) >= 95%`，再推进验收状态。
