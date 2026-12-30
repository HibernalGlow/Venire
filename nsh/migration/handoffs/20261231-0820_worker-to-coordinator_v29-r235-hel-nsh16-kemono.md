# Handoff: V29-R235-HEL-NSH16 (`NSH-16` Kemono 独立隔离验证、Zeron MCP 实测与四联图诊断)

- **时间**: 2026-12-31 08:20 (+09:00)
- **轮次标记**: `V29-R235-HEL-NSH16`
- **方向**: worker (`@group-kemono`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-16 - 多站点适配-Kemono-UI-适配与基准截图验收.md`（`ordinal: 16000`，依赖 `NSH-13` / `NSH-14`，原状态 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（已在 `glow-air` 通过 Zeron MCP 真实跑通 `KemonoRealParity.test.tsx` 1/1 通过并产出 10 张新鲜截图与 4 张诊断四联图；因 `nsh/migration/screenshots/flutter_latest/kemono/` 真实 Kemono Flutter 基准截图仍缺失，且 `KemonoM3Parity.test.tsx` 有 2 个待修断言，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与文件

为遵守并行隔离与不覆盖原则，本轮产物全部落在独立目录 `nsh/migration/screenshots/group_kemono_r235/`（未修改原 `group_kemono/`、未触碰任何共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_kemono_r235/nsh.json`
   - 改用零依赖 `resolve.alias` shim 架构（参照 `group_aibooru_r230/` 模板），避开 `nsh-m3: 0.3.3` 在 `.nsh` 锁下的 `error File exists (os error 17)`。
2. `nsh/migration/screenshots/group_kemono_r235/nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`
   - 补齐 `AppBar`、`List` / `ListItem`、`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`SearchBar`、`Chip(closeable)`、`Button(disabled/outlined/filled)` 与 `ThemeProvider(render)` 零依赖 shim，采用 Kemono `#C05621` 派生暗/亮色板。
3. 复用 `group_kemono/` 源码与资源：`App.tsx`、`kemono_contract.ts`、`KemonoComponents.tsx`、`KemonoM3SiteHome.tsx`、`KemonoM3Parity.test.tsx`、`KemonoRealParity.tsx`、`KemonoRealParity.test.tsx`、`tsconfig.json`、`assets/`。
4. `nsh/migration/screenshots/group_kemono_r235/nsh/`（10 张 `Dec 31 07:18` 新鲜截图）：
   - `kemono_desktop_dark_latest.png` (338,495 B)
   - `kemono_desktop_dark_day_dated.png` (317,524 B)
   - `kemono_desktop_light_day.png` (315,397 B)
   - `kemono_mobile_dark_latest.png` (207,871 B)
   - `kemono_mobile_light_latest.png` (209,580 B)
   - `kemono_m3_desktop_dark_latest.png` (353,769 B)
   - `kemono_m3_desktop_dark_day_date.png` (295,362 B)
   - `kemono_m3_desktop_dark_empty.png` (166,936 B)
   - `kemono_m3_desktop_dark_error.png` (241,601 B)
   - `kemono_m3_mobile_dark_latest.png` (156,277 B)
5. `nsh/migration/screenshots/group_kemono_r235/compare/`（4 张诊断四联图，**仅 Ptilo Discover 参考，非真实 Kemono 基线**）：
   - `kemono_vs_ptilo_ref_desktop_4panel.png`
   - `kemono_m3_vs_ptilo_ref_desktop_4panel.png`
   - `kemono_vs_ptilo_ref_mobile_4panel.png`
   - `kemono_m3_vs_ptilo_ref_mobile_4panel.png`

## 2. 执行命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）
- **Zeron MCP stdio (`zeron mcp` → `tools/call` `run_command`, `glow-air`)**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... nsh test --target macos --offline KemonoRealParity.test.tsx` → **`exitCode: 0`（`✓ 1 test: 1 passed, 0 failed (4.1s)`）**
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... nsh test --target macos --offline KemonoM3Parity.test.tsx` → **`exitCode: 1`（`1 passed, 2 failed (5.9s)`）**
    - 契约单元测试：通过（2ms）
    - Desktop：`KemonoM3Parity.test.tsx:167:27` 期望 `"Light"` 实得 `"Dark"`（`toggle-theme` 后 shim 内 `ThemeProvider` 未将 `themeMode()` 信号变化透传至 `Badge` label 文本）
    - Mobile：`no pressable view matches id:kemono-followed-chip`（`293pt` 窄屏单行筛选栏中 `仅已关注` 溢出屏外，且 `toggle-theme` 被裁切）
- **诊断四联图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）→ `exit_code: 0`**：
  - `kemono_vs_ptilo_ref_desktop_4panel.png`（vs `flutter_latest/ptilo/desktop/discover-latest.png`）：**`MAE=73.94, Match(<=12)=20.9%`**
  - `kemono_m3_vs_ptilo_ref_desktop_4panel.png`（vs `flutter_latest/ptilo/desktop/discover-latest.png`）：**`MAE=74.08, Match(<=12)=11.3%`**
  - `kemono_vs_ptilo_ref_mobile_4panel.png`（vs `flutter_latest/ptilo/mobile/discover-latest.png`）：**`MAE=59.23, Match(<=12)=23.2%`**
  - `kemono_m3_vs_ptilo_ref_mobile_4panel.png`（vs `flutter_latest/ptilo/mobile/discover-latest.png`）：**`MAE=56.68, Match(<=12)=12.0%`**

## 3. 阻塞点与后续待办

1. **真实基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/` 不存在，以上四联图仅作 Ptilo Discover 跨原型诊断，不代表真实 Kemono 还原度，不可标 `VERIFIED`。
2. **待修 `KemonoM3Parity` 两个问题（可在下轮隔离目录修复后重跑）**：
   - 移动端 `293pt` 下将 `KemonoServiceFilterBar` 与 `kemono-followed-chip` 改为 `flexWrap: "wrap"` 或双行布局，并将隐藏测试控制条收敛在屏内；
   - 修复 `nsh-m3.shim.tsx` 中 `Badge` label 对 `themeMode()` 信号的响应式更新。

## 4. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → `exit_code: 0`（仅见任务前既有的 `? vendor/ptilo` 与 `? vendor/rossi`）。
- 未修改任何共享热点文件，未重启应用、未改系统设置、未执行 `git commit`。
