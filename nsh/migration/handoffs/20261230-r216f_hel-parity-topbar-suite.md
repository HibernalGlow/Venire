# 20261230-r216f_hel-parity-topbar-suite

- **Task**: `【V29-R216F-HEL-PARITY-TOPBAR-SUITE】跨页顶栏明暗双主题 4-Panel 套件真实截图与 4-Panel 对照`
- **Card**: `NSH-8` — `[Group C] PtiloTopBar + VenireEnergyHeaderHorizon + OverlapBadge`（`ordinal: 8000`，`dependencies: []`，`assignee: @group-c`，`status: Done`）
- **Status**: `BLOCKED`（组内同尺寸桌面基线 `1740x72` 4-Panel 已复跑通过；明暗双主题桌面 `960x220` 与移动端 `585x1209` 缺同尺寸 NSH 自采图及浅色移动 Flutter 基线，缺证据不得标为 `VERIFIED`）
- **Directory**: `nsh/migration/screenshots/group_c_topbar_real/`
- **Write Scope**: 仅更新 `nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png` 与本回执；未改源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

## 1. 原图精确尺寸核实

### 组内文件（`nsh/migration/screenshots/group_c_topbar_real/`）
- `flutter/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `10137 bytes`)
- `nsh/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `17762 bytes`)
- `nsh/ptilo_real_topbar_framed.png`: `1760x92` (`RGBA`, `23419 bytes`) — **尺寸不一致，已排除，严禁与 `1740x72` Flutter 基线混比**
- `compare/ptilo_real_topbar_recommend_4panel.png`: `7020x128` (`RGB`, `66583 bytes`) — 本轮已重新生成

### 跨目录基线参考（未跨组混比，仅供对齐尺寸记录）
- `flutter_latest/ptilo_topbar_energy_dark.png`: `1920x440` (`RGBA`)
- `flutter_latest/ptilo_topbar_energy_light.png`: `1920x440` (`RGBA`)
- `flutter_latest/ptilo_topbar_energy_dark_selected_ranking.png`: `1920x440` (`RGBA`)
- `nsh_latest/ptilo_topbar_energy_dark.png`: `960x220` (`RGBA`, `77058 bytes`) — 与 `flutter_latest` 存在 2× 缩放差异，**未跨尺寸混比**
- `nsh_latest/ptilo_topbar_energy_light.png`: `960x220` (`RGBA`, `67882 bytes`) — 同上
- `flutter_latest/ptilo/desktop/tab-discover.png` / `tab-recommend.png` / `discover-recommend.png`: `1920x1209` (`RGBA`)
- `flutter_latest/ptilo/mobile/tab-discover.png` / `tab-recommend.png` / `discover-recommend.png`: `585x1209` (`RGBA`, 仅暗色；无浅色移动基线)

### 组内 4 套件覆盖情况
| 套件项 | 目标尺寸 | 组内 Flutter 基线 | 组内 NSH 原图 | 状态 |
| --- | --- | --- | --- | --- |
| 桌面推荐（现有同尺寸） | `1740x72` | `flutter/ptilo_real_topbar_recommend.png` | `nsh/ptilo_real_topbar_recommend.png` | **已完成**（`MAE=2.60`, `Match(<=12)=96.3%`） |
| 浅色桌面（Shim） | `960x220` | 无组内基线（根目录为 `1920x440`） | 缺失 `nsh/real_topbar_shim_light.png` | `BLOCKED` |
| 暗色桌面（Shim） | `960x220` | 无组内基线（根目录为 `1920x440`） | 缺失 `nsh/real_topbar_shim_dark.png` | `BLOCKED` |
| 浅色移动 | `585x1209` | 缺失（`flutter_latest/ptilo/mobile/` 仅暗色） | 缺失 | `BLOCKED` |
| 暗色移动 | `585x1209` | `flutter_latest/ptilo/mobile/tab-discover.png`（跨目录） | 缺失 `nsh/real_topbar_mobile_585x1209.png` | `BLOCKED` |

## 2. 已执行验证与 4-Panel 结果（桌面 `1740x72`）

- **命令**:
  ```bash
  uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/flutter/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/nsh/ptilo_real_topbar_recommend.png" \
    "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png" \
    "Group C TopBar Desktop (1740x72) Recommend Parity"
  ```
- **退出码**: `0`
- **输出路径**: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png`
- **指标**: `MAE=2.60`（精确 `2.5970`），`Match(<=12)=96.3%`（精确 `96.27%`，`120609 / 125280 px`，超阈值 `4671 px`）
- **Top 5 差异区间**（`1740x72` 按 12 等分横向条带统计）：
  1. `x=[0,145)`: `MAE=10.17`, `Mismatch(>12)=11.80%` (`1232 px`)
  2. `x=[1305,1450)`: `MAE=6.46`, `Mismatch(>12)=8.81%` (`920 px`)
  3. `x=[1450,1595)`: `MAE=5.62`, `Mismatch(>12)=8.82%` (`921 px`)
  4. `x=[1595,1740)`: `MAE=5.56`, `Mismatch(>12)=9.50%` (`992 px`)
  5. `x=[145,290)`: `MAE=3.36`, `Mismatch(>12)=5.80%` (`606 px`)

## 3. 阻塞项与完整错误回传

| 通道 | 命令 | 退出码 | 输出/错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron tool list | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| 沙箱直跑 NSH（无网） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx` | `1` | `open("./RealTopBarShim.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |
| 沙箱直跑 NSH（有网） | 同上（`RequiresNetworkAccess: true`） | `1` | `open("./RealTopBarShim.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| Paseo fallback | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 status` | `126` | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`（未在本轮关联 `/Users/glow/.local/paseo-cli`） |

## 4. 剩余步骤

1. 在可监听本机端口且可访问 macOS WindowServer 的终端（或恢复 Zeron IPC `127.0.0.1:27654`）执行自采：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarMobileShim.test.tsx
   ```
2. 补充浅色移动 Flutter 基线（`585x1209`）与明暗桌面同尺寸基线（与 `RealTopBarShim` 输出精确同尺寸，或将 `nsh_latest` 与 `flutter_latest` 统一按 2× DPR 对齐后重采）。
3. 对齐尺寸后用 `compare_parity.py` 逐张生成浅色桌面、浅色移动、暗色桌面、暗色移动 4 组 4-Panel，补记 MAE、`Match(<=12)` 与 Top 5 差异后再评估 `VERIFIED`。
