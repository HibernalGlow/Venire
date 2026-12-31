# Handoff: V29-R238B-HEL-NSH-15 (`NSH-15` Pawchive 多站点适配与基准截图复核)

- **时间**: 2026-12-31 09:47 (+09:00)
- **轮次标记**: `V29-R238B-HEL-NSH-15`
- **方向**: worker (`@group-pawchive`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-15 - 多站点适配-Pawchive-UI-适配与基准截图验收.md`（`ordinal: 15000`，依赖 `NSH-13` / `NSH-14`，原状态 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（严格**不标 `VERIFIED`**）

## 1. 隔离目录与新增文件

遵循并行隔离与不覆盖原则，本轮产物独立存放在 `nsh/migration/screenshots/group_pawchive_r238b/`（未覆盖 `group_pawchive/` 或 `group_pawchive_r236/`，未触碰任何共享热点文件，未执行 `git commit`）：

1. `nsh/migration/screenshots/group_pawchive_r238b/`
   - 复制自 R236 零依赖 `resolve.alias` shim harness（`nsh.json`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`App.tsx`、`PawchiveM3SiteHome.tsx`、`PawchiveM3Parity.test.tsx`、`assets/`）。
   - `nsh.json` 更新标识为 `VenirePawchiveParityR238B` / `io.github.hibernalglow.venire.pawchive.r238b`。
2. `nsh/migration/screenshots/group_pawchive_r238b/compare/`（2 张复核诊断四联图，**仅对照同原型 Ptilo `tab-following` 参考，非真实 Pawchive 基线**）：
   - `pawchive_vs_ptilo_following_ref_desktop_4panel.png`（4.9M）
   - `pawchive_vs_ptilo_following_ref_mobile_4panel.png`（1.5M）
3. 本交接单：
   - `nsh/migration/handoffs/20261231-0947_worker-to-coordinator_v29-r238b-hel-nsh15-pawchive.md`

## 2. 执行命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status`（无回环） | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `0`（错误输出） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline PawchiveM3Parity.test.tsx`（无回环） | `1` | `open("./PawchiveM3SiteHome.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（2 failed） |
| `/Users/glow/.local/zeron-cli/zeron status && CARGO_TARGET_DIR=... .../nsh test --target macos --offline PawchiveM3Parity.test.tsx`（开启回环） | `9`（超时终止） | `zeron status` 确认 `IPC: listening on 127.0.0.1:27654`；`nsh-macos-host` 在当前沙箱 XPC 下卡住 60s（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`），已主动终止 |
| `grep -n -E "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" nsh/migration/screenshots/group_pawchive_r236/PawchiveM3SiteHome.tsx` | `0` | 代码零命中（仅第 49 行 JSDoc 注释说明） |
| `wc -l .../PawchiveM3SiteHome.tsx nsh/workbench/App.tsx` | `0` | `PawchiveM3SiteHome.tsx`: `839` 行（<=1000）；`App.tsx`: `555` 行（<=600） |
| `python3 --version && which uv` | `0` | `Python 3.13.18`，`uv` 未入 PATH；改用受管 `python3 nsh/migration/tools/compare_parity.py` |
| `python3 nsh/migration/tools/compare_parity.py`（Desktop 诊断对照） | `0` | **`MAE=64.00, Match(<=12)=23.2%`** → `group_pawchive_r238b/compare/pawchive_vs_ptilo_following_ref_desktop_4panel.png` |
| `python3 nsh/migration/tools/compare_parity.py`（Mobile 诊断对照） | `0` | **`MAE=66.30, Match(<=12)=19.8%`** → `group_pawchive_r238b/compare/pawchive_vs_ptilo_following_ref_mobile_4panel.png` |
| `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` | `0` | 仅见既有的 `? vendor/ptilo`、`? vendor/rossi`，未触碰共享热点与子模块 |

## 3. 视觉目检与差异

- 已直接目检 `pawchive_vs_ptilo_following_ref_mobile_4panel.png`（基于 R236 新鲜实机截图 `group_pawchive_r236/nsh/pawchive_m3_mobile_dark_latest.png` 与 `flutter_latest/ptilo/mobile/tab-following.png`）：
  - **NSH 侧（Panel 2）**：`归档 Pawchive` 与 `最新 / 日榜 / 周榜 / 月榜` 四项 Tab 无右溢出；平台筛选 Chips（`全部平台 / Fanbox / Patreon / Fantia / Gumroad`）正常换行；账户同步/导入快捷卡与 `Winter Sketchbook & PSD Pack` 全宽覆盖卡片完整清晰；底部 Dock（`首页 / 关注创作者 / 我的`）对齐正常。
  - **差异来源**：Panel 1 为 Ptilo 主站「关注动态」（含推荐画师轮播、真实插画与不同筛选行），非 Pawchive `creator_archive` 真实基线，因此 `MAE=64.00 / 66.30` 与 `Match(<=12)=23.2% / 19.8%` 仅作布局诊断参考。

## 4. 阻塞与后续步骤

1. **真实 Flutter 基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/` 仍不存在（当前 `flutter_latest/` 仅含 `anime_pictures`、`ptilo`、`realbooru`、`rule34`、`safebooru`、`wallhaven`）。
2. **当前执行通道受限**：本会话无 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 环境变量，直接运行 `nsh-macos-host` 会触发 macOS XPC 连接无效错误；需在 Zeron 宿主机 MCP 会话中复跑 `group_pawchive_r238b/PawchiveM3Parity.test.tsx` 并采真图。
3. **待 `coordinator` 推进项**：实机启动 `vendor/ptilo` 切换至 `Pawchive` 采集桌面 `1920×1209` 与移动 `585×1209` 真实基准截图后，重跑四联图验收（目标 `Match(<=12px) >= 95%`）再推进 AC #1/#3/#4。
