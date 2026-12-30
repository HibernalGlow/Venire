# V29-R215E-HEL-PARITY-CARDS-MOBILE 回执

- **任务**: `V29-R215E-HEL-PARITY-CARDS-MOBILE`（卡片移动端真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **核实目录**: `nsh/migration/screenshots/group_d_cards_real/`（仓库内不存在 `nsh/migration/screenshots/group_cards_mobile/`，已通过 `*card*` 目录检索核实唯一卡片截图组为 `group_d_cards_real/`）
- **状态**: **BLOCKED / 未标为 VERIFIED**（本轮 `ZERON_RUN_FILE` 失效导致 `zeron tool call run_command` 失败，且 `client:run_command` 沙箱无法连接 macOS WindowServer/XPC `com.apple.hiservices-xpcservice`，备用 `paseo` CLI 报 `Operation not permitted`，因此无法直采 `585×1209` 真实 NSH 移动端截图 `nsh/ptilo_feed_cards_mobile_dark.png`；已完成全量尺寸核实、跨尺寸诊断指标复算与差异定位）

## 1. Zeron CLI 与目录环境状态
- `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已关联并获准访问。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: listening on 127.0.0.1:27654`
- 约束遵守：未修改任何源码、`vendor/`、`.nsh/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`；未执行 `git add/commit/push`。

## 2. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `uv run --no-project --with pillow python -c "..."`（尺寸核实） | `0` | 输出 `group_d_cards_real/{flutter,nsh,compare}/` 与 `flutter_latest/ptilo/mobile/discover-recommend.png` 全量精确像素尺寸 |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（运行 `FeedCardsMobileParity.test.tsx`） | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `cd .../group_d_cards_real && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 .../nsh test --target macos --offline FeedCardsMobileParity.test.tsx` | `1` | 60s 超时：`the host did not connect in 60 s`；`nsh-macos-host` 报 `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| `env -u ZERON_RUN_FILE /Users/glow/.local/zeron-cli/zeron tool list --search run` | `0` | stdout 提示：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" /Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 status` | `0` | stdout 提示：`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| `uv run --no-project --with pillow python - << 'EOF'`（诊断差异复算） | `0` | 复算 `tab-discover` vs `assembled_demo_mobile_dark` 及 `discover-recommend` vs `assembled_demo_mobile_dark` 精确 MAE、Match(<=12) 与 Top 5 区域差异 |

## 3. 原图与四联图精确尺寸核实（严禁跨尺寸混比）

### `group_d_cards_real/flutter/`（组件裁片，无整页同尺寸基线）
- `real_artwork_card_multipage.png`: `332×344` (RGBA)
- `real_artwork_card_single.png`: `332×466` (RGBA)
- `real_ranking_strip_1_3.png`: `582×280` (RGBA)

### `flutter_latest/ptilo/mobile/`（真机/实拍整页移动端基线，`585×1209`）
- `tab-discover.png`: `585×1209` (RGBA)
- `discover-recommend.png`: `585×1209` (RGBA)

### `group_d_cards_real/nsh/`（现有实图）
- `ptilo_feed_cards_dark.png`: `840×840` (RGBA)
- `ptilo_feed_cards_dark_2x.png`: `840×840` (RGBA)
- `ptilo_feed_cards_light.png`: `840×840` (RGBA)
- `ptilo_feed_cards_light_2x.png`: `840×840` (RGBA)
- `ptilo_feed_cards_motion_t{0,40,80,120,160,200,240}.png`: `840×840` (RGBA)
- **缺失**: `nsh/ptilo_feed_cards_mobile_dark.png`（`FeedCardsMobileParity.test.tsx` 目标输出，尺寸 `585×1209`）

### `group_d_cards_real/compare/`（现有四联图）
- `feed_cards_mobile_4panel.png`: `2400×1265` (RGB) — 既有跨尺寸诊断对照产物（`tab-discover.png` `585×1209` vs `nsh_latest/assembled_demo_mobile_dark.png` `780×1548`）
- `ptilo_feed_cards_dark_4panel.png`: `3420×896` (RGB) — 桌面既有四联图
- `ptilo_feed_cards_light_4panel.png`: `3420×896` (RGB) — 桌面既有四联图
- `compare_r213c/`: 空目录

## 4. 移动端诊断对照量化结果（跨原生尺寸，仅作定位参考，严禁作同尺寸验收）

### 4.1 `tab-discover.png` (`585×1209`) vs `assembled_demo_mobile_dark.png` (`780×1548` → `585×1209`)
- **MAE**: `75.80`
- **Match(<=12)**: `12.5%`
- **Top 5 区域差异（4×3 网格，`585×1209`）**:
  1. `cell(1,1) [195:390, 302:604]`: `MAE=119.99`, `Match(<=12)=4.4%`
  2. `cell(1,0) [0:195, 302:604]`: `MAE=112.08`, `Match(<=12)=11.6%`
  3. `cell(2,1) [195:390, 604:906]`: `MAE=96.82`, `Match(<=12)=4.9%`
  4. `cell(2,2) [390:585, 604:906]`: `MAE=93.18`, `Match(<=12)=12.8%`
  5. `cell(1,2) [390:585, 302:604]`: `MAE=88.00`, `Match(<=12)=15.1%`

### 4.2 `discover-recommend.png` (`585×1209`) vs `assembled_demo_mobile_dark.png` (`780×1548` → `585×1209`)
- **MAE**: `85.90`
- **Match(<=12)**: `11.3%`
- **Top 5 区域差异（4×3 网格，`585×1209`）**:
  1. `cell(1,2) [390:585, 302:604]`: `MAE=146.41`, `Match(<=12)=11.1%`
  2. `cell(1,1) [195:390, 302:604]`: `MAE=125.70`, `Match(<=12)=8.6%`
  3. `cell(1,0) [0:195, 302:604]`: `MAE=114.69`, `Match(<=12)=11.3%`
  4. `cell(2,1) [195:390, 604:906]`: `MAE=105.98`, `Match(<=12)=9.5%`
  5. `cell(2,0) [0:195, 604:906]`: `MAE=97.58`, `Match(<=12)=11.2%`

## 5. 阻塞原因与剩余步骤
1. **阻塞 1（执行通道与 GUI）**：当前会话内 `ZERON_RUN_FILE` 指向的 grant 文件已不存在（`os error 2`），无法通过 `zeron tool call run_command` 派发到无沙箱宿主；`client:run_command` 沙箱无法连接 `com.apple.hiservices-xpcservice`；备用 `paseo` 报 `Operation not permitted`。
2. **阻塞 2（前序断言记录）**：据 `20261230-r213c_hel-nsh66-waterfall.md`，`FeedCardsMobileParity.test.tsx` 在真实 GUI 环境下曾因首屏未滚动前断言 `"雪国列车"` 失败（`exit 1`）。
3. **待宿主/有效 Zeron 会话执行步骤**：
   1. 在有效 Zeron 会话或有 WindowServer 的宿主机终端运行：
      ```bash
      cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real
      CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx
      ```
   2. 若因 `"雪国列车"` 不在首屏导致 `exit 1`，修正 `FeedCardsMobileParity.test.tsx` 断言或补滚动步骤以落盘 `nsh/ptilo_feed_cards_mobile_dark.png`（`585×1209`）。
   3. 用同原生尺寸原图运行：
      ```bash
      uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
        "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
        "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_mobile_dark.png" \
        "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/compare/feed_cards_mobile_4panel.png" \
        "V29-R215E group_d_cards_real Mobile (tab-discover 585x1209 vs NSH 585x1209)"
      ```
   4. 仅在同原生尺寸、同主题、同状态且 `Match(<=12) >= 95%` 时标记 `VERIFIED`。
