# 20261231-r219e-hel-parity-topbar-suite

- **Task**: `【V29-R219E-HEL-PARITY-TOPBAR-SUITE】跨页顶栏动作按钮与空间控件明暗双主题 4-Panel 对照套件`
- **Card**: `NSH-8` — `[Group C] PtiloTopBar + VenireEnergyHeaderHorizon + OverlapBadge`（`ordinal: 8000`，`dependencies: []`，`assignee: @group-c`，`status: Done`）
- **Status**: `BLOCKED`（现有组内同尺寸桌面基线 `1740x72` 四联图已复跑通过，`MAE=2.60` / `Match(<=12)=96.3%`；浅色桌面 `1920x1209`、浅色移动 `585x1209`、暗色桌面 `1920x1209`、暗色移动 `585x1209` 4 组新真实 NSH 截图因沙箱 WindowServer 限制及缺少同尺寸浅色基线未完成，缺证据不得标为 `VERIFIED`）
- **Directory**: `nsh/migration/screenshots/group_c_topbar_real/`
- **Write Scope**: 仅更新 `nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png` 与本回执；未改源码、`vendor/`、`nsh/theme.json`、`nsh/migration/ledger/`；未执行 `git commit`。

## 1. 基线与原图精确尺寸核查（严禁跨尺寸/跨主题混比）

### 组内文件（`nsh/migration/screenshots/group_c_topbar_real/`）
- `flutter/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `10137 bytes`)
- `nsh/ptilo_real_topbar_recommend.png`: `1740x72` (`RGBA`, `17762 bytes`)
- `nsh/ptilo_real_topbar_framed.png`: `1760x92` (`RGBA`, `23419 bytes`) — **尺寸不一致，已排除，严禁混比**
- `compare/ptilo_real_topbar_recommend_4panel.png`: `7020x128` (`RGB`) — 本轮已重新生成

### 跨目录基线核查（未混比）
- `flutter_latest/ptilo_topbar_energy_dark.png`: `1920x440` (`RGBA`, `114630 bytes`)
- `flutter_latest/ptilo_topbar_energy_light.png`: `1920x440` (`RGBA`, `104669 bytes`)
- `flutter_latest/ptilo_topbar_energy_dark_selected_ranking.png`: `1920x440` (`RGBA`, `112246 bytes`)
- `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209` (`RGBA`, `1774468 bytes`, 仅暗色)
- `flutter_latest/ptilo/desktop/tab-recommend.png`: `1920x1209` (`RGBA`, `2317522 bytes`, 仅暗色)
- `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209` (`RGBA`, `529443 bytes`, 仅暗色)
- `flutter_latest/ptilo/mobile/tab-recommend.png`: `585x1209` (`RGBA`, `642704 bytes`, 仅暗色)
- `nsh_latest/ptilo_topbar_energy_dark.png`: `960x220` (`RGBA`, `77058 bytes`, 2× 缩放差异，未混比)
- `nsh_latest/ptilo_topbar_energy_light.png`: `960x220` (`RGBA`, `67882 bytes`, 2× 缩放差异，未混比)

### 4 组目标套件覆盖状态
| 套件项 | 目标尺寸 | 对应 Flutter 基线 | NSH 新自采原图 | 状态 |
| --- | --- | --- | --- | --- |
| 桌面推荐（现有同尺寸） | `1740x72` | `flutter/ptilo_real_topbar_recommend.png` | `nsh/ptilo_real_topbar_recommend.png` | **已复跑** (`MAE=2.60`, `Match(<=12)=96.3%`) |
| 浅色桌面 | `1920x1209` | 缺失（仅有 `1920x440` 的 `flutter_latest/ptilo_topbar_energy_light.png`） | 缺失 | `BLOCKED` |
| 浅色移动 | `585x1209` | 缺失（`flutter_latest/ptilo/mobile/` 仅暗色） | 缺失 | `BLOCKED` |
| 暗色桌面 | `1920x1209` | `flutter_latest/ptilo/desktop/tab-discover.png`（跨目录） | 缺失 | `BLOCKED` |
| 暗色移动 | `585x1209` | `flutter_latest/ptilo/mobile/tab-discover.png`（跨目录） | 缺失 | `BLOCKED` |

## 2. 已执行验证与 4-Panel 结果（现有同尺寸 `1740x72`）

- **命令**:
  ```bash
  python3 nsh/migration/tools/compare_parity.py \
    "nsh/migration/screenshots/group_c_topbar_real/flutter/ptilo_real_topbar_recommend.png" \
    "nsh/migration/screenshots/group_c_topbar_real/nsh/ptilo_real_topbar_recommend.png" \
    "nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png" \
    "Group C TopBar Desktop (1740x72) Recommend Parity"
  ```
  （注：默认 `/bin/sh` 中 `uv run ...` 返回退出码 `127`，`uv` 位于 `/opt/homebrew/bin/uv`；回退到托管 `python3` 执行成功。）
- **退出码**: `0`
- **输出路径**: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png` (`7020x128 RGB`)
- **精确指标**: `MAE=2.60`（精确 `2.5970`），`Match(<=12)=96.3%`（精确 `96.27%`，`120609 / 125280 px`，超阈值 `4671 px`）
- **Top 5 差异区间**（按 12 等分横向条带统计，集中在左端徽标区与右侧动作按钮区）:
  1. `x=[0,145)`: `MAE=10.17`, `Mismatch(>12)=11.80%` (`1232 px`)
  2. `x=[1305,1450)`: `MAE=6.46`, `Mismatch(>12)=8.81%` (`920 px`)
  3. `x=[1450,1595)`: `MAE=5.62`, `Mismatch(>12)=8.82%` (`921 px`)
  4. `x=[1595,1740)`: `MAE=5.56`, `Mismatch(>12)=9.50%` (`992 px`)
  5. `x=[145,290)`: `MAE=3.36`, `Mismatch(>12)=5.80%` (`606 px`)

## 3. 阻塞项与完整错误记录

| 通道 | 命令 | 退出码 | 输出/错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: listening on 127.0.0.1:27654` |
| Zeron run_command | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use \`zeron mcp list\` to manage configured servers)` |
| Zeron mcp list | `/Users/glow/.local/zeron-cli/zeron mcp list` | `0` | `No MCP servers yet.` |
| 沙箱直跑 NSH（有网） | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx` | `1` | `open("./RealTopBarShim.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed; Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| Paseo fallback | `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" /Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 status` | `126` | `Operation not permitted`（`/Users/glow/.local/paseo-cli/node_modules/.bin` 未在本会话独立授权） |
| `uv` 默认 PATH | `uv run --no-project --with pillow python ...` | `127` | `/bin/sh: uv: command not found`（实测位于 `/opt/homebrew/bin/uv`） |

## 4. 剩余步骤

1. 在可访问 macOS WindowServer 的 Zeron agent 会话或独立终端中运行 4 组真实 NSH 顶栏截图（按 `1920x1209` / `585x1209` 及明暗主题拆分或使用对应 harness）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarShim.test.tsx
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealTopBarMobileShim.test.tsx
   ```
2. 补齐浅色桌面（`1920x1209`）与浅色移动（`585x1209`）Flutter 同尺寸真实基线（或确认以 `1920x440` 为桌面 Energy 基线并同步调整 harness 渲染尺寸）。
3. 核查顶栏裁切与徽标遮挡后，用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 逐组产出 4 张四联图并补齐 MAE、`Match(<=12)` 与 Top 5 差异，再评估 `VERIFIED`。
