# Handoff: [V29-R215D-HEL-PARITY-RULE34] Rule34 多站点 4-Panel 真实对照核验

- **Task**: `NSH-26`（`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`，`ordinal: 26000`）
- **Dependencies**: `NSH-13`, `NSH-14`
- **Round**: `V29-R215D-HEL-PARITY-RULE34`
- **From**: `@hel-parity-rule34`
- **To**: Coordinator
- **Date**: `2026-12-30`
- **Status**: `In Progress` / **PARTIAL（非 VERIFIED）** — 已重跑现有桌面与移动端四联图并完成精确尺寸核验与 Top 5 区域差异统计；因 `flutter_latest/rule34/{desktop,mobile}/` 仍为 0 PNG、无浅色 NSH 原图且当前沙箱/Zeron grant 环境无法拉起 macOS WindowServer 实时截图，**未虚标 `VERIFIED`**。

## 原图与四联图精确尺寸核实

| 分类 | 文件路径 | 精确尺寸 | 模式 | 状态/说明 |
| :--- | :--- | :--- | :--- | :--- |
| Rule34 真实 Flutter 基线（Desktop） | `nsh/migration/screenshots/flutter_latest/rule34/desktop/` | — | — | **空目录（0 PNG）** |
| Rule34 真实 Flutter 基线（Mobile） | `nsh/migration/screenshots/flutter_latest/rule34/mobile/` | — | — | **空目录（0 PNG）** |
| Ptilo 代理基线（Desktop） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-latest.png` | `1920×1209` | RGBA | 代理基线，非 Rule34 同构真图 |
| Ptilo 代理基线（Mobile） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-latest.png` | `585×1209` | RGBA | 代理基线，非 Rule34 同构真图 |
| NSH 原图（Desktop Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_latest.png` | `1920×1208` | RGBA | 与代理基线高度差 1px（`1209` vs `1208`） |
| NSH 原图（Desktop Dark Score） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_score.png` | `1920×1208` | RGBA | 已存在，暂无对应 Rule34 Score 真实基线 |
| NSH 原图（Mobile Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_mobile_dark_latest.png` | `780×1548` | RGBA | **跨尺寸警告**：与 `585×1209` 不一致，严禁作同尺寸验收 |
| NSH 原图（Light Mode） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/` | — | — | **缺失**（暂无浅色原图） |
| 四联图（Desktop） | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_desktop_4panel.png` | `7740×1265` | RGB | 本轮已重跑（`5.5M`） |
| 四联图（Mobile） | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_mobile_4panel.png` | `2400×1265` | RGB | 本轮已重跑（`1.6M`），含跨尺寸缩放警告 |

## 重跑指标与 Top 5 差异（3×3 网格 MAE 降序）

| 视图 | Flutter 基线（固定记录） | NSH 原图 | MAE | Match(<=12) | 尺寸对齐说明 |
| :--- | :--- | :--- | ---: | ---: | :--- |
| Desktop | `flutter_latest/ptilo/desktop/discover-latest.png` (`1920×1209`) | `group_multisite_rule34_real/nsh/rule34_desktop_dark_latest.png` (`1920×1208`) | `74.28` | `19.3%` | `compare_parity.py` 已 LANCZOS 对齐至 `1920×1209`（代理对比，不可验收） |
| Mobile | `flutter_latest/ptilo/mobile/discover-latest.png` (`585×1209`) | `group_multisite_rule34_real/nsh/rule34_mobile_dark_latest.png` (`780×1548`) | `59.90` | `20.5%` | **跨尺寸混比拦截**：经 LANCZOS 缩放至 `585×1209`，仅作占位记录，不可作验收结论 |

### Top 5 区域差异

- **Desktop**（`1920×1209`，整体 `MAE=74.28`, `Match(<=12)=19.3%`）:
  1. `r3c1 [0:640, 806:1209]`: `MAE=84.61`, `Match(<=12)=28.8%`
  2. `r1c3 [1280:1920, 0:403]`: `MAE=79.73`, `Match(<=12)=14.2%`
  3. `r3c3 [1280:1920, 806:1209]`: `MAE=75.81`, `Match(<=12)=19.3%`
  4. `r2c1 [0:640, 403:806]`: `MAE=75.76`, `Match(<=12)=28.1%`
  5. `r2c2 [640:1280, 403:806]`: `MAE=74.93`, `Match(<=12)=15.5%`
- **Mobile**（`585×1209`，整体 `MAE=59.90`, `Match(<=12)=20.5%`）:
  1. `r3c1 [0:195, 806:1209]`: `MAE=79.34`, `Match(<=12)=17.4%`
  2. `r3c2 [195:390, 806:1209]`: `MAE=71.09`, `Match(<=12)=18.5%`
  3. `r2c2 [195:390, 403:806]`: `MAE=68.66`, `Match(<=12)=14.4%`
  4. `r2c1 [0:195, 403:806]`: `MAE=63.02`, `Match(<=12)=12.5%`
  5. `r3c3 [390:585, 806:1209]`: `MAE=61.39`, `Match(<=12)=27.8%`

## 命令与退出码

| 命令 | 退出码 | 关键输出 |
| :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status`（`RequiresNetworkAccess: true`） | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool schema run_command` | `1` | `could not read ZERON_RUN_FILE (.../zeron-mcp-grants-u501/.../run): No such file or directory (os error 2)` |
| `uv run --no-project --with pillow python ... compare_parity.py`（Desktop） | `0` | `MAE=74.28, Match(<=12)=19.3%` -> `compare/rule34_desktop_4panel.png` |
| `uv run --no-project --with pillow python ... compare_parity.py`（Mobile） | `0` | `MAE=59.90, Match(<=12)=20.5%` -> `compare/rule34_mobile_4panel.png` |
| `uv run --no-project --with pillow python`（3×3 区域 Top 5 MAE 脚本） | `0` | 确认精确尺寸并输出桌面与移动端 Top 5 差异 |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx` | `1` | `1 passed, 1 failed (1m 0s)`：纯 token 测试通过（21ms）；GUI 测试超时 `Connection Invalid error for service com.apple.hiservices-xpcservice` |

## 阻塞与剩余步骤

1. **缺失真实 Rule34 Flutter 基线**：`flutter_latest/rule34/{desktop,mobile}/` 仍为空（0 PNG），需在真实 App 环境采齐桌面（`1920×1209`）、移动（`585×1209`）及浅色对应基准图后才能执行真实同尺寸对照。
2. **宿主机实时 NSH 截图补齐（含浅色 + 移动端严格对齐 `585×1209`）**：当前沙箱无法访问 macOS WindowServer（`com.apple.hiservices-xpcservice`）且无法读取 `ZERON_RUN_FILE`。需在宿主机桌面会话执行：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx`
   补拍浅色模式原图与同尺寸移动端原图后，再用 `compare_parity.py` 生成最终真实四联图。

## 边界确认

- 仅更新 `nsh/migration/screenshots/group_multisite_rule34_real/compare/{rule34_desktop_4panel.png,rule34_mobile_4panel.png}` 并新增本回执 `nsh/migration/handoffs/20261230-r215d_hel-parity-rule34.md`。
- 未修改源码、`backlog/`、`vendor/`、`theme.json`、`ledger/`；未执行 `git commit`。
