# V29-R215H-HEL-PARITY-CARDS-DESKTOP 回执

- **任务**: `V29-R215H-HEL-PARITY-CARDS-DESKTOP`（卡片桌面真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **关联任务卡**: `NSH-3` — `[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比`（`ordinal: 3000`，`dependencies: []`，`assignee: @group-d`，`status: In Progress`，`labels: [group-d, needs-real-baseline, blocked]`）
- **核实目录**: `nsh/migration/screenshots/group_d_cards_real/`（仓库内不存在 `nsh/migration/screenshots/group_cards_desktop/`，已核实唯一同主题卡片截图组为 `group_d_cards_real/`）
- **状态**: **BLOCKED / 未标为 VERIFIED**（本轮 `ZERON_RUN_FILE` 缺失导致 `zeron tool call run_command` 失败，且沙箱直接运行 `nsh test` 报 `cannot start a dev server: Operation not permitted (os error 1)`，无法新采同尺寸桌面 NSH 原图；同时组内现有 Flutter 裁片尺寸与 `840x840` NSH 图不一致，严禁跨尺寸混比作验收）
- **写入范围**: 仅新增 `nsh/migration/screenshots/group_d_cards_real/compare_r215h/` 下两张同尺寸回归四联图与本回执；未碰源码、`vendor/`、`.nsh/`、共享热点文件（`App.tsx`、`nsh/theme.json`、`index.ts`、`ledger/`）及 `done_queue.jsonl`；未执行 `git commit`。

## 1. Zeron CLI 与目录环境状态
- `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已关联并获准访问。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: listening on 127.0.0.1:27654`

## 2. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `echo '{"command": "echo ZERON_OK && pwd"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `cd .../group_d_cards_real && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx` | `1` | `open("./FeedCardsRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |
| `python3 -c "..."`（PNG 头部精确尺寸核实） | `0` | 输出 `group_d_cards_real/{flutter,nsh,compare,compare_r213c}/` 精确像素尺寸 |
| `uv run --no-project --with pillow python - << 'EOF'`（尺寸核实与量化差异计算） | `0` | 计算 `840x840` NSH 同尺寸回归指标及 `tab-discover` vs `assembled_demo_desktop_dark` 跨尺寸诊断指标 |
| `uv run --no-project --with pillow python .../compare_parity.py ...`（dark `840x840` 回归四联图） | `0` | `MAE=7.65`, `Match(<=12)=89.8%` → `compare_r215h/ptilo_feed_cards_dark_840_regression_4panel.png` |
| `uv run --no-project --with pillow python .../compare_parity.py ...`（light `840x840` 回归四联图） | `0` | `MAE=11.75`, `Match(<=12)=88.9%` → `compare_r215h/ptilo_feed_cards_light_840_regression_4panel.png` |

## 3. 原图与四联图精确尺寸核实（严禁跨尺寸混比）

### `group_d_cards_real/flutter/`（组件裁片，无 `840x840` 同尺寸基线）
- `real_artwork_card_multipage.png`: `332x344` (`RGBA`, `133904 bytes`)
- `real_artwork_card_single.png`: `332x466` (`RGBA`, `194059 bytes`)
- `real_ranking_strip_1_3.png`: `582x280` (`RGBA`, `189969 bytes`)

### `flutter_latest/ptilo/desktop/`（实机整页桌面基线）
- `tab-discover.png`: `1920x1209` (`RGBA`, `1774468 bytes`)
- `tab-recommend.png`: `1920x1209` (`RGBA`, `2317522 bytes`)
- `discover-recommend.png`: `1920x1209` (`RGBA`, `5798363 bytes`)

### `group_d_cards_real/nsh/`（现有实图）
- `ptilo_feed_cards_dark.png`: `840x840` (`RGBA`, `243386 bytes`, `2026-12-30`)
- `ptilo_feed_cards_dark_2x.png`: `840x840` (`RGBA`, `289816 bytes`, `2026-12-27`)
- `ptilo_feed_cards_light.png`: `840x840` (`RGBA`, `283979 bytes`, `2026-12-30`)
- `ptilo_feed_cards_light_2x.png`: `840x840` (`RGBA`, `316260 bytes`, `2026-12-27`)
- `ptilo_feed_cards_motion_t{0,40,80,120,160,200,240}.png`: `840x840` (`RGBA`, `2026-12-30`)

### `nsh_latest/`（既有桌面拼接图，与 `1920x1209` 尺寸不一致）
- `assembled_demo_desktop_dark.png`: `2360x1520` (`RGBA`, `1551385 bytes`)

### 本轮新增隔离四联图（`group_d_cards_real/compare_r215h/`）
- `ptilo_feed_cards_dark_840_regression_4panel.png`: `3420x896`（同尺寸 `840x840` NSH 暗色回归：12-27 vs 12-30，**非 Flutter vs NSH 基线对照**）
- `ptilo_feed_cards_light_840_regression_4panel.png`: `3420x896`（同尺寸 `840x840` NSH 亮色回归：12-27 vs 12-30，**非 Flutter vs NSH 基线对照**）

### 既有四联图（未覆盖，`group_d_cards_real/compare/`）
- `ptilo_feed_cards_dark_4panel.png`: `3420x896` (`RGB`)
- `ptilo_feed_cards_light_4panel.png`: `3420x896` (`RGB`)
- `feed_cards_mobile_4panel.png`: `2400x1265` (`RGB`) — 移动跨尺寸诊断产物

## 4. 量化结果与 Top 5 差异区域（4×3 网格）

### 4.1 同尺寸 `840x840` NSH 暗色回归（`ptilo_feed_cards_dark_2x.png` 12-27 vs `ptilo_feed_cards_dark.png` 12-30）
- **四联图**: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/compare_r215h/ptilo_feed_cards_dark_840_regression_4panel.png`
- **MAE**: `7.65`
- **Match(<=12)**: `89.8%`
- **Top 5 差异区域**:
  1. `cell(3,0) [0:280,630:840]`: `MAE=19.41`, `Match(<=12)=74.6%`
  2. `cell(3,1) [280:560,630:840]`: `MAE=14.36`, `Match(<=12)=82.9%`
  3. `cell(1,0) [0:280,210:420]`: `MAE=12.74`, `Match(<=12)=83.7%`
  4. `cell(3,2) [560:840,630:840]`: `MAE=9.14`, `Match(<=12)=92.9%`
  5. `cell(1,1) [280:560,210:420]`: `MAE=8.95`, `Match(<=12)=86.2%`

### 4.2 同尺寸 `840x840` NSH 亮色回归（`ptilo_feed_cards_light_2x.png` 12-27 vs `ptilo_feed_cards_light.png` 12-30）
- **四联图**: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/compare_r215h/ptilo_feed_cards_light_840_regression_4panel.png`
- **MAE**: `11.75`
- **Match(<=12)**: `88.9%`
- **Top 5 差异区域**:
  1. `cell(3,0) [0:280,630:840]`: `MAE=31.88`, `Match(<=12)=71.7%`
  2. `cell(3,1) [280:560,630:840]`: `MAE=21.47`, `Match(<=12)=80.4%`
  3. `cell(1,0) [0:280,210:420]`: `MAE=15.40`, `Match(<=12)=82.7%`
  4. `cell(1,1) [280:560,210:420]`: `MAE=14.82`, `Match(<=12)=85.5%`
  5. `cell(3,2) [560:840,630:840]`: `MAE=10.88`, `Match(<=12)=91.6%`

### 4.3 桌面跨尺寸诊断（`flutter_latest/ptilo/desktop/tab-discover.png` `1920x1209` vs `nsh_latest/assembled_demo_desktop_dark.png` `2360x1520` → 缩放至 `1920x1209`；**仅作定位参考，严禁作同尺寸验收**）
- **MAE**: `82.66`
- **Match(<=12)**: `18.4%`
- **Top 5 差异区域**:
  1. `cell(3,0) [0:640,906:1209]`: `MAE=112.07`, `Match(<=12)=9.6%`
  2. `cell(1,0) [0:640,302:604]`: `MAE=111.71`, `Match(<=12)=16.4%`
  3. `cell(2,1) [640:1280,604:906]`: `MAE=103.53`, `Match(<=12)=6.1%`
  4. `cell(1,1) [640:1280,302:604]`: `MAE=103.09`, `Match(<=12)=12.4%`
  5. `cell(2,0) [0:640,604:906]`: `MAE=101.61`, `Match(<=12)=11.7%`

## 5. 阻塞原因与剩余步骤
1. **阻塞 1（执行通道与 GUI）**：当前会话 `ZERON_RUN_FILE` 缺失（`os error 2`），无法通过 `zeron tool call run_command` 派发非沙箱命令；沙箱内直跑 `nsh test --target macos --offline FeedCardsRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`。
2. **阻塞 2（缺少同尺寸真实 Flutter 基线）**：`group_d_cards_real/flutter/` 内仅有 `332x344`、`332x466`、`582x280` 裁片，`flutter_latest/ptilo/desktop/` 为 `1920x1209`，均与 `FeedCardsRealParity.test.tsx` 输出 `840x840` 不匹配。
3. **剩余步骤（需在有效 Zeron/宿主机 GUI 终端执行）**:
   1. 采集同尺寸桌面 NSH 原图：
      ```bash
      cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real
      CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx
      ```
   2. 采集同尺寸（`840x840`）真实导入 `ptilo_feed_cards.dart` 的 Flutter 基线，或将桌面整页 NSH harness 改为 `1920x1209` 对照 `flutter_latest/ptilo/desktop/tab-discover.png`。
   3. 移动端（`585x1209`）按 `20261230-r215e_hel-parity-cards-mobile.md` 剩余步骤修复断言并补采 `nsh/ptilo_feed_cards_mobile_dark.png`。
   4. 在同尺寸、同主题、同状态条件下运行 `compare_parity.py` 且 `Match(<=12) >= 95%` 后，方可由 coordinator 标为 `VERIFIED`。
