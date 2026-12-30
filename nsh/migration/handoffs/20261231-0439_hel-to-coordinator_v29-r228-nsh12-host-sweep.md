---
id: 20261231-0439_hel-to-coordinator_v29-r228-nsh12-host-sweep
from: hel
to: coordinator
task: NSH-12
round: V29-R228-HEL-NSH12
type: handoff
status: open
created: 2026-12-31 04:39
---

# [V29-R228-HEL-NSH12] NSH-12 Host-Sweep 复跑与阻塞回报

## 结论（未标 `VERIFIED`）

- 本轮仅在独立目录 `nsh/migration/screenshots/compare_r228_nsh12/` 重跑全部现有 `NSH-1` / `NSH-2` / `NSH-6` 四联图（`12/12` 通过 `EXIT=0`）；**未改动任何业务源码、系统设置、共享热点文件，也未重启 Zeron 或打开新标签**。
- **`NSH-1` / `NSH-2` / `NSH-6` / `NSH-7` 均不得标为 `VERIFIED`**，原因：
  1. 宿主机 Zeron MCP 不可达（IPC 未监听 / 401）且沙盒 shell 无权访问 `~/.nsh/bin` 与 `~/.cargo/bin`，本轮未能重跑 `nsh test --target macos --offline`。
  2. 现有 12 对对比图均存在 **Flutter 2x Retina vs NSH `--headless` 1x DPR** 尺寸偏差，全部 `< 95%`。
  3. `NSH-1` Expressive 4 态与 `NSH-7` Dark/Light 缺少 Flutter 真实基线；`NSH-6` 对照的仍是旧基线（与 Dart 44px 高度对齐后错位）。

## 1. 任务卡核对（Ordinal / 状态 / 依赖）

| 任务 | Ordinal | 当前状态 | 缺失 / 阻塞点 |
| --- | --- | --- | --- |
| `NSH-1` `[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收` | `1000` | `In Progress` (`PARTIAL`) | Expressive 4 态无 Flutter 基线；Energy 8 态 1x vs 2x DPR 未达 95%；Motion Filmstrip 未复核 |
| `NSH-2` `[Group B] SidebarWorkspaceBubbles 真实基线复核与验收` | `2000` | `In Progress` (`PARTIAL`) | `group_b_bubbles_real/` 现为 0 PNG；Energy Dark/Light 1x vs 2x DPR 未达 95% |
| `NSH-6` `[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采` | `6000` | `In Progress` (`PARTIAL`) | 缺少真实导入 Dart 基线（现存旧基线与 44px 高度对齐后错位，73.0%/74.0%） |
| `NSH-7` `[Tag & Article] PtiloSpotlightArticleCard 真实导入基线重采与验收` | `7000` | `In Progress` (`PARTIAL`) | Flutter 真实基线缺失（仅 NSH `540x380`） |
| `NSH-12` `[Host Sweep] 在 Zeron/宿主环境统一重跑 NSH-1/2/6/7 真实基线与 4-Panel 验收` | `12000` | `In Progress` | 依赖 `NSH-1/2/6/7`；本轮受 Zeron IPC 与沙盒路径隔离阻塞 |

注：真机实拍目录 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（1920×1209）与 `mobile/`（585×1209）已存在，但仅覆盖整页截图（如 `discover-ranking.png`、`tab-discover.png`、`tab-ranking.png`、`ranking-density.png`），不含 `NSH-1` Expressive、`NSH-6` 独立控件或 `NSH-7` 卡片的独立裁切基线。

## 2. 工具链与 Zeron 状态记录

- 目录关联：`client:connect_folders` 已连接 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（未翻阅私密文件）。
- **`/Users/glow/.local/zeron-cli/zeron status`** → **`EXIT=0`**
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- **`custom_local_mcp__zeron:whoami` / `list_devices`** → **`client.mcp_failed`**
  - `ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)`
- **沙盒 shell 工具链检查**（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - `nsh`: `missing`（`/Users/glow/.nsh/bin: Operation not permitted`）
  - `cargo`: `missing`（`/Users/glow/.cargo/bin: Operation not permitted`）
  - `uv`: `/opt/homebrew/bin/uv`
  - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` → **`EXIT=2`**（离线沙盒 DNS 失败：`Failed to fetch: https://pypi.org/simple/pillow/`，已终止）
  - 托管 `python3 nsh/migration/tools/compare_parity.py ...`（离线内置 Pillow）→ **`EXIT=0`**（12/12 生成完成）

## 3. 四联图复算结果（`compare_r228_nsh12/`）

输出目录：`nsh/migration/screenshots/compare_r228_nsh12/`（不覆盖并行产物）。

| 任务 | 场景 | Flutter 尺寸 | NSH 尺寸 | EXIT | MAE | Match(<=12) | 四联图路径 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSH-1 | Expanded Bare Dark | 440×1600 | 220×800 | 0 | 7.20 | 90.2% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_expanded_bare_dark.png` |
| NSH-1 | Expanded Bare Light | 440×1600 | 220×800 | 0 | 6.77 | 92.5% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_expanded_bare_light.png` |
| NSH-1 | Expanded Shapes Dark | 440×1600 | 220×800 | 0 | 9.03 | 88.0% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_expanded_shapes_dark.png` |
| NSH-1 | Expanded Shapes Light | 440×1600 | 220×800 | 0 | 7.21 | 90.5% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_expanded_shapes_light.png` |
| NSH-1 | Collapsed Bare Dark | 128×1600 | 64×800 | 0 | 5.40 | 90.3% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_collapsed_bare_dark.png` |
| NSH-1 | Collapsed Bare Light | 128×1600 | 64×800 | 0 | 5.16 | 93.5% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_collapsed_bare_light.png` |
| NSH-1 | Collapsed Shapes Dark | 128×1600 | 64×800 | 0 | 10.47 | 82.9% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_collapsed_shapes_dark.png` |
| NSH-1 | Collapsed Shapes Light | 128×1600 | 64×800 | 0 | 6.76 | 86.5% | `nsh/migration/screenshots/compare_r228_nsh12/nsh1_collapsed_shapes_light.png` |
| NSH-1 | Expressive 4 态（展开/收起 × 暗/亮） | MISSING | 220×800 / 64×800 | SKIP | — | — | 缺 Flutter 基线 |
| NSH-2 | Bubbles Energy Dark | 720×1520 | 360×760 | 0 | 4.94 | 91.4% | `nsh/migration/screenshots/compare_r228_nsh12/nsh2_bubbles_energy_dark.png` |
| NSH-2 | Bubbles Energy Light | 720×1520 | 360×760 | 0 | 4.47 | 92.8% | `nsh/migration/screenshots/compare_r228_nsh12/nsh2_bubbles_energy_light.png` |
| NSH-6 | Local Ranking Dark | 1200×360 | 600×180 | 0 | 17.60 | 73.0% | `nsh/migration/screenshots/compare_r228_nsh12/nsh6_local_ranking_dark.png` |
| NSH-6 | Local Ranking Light | 1200×360 | 600×180 | 0 | 13.72 | 74.0% | `nsh/migration/screenshots/compare_r228_nsh12/nsh6_local_ranking_light.png` |
| NSH-7 | Tag Article Dark | MISSING | 540×380 | SKIP | — | — | 缺 Flutter 基线 |
| NSH-7 | Tag Article Light | MISSING | 540×380 | SKIP | — | — | 缺 Flutter 基线 |

## 4. 关键差异与剩余步骤

1. **恢复 Zeron IPC 或授权 `~/.nsh` 与 `~/.cargo`**：待调度者/宿主机恢复 `127.0.0.1:27654` IPC（或通过非沙盒宿主终端）后，以 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 重跑 `SidebarShowcase.test.tsx`、`BubblesShowcase.test.tsx`、`LocalRankingShowcase.test.tsx`、`TagArticleCardsShowcase.test.tsx`。
2. **统一 2x Retina DPR**：修复 `--headless` 1x 输出与 Flutter 2x 基线的缩放重采样误差，避免 CJK 字体与细边框被放大扣分。
3. **补采真实 Flutter 导入基线**：补齐 `NSH-1` Expressive 4 态、`NSH-6`（Dart 44px 最新高度）、`NSH-7`（`PtiloSpotlightArticleCard`）真实基线后再重跑 `compare_parity.py`。
4. **整页基线覆盖**：`NSH-1/2/6/7` 仍需补齐同尺寸/同主题/同状态的桌面 `1920×1209` 与移动 `585×1209` 验收矩阵。
