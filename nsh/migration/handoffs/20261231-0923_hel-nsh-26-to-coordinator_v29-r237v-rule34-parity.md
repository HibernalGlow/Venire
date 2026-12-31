# Handoff: [V29-R237V-HEL-NSH-26] Rule34 多站点 UI 适配核验与四联基准对比

- **Task**: `NSH-26`（`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`，`ordinal: 26000`）
- **Dependencies**: `NSH-13`, `NSH-14`
- **Round**: `V29-R237V-HEL-NSH-26`
- **From**: `@hel-nsh-26`
- **To**: Coordinator
- **Date**: `2026-12-31T09:23:20+09:00`
- **Status**: `In Progress` / **PARTIAL（非 VERIFIED）** — 已完成本轮环境核验、规则合规检查、NSH 离线测试（纯 token 用例通过、GUI 用例因沙箱 WindowServer XPC 阻断超时）、独立四联对比图重跑及 Top 5 区域差异统计。因 `flutter_latest/rule34/{desktop,mobile}/` 仍为 0 PNG、缺浅色 NSH 原图且移动端原图存在跨尺寸偏差（`780×1548` vs `585×1209`），**未宣称 `VERIFIED`**。

## 规范与边界核验

- `nsh/workbench/App.tsx`：`555` 行（符合 `<= 600` 行目标与 `<= 1000` 行硬上限）。
- `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.tsx`：`515` 行；`Rule34RealParity.test.tsx`：`89` 行。
- 未改动共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`backlog/`、`vendor/` 及其他站点目录；未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。
- 本轮四联图按轮次隔离输出至 `compare/rule34_desktop_4panel_r237v.png` 与 `compare/rule34_mobile_4panel_r237v.png`，未覆盖既有文件。

## 原图与四联图精确尺寸

| 分类 | 文件路径 | 精确尺寸 | 模式 | 字节数 / 状态 |
| :--- | :--- | :--- | :--- | :--- |
| Rule34 真实 Flutter 基线（Desktop） | `nsh/migration/screenshots/flutter_latest/rule34/desktop/` | — | — | **空目录（0 PNG）** |
| Rule34 真实 Flutter 基线（Mobile） | `nsh/migration/screenshots/flutter_latest/rule34/mobile/` | — | — | **空目录（0 PNG）** |
| Ptilo 代理基线（Desktop） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-latest.png` | `1920×1209` | RGBA | `5979334` bytes（代理基线） |
| Ptilo 代理基线（Mobile） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-latest.png` | `585×1209` | RGBA | `1388949` bytes（代理基线） |
| NSH 原图（Desktop Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_latest.png` | `1920×1208` | RGBA | `474396` bytes（高度差 1px） |
| NSH 原图（Desktop Dark Score） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_score.png` | `1920×1208` | RGBA | `480329` bytes（无对应真实基线） |
| NSH 原图（Mobile Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_mobile_dark_latest.png` | `780×1548` | RGBA | `377226` bytes（**跨尺寸警告**） |
| 本轮四联图（Desktop） | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_desktop_4panel_r237v.png` | `7740×1265` | RGB | `5725723` bytes |
| 本轮四联图（Mobile） | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_mobile_4panel_r237v.png` | `2400×1265` | RGB | `1627979` bytes |

## 对比指标与 Top 5 区域差异（3×3 网格 MAE 降序）

| 视图 | Flutter 代理基线 | NSH 原图 | MAE | Match(<=12) | 备注 |
| :--- | :--- | :--- | ---: | ---: | :--- |
| Desktop | `ptilo/desktop/discover-latest.png` (`1920×1209`) | `rule34_desktop_dark_latest.png` (`1920×1208`) | `74.28` | `19.3%` | 代理对比，非 Rule34 真图 |
| Mobile | `ptilo/mobile/discover-latest.png` (`585×1209`) | `rule34_mobile_dark_latest.png` (`780×1548`) | `59.90` | `20.5%` | **跨尺寸缩放警告**，不可作验收结论 |

- **Desktop Top 5**：
  1. `r3c1 [0:640, 806:1209]`: `MAE=84.61`, `Match(<=12)=29.8%`
  2. `r1c3 [1280:1920, 0:403]`: `MAE=79.73`, `Match(<=12)=14.7%`
  3. `r3c3 [1280:1920, 806:1209]`: `MAE=75.81`, `Match(<=12)=20.4%`
  4. `r2c1 [0:640, 403:806]`: `MAE=75.76`, `Match(<=12)=31.7%`
  5. `r2c2 [640:1280, 403:806]`: `MAE=74.93`, `Match(<=12)=22.3%`
- **Mobile Top 5**：
  1. `r3c1 [0:195, 806:1209]`: `MAE=79.34`, `Match(<=12)=20.5%`
  2. `r3c2 [195:390, 806:1209]`: `MAE=71.09`, `Match(<=12)=21.8%`
  3. `r2c2 [195:390, 403:806]`: `MAE=68.66`, `Match(<=12)=17.8%`
  4. `r2c1 [0:195, 403:806]`: `MAE=63.02`, `Match(<=12)=16.2%`
  5. `r3c3 [390:585, 806:1209]`: `MAE=61.39`, `Match(<=12)=30.5%`

## 命令与退出码

| 命令 | 退出码 | 关键结果 |
| :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status`（离线） | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron status`（联网） | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool schema run_command` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx` | `1` | `1 passed, 1 failed (1m 0s)`：纯 token 用例通过（`3ms`）；GUI 用例超时（`Connection Invalid error for service com.apple.hiservices-xpcservice`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `127` | `/bin/sh: uv: command not found`（实测 `uv` 位于 `/opt/homebrew/bin/uv`） |
| `python3 nsh/migration/tools/compare_parity.py ...`（Desktop） | `0` | `MAE=74.28, Match(<=12)=19.3% -> compare/rule34_desktop_4panel_r237v.png` |
| `python3 nsh/migration/tools/compare_parity.py ...`（Mobile） | `0` | `MAE=59.90, Match(<=12)=20.5% -> compare/rule34_mobile_4panel_r237v.png` |

## 阻塞与剩余步骤

1. **缺失真实 Rule34 Flutter 基准截图**：`nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/` 仍为 0 PNG，需在真实 App 环境采齐桌面（`1920×1209`）与移动（`585×1209`）及浅色对应基准图。
2. **宿主机桌面会话复跑 NSH 实时截图**：当前沙箱阻断 macOS WindowServer XPC（`com.apple.hiservices-xpcservice`），且当前会话未注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL`。需在真实桌面或 Zeron agent 会话中执行：
   `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx`
   并对齐移动端 `585×1209` 逻辑尺寸、补齐浅色模式原图后再重跑 `compare_parity.py`。
3. 缺真实基线与同尺寸通过证据前，`NSH-26` 保持 `In Progress` / `PARTIAL`，不得标为 `VERIFIED`。

UNIQUE_MARKER: V29-R237V-HEL-NSH-26
