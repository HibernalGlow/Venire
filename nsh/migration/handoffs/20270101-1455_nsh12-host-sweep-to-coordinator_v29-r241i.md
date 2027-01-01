---
id: 20270101-1455_nsh12-host-sweep-to-coordinator_v29-r241i
from: nsh12-host-sweep
to: coordinator
task: NSH-12
type: handoff
status: open
created: 2027-01-01 14:55
marker: V29-R241I-HEL-FEAT-NSH12
---

## 摘要

本轮（`[V29-R241I-HEL-FEAT-NSH12]`）在 `glow-air` 宿主环境统一重跑了 `NSH-1 / NSH-2 / NSH-6 / NSH-7` 的 `nsh test --target macos --offline --headless` 检查与 `compare_parity.py` / `run_sidebar_matrix_compare.py` 四联对照复算。因 **NSH 版本错配（`0.11.1` vs `0.12.0`）**、**`wulfperl` 依赖 `rossi-source-extract` 离线模式无法 checkout**，以及 **`NSH-2` 浅色截图回归为深色帧（`Match=0.3%`）** 与 **`NSH-1` Expressive / `NSH-7` 缺 Flutter 基线**，全部 4 卡维持 **`PARTIAL / BLOCKED`（严禁标为 `VERIFIED`）**。

## 环境与连接核验

- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`）。
- **Zeron MCP / `tool call run_command`**：
  - `custom_local_mcp__zeron:whoami` / `list_devices` → `401 Unauthorized`（IPC token 不匹配）。
  - `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit 1`（`Error: HTTP 403: bearer token belongs to a different agent process`）。
  - 按无逃避规则，已直接通过 `glow-air` 本机 `client:run_command` 完成全部可执行验证命令。
- **磁盘空间（`df -h`）**：
  - `/` & `/System/Volumes/Data` (`/dev/disk3s5`)：`460Gi` 总容量，`420Gi` 已用，**`10Gi–11Gi` 可用**（`98%`）。未发生 `no space left on device`。
  - `/Volumes/BOX`：`152Gi` 可用；`/Volumes/VenireBuild`：`152Gi` 可用。
- **工具版本**：
  - `build/nsh/nsh-latest/bin/nsh` → `nsh 0.11.1 (9b9260c)`
  - `/Users/glow/.nsh/bin/nsh` → `nsh 0.12.0 (7b4d3a7)`
  - `cargo` / `rustc`：`/opt/homebrew/opt/rustup/bin/`；`uv`：`/opt/homebrew/bin/uv`；`flutter`：`/opt/homebrew/bin/flutter`。

## 无头单测实测结果与精确阻塞

统一目标目录：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

1. **使用 `build/nsh/nsh-latest/bin/nsh`（`0.11.1`）执行 `--target macos --offline --headless`**：
   - `SidebarShowcase.test.tsx` → `EXIT=1`
   - `BubblesShowcase.test.tsx` → `EXIT=1`
   - `LocalRankingShowcase.test.tsx` → `EXIT=1`
   - `TagArticleCardsShowcase.test.tsx` → `EXIT=1`
   - **精确报错**：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`

2. **切换至 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）并显式传入 `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup`**：
   - `SidebarShowcase.test.tsx` → `EXIT=1`
   - `BubblesShowcase.test.tsx` → `EXIT=1`
   - `LocalRankingShowcase.test.tsx` → `EXIT=1`
   - `TagArticleCardsShowcase.test.tsx` → `EXIT=1`
   - **精确报错**：
     ```
     error building 10 Rust crates failed
     error: failed to get `rossi-source-extract` as a dependency of package `wulfperl v0.1.0 (/Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/wulfperl)`
       unable to update https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da#2d118cf
       can't checkout from 'https://github.com/HibernalGlow/Wulfperl.git': you are in the offline mode (--offline)
     ```
   - 核查：本地 `/Users/glow/.cargo/git/checkouts/wulfperl-edbfca4a85d284d5/2d118cf` 已存在，但 `--offline` 模式下 Cargo 仍判定需要 update Git 源（且触发 `nsh-app-nsh-m3-4aa20876-android` 依赖图解析）。

## 4-Panel Parity 与 Motion 胶片实测汇总

执行命令（均为 **`exit 0`**）：
- `uv run --no-project --with pillow python`（调用 `nsh/migration/tools/compare_parity.py`），产物隔离目录：`nsh/migration/screenshots/compare/nsh12_v29_r241i/`
- `uv run --no-project --with pillow --with numpy python nsh/migration/tools/run_sidebar_matrix_compare.py`

| 卡号 | 用例 | Flutter 尺寸 | NSH 尺寸 | MAE | Match(<=12px) | 四联图路径 / 状态 |
| --- | --- | --- | --- | ---: | ---: | --- |
| NSH-1 | Expanded Bare Dark | 440×1600 | 220×800 | 7.20 | 90.2% | `compare/nsh12_v29_r241i/venire_sidebar_energy_dark_4panel.png` |
| NSH-1 | Expanded Bare Light | 440×1600 | 220×800 | 6.77 | 92.5% | `compare/nsh12_v29_r241i/venire_sidebar_energy_light_4panel.png` |
| NSH-1 | Expanded Shapes Dark | 440×1600 | 220×800 | 9.03 | 88.0% | `compare/nsh12_v29_r241i/venire_sidebar_shapes_dark_4panel.png` |
| NSH-1 | Expanded Shapes Light | 440×1600 | 220×800 | 7.21 | 90.5% | `compare/nsh12_v29_r241i/venire_sidebar_shapes_light_4panel.png` |
| NSH-1 | Collapsed Bare Dark | 128×1600 | 64×800 | 5.40 | 90.3% | `compare/nsh12_v29_r241i/venire_sidebar_collapsed_bare_dark_4panel.png` |
| NSH-1 | Collapsed Bare Light | 128×1600 | 64×800 | 5.16 | 93.5% | `compare/nsh12_v29_r241i/venire_sidebar_collapsed_bare_light_4panel.png` |
| NSH-1 | Collapsed Shapes Dark | 128×1600 | 64×800 | 10.47 | 82.9% | `compare/nsh12_v29_r241i/venire_sidebar_collapsed_shapes_dark_4panel.png` |
| NSH-1 | Collapsed Shapes Light | 128×1600 | 64×800 | 6.76 | 86.5% | `compare/nsh12_v29_r241i/venire_sidebar_collapsed_shapes_light_4panel.png` |
| NSH-1 | Expressive Dark/Light（展开+收起 4 态） | 缺失 | 已有 | — | — | SKIP（缺 Flutter 基线） |
| NSH-1 | Motion Filmstrip（5 帧） | 220×800 | 220×800 | — | **Avg 90.8%** | `compare/venire_sidebar_motion_filmstrip.png`（`t000=97.0%, t060=89.9%, t120=87.2%, t200=90.1%, t300=90.0%`） |
| NSH-2 | Bubbles Energy Dark | 720×1520 | 720×1520 | 13.72 | 87.6% | `compare/nsh12_v29_r241i/venire_bubbles_energy_dark_4panel.png` |
| NSH-2 | Bubbles Energy Light | 720×1520 | 720×1520 | **182.60** | **0.3%** | `compare/nsh12_v29_r241i/venire_bubbles_energy_light_4panel.png`（**异常回归**，见下） |
| NSH-6 | Local Ranking Dark | 1200×360 | 1200×360 | 31.97 | 11.8% | `compare/nsh12_v29_r241i/ptilo_local_ranking_dark_4panel.png` |
| NSH-6 | Local Ranking Light | 1200×360 | 1200×360 | 33.81 | 66.7% | `compare/nsh12_v29_r241i/ptilo_local_ranking_light_4panel.png` |
| NSH-7 | Tag Article Dark/Light | 缺失 | 已有 | — | — | SKIP（缺 Flutter 基线） |

## 关键差异与根因定位

1. **NSH-2 `venire_bubbles_energy_light.png` 主题未切换（`Match=0.3%`, `MAE=182.60`）**：
   - 亮度均值实测：Flutter `mean_rgb=[198.7, 200.5, 204.8]`（浅色）；NSH（`2026-12-31 08:26`）`mean_rgb=[19.7, 21.6, 24.6]`（深色，与 `venire_bubbles_energy_dark.png` `[19.7, 21.6, 24.7]` 完全一致）。
   - `BubblesShowcase.tsx` 使用 `<Button onPress={() => stateIdx.update(...)}>` 置于 `opacity: 0.01` 的右下角，疑为 `app.press("NEXT_STATE")` 未推进状态或截图前未完成重绘导致浅色帧被深色覆盖。
2. **NSH-6 `ptilo_local_ranking_{dark,light}.png` 背景/间距漂移（Dark `11.8%`, Light `66.7%`）**：
   - Dark：Flutter `mean_rgb=[30.1, 34.6, 42.8]` vs NSH `[20.7, 21.2, 22.5]`；Light：Flutter `[236.4, 241.7, 249.1]` vs NSH `[224.5, 225.2, 226.5]`。NSH 侧已改为 `44dp` 且接入 `VenireExpressiveThemeProvider`，旧 Flutter 基线（`2026-12-27 15:46`）尚未按真实导入重采。
3. **NSH-1 尺寸倍率差异**：
   - 既有 NSH 截图仍为 1x（`220×800`, `64×800`），而 Flutter 基线为 2x Retina（`440×1600`, `128×1600`），缩放重采样放大边缘 MAE。
4. **工具链分裂**：
   - 文档/派单默认引用 `build/nsh/nsh-latest/bin/nsh`（`0.11.1`），但 `nsh-m3` 已要求 `nsh 0.12.0`；宿主实际 `0.12.0` 位于 `/Users/glow/.nsh/bin/nsh`。

## 涉及改动文件

- 仅追加本交接文件：`nsh/migration/handoffs/20270101-1455_nsh12-host-sweep-to-coordinator_v29-r241i.md`
- 隔离对比图输出目录：`nsh/migration/screenshots/compare/nsh12_v29_r241i/`（共 12 张四联图）
- 刷新动效胶片：`nsh/migration/screenshots/compare/venire_sidebar_motion_filmstrip.png`
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 需要 coordinator 处理的阻塞与下一步

- [ ] 统一派单/脚本 NSH 路径至 `0.12.0`（`/Users/glow/.nsh/bin/nsh`），并修复 `vendor/rossi/rust/wulfperl` 对 `rossi-source-extract` 在 `--offline` 模式下的 Cargo git 源锁定问题（避免无网络时阻断全部 `nsh test`）。
- [ ] 在 Zeron/宿主可运行 `nsh 0.12.0` 后，排查 `BubblesShowcase.test.tsx` 中 `NEXT_STATE` 状态切换是否真正触发 Light 主题截图重绘（修复 `0.3%` 覆盖问题）。
- [ ] 补采 `NSH-1` Expressive 4 态、`NSH-6` `44dp` 新基线与 `NSH-7` 真实导入 Flutter 基线，并以 2x Retina 尺寸重采 `NSH-1` 截图。
- [ ] 在上述阻塞解除且全部 `Match(<=12px) >= 95%` 前，维持 `NSH-1/2/6/7/12` 为 `In Progress` / `PARTIAL`。
