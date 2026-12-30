# V29-R213-HEL-PARITY-CARDS-MOBILE 回执

- **任务**: `V29-R213-HEL-PARITY-CARDS-MOBILE`（补齐 Feed Cards 移动端 4-Panel 对照）
- **日期**: `2026-12-30`
- **目录**: `nsh/migration/screenshots/group_d_cards_real/`
- **状态**: **BLOCKED / 未标为 VERIFIED**（沙箱无 GUI WindowServer/XPC 导致 `585×1209` 真实 NSH 截图无法在本机终端直采；已补齐零依赖 `resolve.alias` shim 与 `585×1209` 移动端 harness，并基于现有真实截图生成跨尺寸诊断四联图，严禁作为同尺寸验收通过）

## 1. Zeron CLI 与环境状态
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- NSH 版本: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（退出码 `0`）

## 2. 本轮目录变更（仅限 `group_d_cards_real/` 与本回执）
- 复用 `group_discover_shell_real/` 的零依赖 shim 至本组：
  - `nsh/migration/screenshots/group_d_cards_real/nsh-m3.shim.tsx`
  - `nsh/migration/screenshots/group_d_cards_real/nsh-m3-icons.shim.ts`
- 更新 `nsh/migration/screenshots/group_d_cards_real/nsh.json` 增加 `resolve.alias`（`nsh-m3`、`nsh-m3/icons/rounded`），**未写入** `dependencies: {"nsh-m3": ...}`，避免 `.describe.lock`。
- 新增移动端 `585×1209` 独立 harness 与测试（不覆盖原有 `420×420` 桌面/组件文件）：
  - `nsh/migration/screenshots/group_d_cards_real/FeedCardsMobileParity.tsx`
  - `nsh/migration/screenshots/group_d_cards_real/FeedCardsMobileParity.test.tsx`
- 未修改源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git add/commit/push`。

> 注：`git status` 可见本组 `nsh/ptilo_feed_cards_*.png` 此前已存在未提交修改（非本轮操作覆盖）。

## 3. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 695)，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx`（无 shim） | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`expressive_motion.tsx` / `expressive_theme.tsx`） |
| 同上（接入零依赖 `resolve.alias` shim，无网络） | `1` | `open("./FeedCardsMobileParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 同上（接入零依赖 `resolve.alias` shim，允许网络） | `1` | 60s 超时：`the host did not connect in 60 s`；`nsh-macos-host` 报 `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice` |
| `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../tab-discover.png" ".../assembled_demo_mobile_dark.png" ".../compare/feed_cards_mobile_4panel.png" "..."` | `0` | `MAE=75.80, Match(<=12)=12.5%`（**诊断用途，跨原生尺寸**） |

## 4. 基线与原图精确信息（严禁跨尺寸混比）
- **Flutter 真实移动端基线（同尺寸目标 `585×1209`）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209`, RGBA, `529,443 bytes`）— 含 `#1~#3` 排行条、`热度标签`（`PtiloTrendingTagCard` ×3）、`最新投稿`（`PtiloOverlayArtworkCard` ×2）
  - 备选参考：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-recommend.png`（`585×1209`, RGBA, `1,510,751 bytes`）— 纯 2 列 `PtiloOverlayArtworkCard` 信息流
  - 说明：`flutter_latest/ptilo/mobile/` 下无无外壳的纯组件级 `585×1209` 卡片基线；`group_d_cards_real/flutter/` 仅存 3 张裁片（`real_artwork_card_multipage.png` `332×344`、`real_artwork_card_single.png` `332×466`、`real_ranking_strip_1_3.png` `582×280`）。
- **本组待采 `585×1209` 真实 NSH 原图**：
  - 目标路径：`nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_mobile_dark.png`（**未生成**，因沙箱无 WindowServer/XPC）
- **诊断对照使用之现有真实 NSH 移动端截图**：
  - `nsh/migration/screenshots/nsh_latest/assembled_demo_mobile_dark.png`（`780×1548`, RGBA, `1,072,878 bytes`，含 `热度标签` 与 `当前最热` 2 列 `PtiloOverlayArtworkCard`，**与 `585×1209` 非同原生尺寸**，`compare_parity.py` 内部以 `LANCZOS` 缩放至 `585×1209`）
- **诊断四联图路径**：
  - `nsh/migration/screenshots/group_d_cards_real/compare/feed_cards_mobile_4panel.png`
  - **MAE**: `75.80`
  - **Match(<=12)**: `12.5%`

## 5. Top 5 区域差异（4×3 网格量化，`585×1209` 画布）
1. `cell(1,1)` `[195:390, 302:604]`: `MAE=119.99`, `Match(<=12)=4.4%` — 中部区块错位：Flutter 为 `#1` 白底漫画排行主卡，NSH 为 `热度标签` 下的 `当前最热` 双列暗底插画卡。
2. `cell(1,0)` `[0:195, 302:604]`: `MAE=112.08`, `Match(<=12)=11.6%` — 左侧中部同样为 `#1` 白底漫画卡 vs 暖米色山景示例图卡片。
3. `cell(2,1)` `[195:390, 604:906]`: `MAE=96.82`, `Match(<=12)=4.9%` — 下中部：Flutter 为 `热度标签` 标题与 3 列小卡片，NSH 为首排大卡片下半区。
4. `cell(2,2)` `[390:585, 604:906]`: `MAE=93.18`, `Match(<=12)=12.8%` — 右下中部：Flutter 为 `探索 40 ->` 与第 3 张标签卡，NSH 为首排右卡封面与心形按钮区。
5. `cell(1,2)` `[390:585, 302:604]`: `MAE=88.00`, `Match(<=12)=15.1%` — 右上中部：Flutter 为 `#2`、`#3` 排行卡，NSH 为 `热度标签` 右缘截断卡与空白区。

## 6. 阻塞原因与剩余步骤
- **阻塞**: 当前 `client:run_command` 沙箱无法连接 macOS WindowServer/XPC（`com.apple.hiservices-xpcservice` Connection invalid），且 Zeron IPC 未监听 `127.0.0.1:27654`，因此无法在无 GUI 沙箱内完成 `nsh-macos-host` 实时截图采集。
- **剩余步骤（供有 GUI 的宿主机/调度者执行）**:
  1. 在可连接 WindowServer 的终端运行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx
     ```
  2. 产出同尺寸 `585×1209` 的 `nsh/ptilo_feed_cards_mobile_dark.png` 后，如需与真实页面对齐，建议同时补齐顶部导航/底栏及同构测试数据与真实素材，再运行：
     ```bash
     uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
       "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
       "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_mobile_dark.png" \
       "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_d_cards_real/compare/feed_cards_mobile_4panel.png" \
       "V29-R213 group_d_cards_real Mobile (tab-discover 585x1209 vs NSH 585x1209)"
     ```
  3. 仅在同原生尺寸、同主题、同数据状态且 `Match(<=12) >= 95%` 时标记 `VERIFIED`。
