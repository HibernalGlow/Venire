# Handoff: [V29-R212J-HEL-PARITY-MULTISITE-RULE34] Rule34 现有代理图升级为四联图

- **Task**: `NSH-26`（`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`，`ordinal: 26000`）
- **Round**: `V29-R212J-HEL-PARITY-MULTISITE-RULE34`
- **From**: `@hel-parity-multisite-rule34`
- **To**: Coordinator
- **Date**: `2026-12-30T05:22:14-08:00`
- **Status**: `In Progress` / **PARTIAL（非 VERIFIED）** — 已产出四联图并切换为零依赖 `resolve.alias` shim harness，但缺失真实同构 Rule34 Flutter 基线（`flutter_latest/rule34/{desktop,mobile}/` 均为 **0 PNG**），且本轮 macOS WindowServer 实时截图被沙箱/运行器限制阻塞，未虚标 `VERIFIED`。

## 改动清单（仅限授权目录与本回执）

1. `nsh/migration/screenshots/group_multisite_rule34_real/nsh.json`
   - 移除 `dependencies: {"nsh-m3": "0.3.3"}`（避免 `.describe.lock`），改为复用零依赖 `resolve.alias` shim harness（映射 `venire-ptilo-native`、`nsh-m3`、`nsh-m3/icons/rounded`）。
2. `nsh/migration/screenshots/group_multisite_rule34_real/nsh-m3.shim.tsx`（新增）
   - 复用 `group_multisite_danbooru_real/nsh-m3.shim.tsx` 模式，并补齐 `Rule34RealParity.tsx` 使用的 `NavigationRail`、`NavigationBar` 与 `Button`/`Card`/`Chip`/`Badge` 变体参数。
3. `nsh/migration/screenshots/group_multisite_rule34_real/nsh-m3-icons.shim.ts`（新增）
4. `nsh/migration/screenshots/group_multisite_rule34_real/venire-ptilo-native.mock.ts`（新增）
5. `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_desktop_4panel.png`（新增，`7740×1265`，`5,726,351` bytes）
6. `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_mobile_4panel.png`（新增，`2400×1265`，`1,628,639` bytes）
7. `nsh/migration/handoffs/20261230-r212j_hel-parity-multisite-rule34.md`（本只追加回执）

## 四联图指标与精确基线记录

| 视图 | 精确 Flutter 代理基线（文件名与尺寸） | NSH 原图（路径与尺寸） | 四联图输出（路径与尺寸） | MAE | Match(<=12) | 尺寸说明 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-latest.png` (`1920×1209`, RGBA) | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_latest.png` (`1920×1208`, RGBA) | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_desktop_4panel.png` (`7740×1265`, RGB) | `74.28` | `19.3%` | 高度差 1px（`compare_parity.py` 已对齐到 `1920×1209`）；基线为 **Ptilo 主站代理图**，非 Rule34 同构真图 |
| Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-latest.png` (`585×1209`, RGBA) | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_mobile_dark_latest.png` (`780×1548`, RGBA) | `nsh/migration/screenshots/group_multisite_rule34_real/compare/rule34_mobile_4panel.png` (`2400×1265`, RGB) | `59.90` | `20.5%` | **跨尺寸警告**：原图尺寸不一致（`585×1209` vs `780×1548`），由 `compare_parity.py` LANCZOS 缩放至 `585×1209` 后仅作代理占位记录，不可作验收结论 |

### Top 5 区域差异（3×3 网格 MAE 降序）

- **Desktop**（`1920×1209`）:
  1. `r3c1 [0:640, 806:1209]`: `MAE=84.61`
  2. `r1c3 [1280:1920, 0:403]`: `MAE=79.73`
  3. `r3c3 [1280:1920, 806:1209]`: `MAE=75.81`
  4. `r2c1 [0:640, 403:806]`: `MAE=75.76`
  5. `r2c2 [640:1280, 403:806]`: `MAE=74.93`
- **Mobile**（`585×1209`）:
  1. `r3c1 [0:195, 806:1209]`: `MAE=79.34`
  2. `r3c2 [195:390, 806:1209]`: `MAE=71.09`
  3. `r2c2 [195:390, 403:806]`: `MAE=68.66`
  4. `r2c1 [0:195, 403:806]`: `MAE=63.02`
  5. `r3c3 [390:585, 806:1209]`: `MAE=61.39`

## 命令与退出码

| 命令 | 退出码 | 关键结果 |
| :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status`（`RequiresNetworkAccess: true`） | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool schema run_command` | `1` | `could not read ZERON_RUN_FILE (/var/folders/_2/.../zeron-mcp-grants-u501/.../run): No such file or directory`（沙箱隔离无法读取 grant 文件） |
| `paseo --host 127.0.0.1:6767 workspace create ...` | `1` | `DAEMON_NOT_RUNNING`（`127.0.0.1:6767` 未启动） |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx`（无网络权限） | `1` | `open("./Rule34RealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`；纯 token 单测通过 |
| 同上命令（`RequiresNetworkAccess: true`） | `1` | `the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice`（沙箱阻止 macOS WindowServer/HID XPC）；纯 token 单测通过 |
| `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"`（桌面 + 移动两连跑） | `0` | 桌面 `MAE=74.28, Match(<=12)=19.3%`；移动 `MAE=59.90, Match(<=12)=20.5%` |
| `python3` 3×3 区域 MAE 统计脚本 | `0` | 输出两张四联图精确尺寸、字节数与 Top 5 区域差异 |

## 阻塞与剩余步骤

1. **缺失真实同构 Rule34 Flutter 基线**：`nsh/migration/screenshots/flutter_latest/rule34/desktop/` 与 `mobile/` 均为空目录（0 PNG）。需在真实 App 环境采齐 Rule34 桌面（`1920×1209`）与移动（`585×1209`）基准截图后重跑四联图。
2. **宿主机实时 NSH 截图待复跑**：本轮沙箱下 `nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`；需在宿主机终端（或启用 Zeron grant / Paseo daemon 后）执行：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Rule34RealParity.test.tsx`
   （`nsh.json` 与零依赖 shim 已就绪，同时建议将移动测试逻辑尺寸与 `585×1209` 基线严格对齐以消除跨尺寸缩放）。

## 边界确认

- 仅修改 `nsh/migration/screenshots/group_multisite_rule34_real/` 目录并新增本回执文件。
- 未修改源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`。
