# Handoff: V29-R238D-HEL-NSH-21 (`NSH-21` AIBooru 独立目录复验与诊断四联图)

- **时间**: 2026-12-31 09:12 (+09:00)
- **唯一标记**: `V29-R238D-HEL-NSH-21`
- **方向**: worker (`@group-aibooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`（`ordinal: 21000`，依赖 `NSH-13` / `NSH-14`，状态保持 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（本轮已在独立目录 `group_aibooru_r238d/` 通过 Zeron MCP 在 `glow-air` 实机跑通 `nsh test --target macos --offline` 2/2 通过并产出 10 张新鲜截图与 2 张诊断四联图；因 `nsh/migration/screenshots/flutter_latest/aibooru/` 真实 Flutter 基准截图仍不存在，严格**不标 `VERIFIED`**）

## 1. 真源与基线核对（只读）

- `nsh/migration/screenshots/flutter_latest/aibooru/`：**不存在**（`No such file or directory`）。
- `vendor/ptilo`：`venire` 分支，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800 feat(workspace): 全屏分段、气泡与工作区导航`）；目标文件最近提交 `97efe322f`（`2026-12-21 14:19:41 +0800 feat(ui): 更新设置实时舞台、导航外壳、工作区与同步 i18n`）。
- `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:299-307`：`aibooru` 模板与 `aibooru_ui_audit.md` 一致（`icon: 'AI'`、`subtitle: 'AI 绘画图站 · Danbooru2'`、`providerId: 'danbooru_v2'`、`instanceId: 'aibooru'`、`accentColorArgb: 0xFF6D28D9`、`archetype: PtiloSiteArchetype.booru`）。
- `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`：通过 `kPtiloQuickSiteTemplates` + `ptiloCanonicalSiteKey` 统一注册与去重。
- 共享 `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：已合入 `drawAibooruGlyph`（对应 `_gSiteAibooru`，叠放圆角卡片 + 中心 AI 四角星芒）。

## 2. 本轮独立目录与产物

全部新产物隔离在 `nsh/migration/screenshots/group_aibooru_r238d/`（未覆盖 `group_aibooru/` 或 `group_aibooru_r230/`，未改动任何共享热点文件）：

- `nsh/migration/screenshots/group_aibooru_r238d/nsh.json`（独立标识 `VenireAibooruParityR238d` / `io.github.hibernalglow.venire.aibooru.r238d`，沿用 zero-dep `nsh-m3.shim.tsx`）
- `nsh/migration/screenshots/group_aibooru_r238d/nsh/`（10 张 `Dec 31 09:11` 新鲜截图）：
  - `aibooru_desktop_dark_latest.png` (547,128 B)
  - `aibooru_desktop_dark_day_dated.png` (497,672 B)
  - `aibooru_desktop_dark_random.png` (488,563 B)
  - `aibooru_desktop_dark_empty.png` (122,020 B)
  - `aibooru_desktop_dark_tag_limit.png` (528,586 B)
  - `aibooru_desktop_light_latest.png` (488,473 B)
  - `aibooru_desktop_energy_dark_latest.png` (488,391 B)
  - `aibooru_desktop_energy_light_latest.png` (488,461 B)
  - `aibooru_mobile_dark_latest.png` (195,054 B)
  - `aibooru_mobile_energy_light_latest.png` (195,654 B)
- `nsh/migration/screenshots/group_aibooru_r238d/compare/`（仅同原型 Safebooru 诊断参考，**非真实 AIBooru 基线**）：
  - `aibooru_r238d_vs_safebooru_ref_desktop_4panel.png`
  - `aibooru_r238d_vs_safebooru_ref_mobile_4panel.png`

## 3. 执行命令、退出码与对比指标

- `/Users/glow/.local/zeron-cli/zeron status`（允许本地回环）→ `exit_code: 0`（`Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`）
- 沙箱 `client:run_command` 跑 `nsh test --target macos --offline AibooruRealParity.test.tsx` → 超时终止 `exit_code: 9`（Seatbelt 拦截：`IORegisterForSystemPower failed` / `com.apple.hiservices-xpcservice: Connection invalid`）
- **Zeron MCP `run_command` (`glow-air`) 跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline AibooruRealParity.test.tsx`** → **`exitCode: 0`, `durationMs: 18596`**：
  - `✓ AibooruRealParity.test.tsx › NSH-21 AIBooru desktop parity, model/rating filters, empty & 422 error states (R28) (8.3s)`
  - `✓ AibooruRealParity.test.tsx › NSH-21 AIBooru Dark / Light / Energy themes & Mobile dual-size coverage (R28) (9.6s)`
  - `✓ 2 tests: 2 passed, 0 failed (18.2s)`
- **诊断四联图**（`uv` 位于 `/opt/homebrew/bin/uv` 不在最小 `/bin/sh` PATH，改用已装 `PIL 13.0.0` 的 `python3 nsh/migration/tools/compare_parity.py`）→ **`exit_code: 0`**：
  - Desktop（vs `flutter_latest/safebooru/desktop/safebooru_dark_latest.png`）：**`MAE=32.61, Match(<=12)=49.1%`**
  - Mobile（vs `flutter_latest/safebooru/mobile/safebooru_dark_latest.png`）：**`MAE=37.43, Match(<=12)=43.9%`**

## 4. 目检差异与剩余阻塞

1. **核心阻塞**：`nsh/migration/screenshots/flutter_latest/aibooru/` 缺失真实 AIBooru Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图。
2. **共享 `PtiloSiteHomeView.tsx` 移动端缺陷**（沿用四联图实证）：`293pt`（`585px @2x`）视口下底部 Dock 左右溢出裁切、卡片单列偏窄右侧留白、分页条与底部 Dock 轻微叠压，需 `coordinator` 在共享层修复。
3. **剩余步骤**：采集真实 AIBooru Flutter 桌面/移动同主题同状态基准截图至 `flutter_latest/aibooru/{desktop,mobile}/`，重跑四联图并达 `Match(<=12) >= 95%` 后再评估 `VERIFIED`。

## 5. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → 仅任务前既有 `? vendor/ptilo`、`? vendor/rossi`，本轮未改共享热点文件、未重启应用、未改系统设置、未执行 `git commit`。
