# [V29-R237O-HEL-NSH-38] NSH-38 信息流与瀑布流细节增量核对及 R237O 隔离四联图报告

- **任务卡**: `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比` (`ordinal: 38000`, `dependencies: []`)
- **状态**: `PARTIAL`（本轮完成隔离 harness 类型修复与 6 组更新四联图量化对比；因当前会话缺少 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 且沙盒拦截 `com.apple.hiservices-xpcservice` 与 `paseo` CLI，无法重跑修改后的 `nsh-macos-host` 实图采集，严守证据门槛，禁止虚标 `VERIFIED`）
- **独立产物目录**: `nsh/migration/screenshots/r237o_hel_nsh38_feed_masonry/`（未覆盖 `r234_hel_nsh38_feed_masonry/` 或任何并行组目录）
- **认领边界确认**: 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。

---

## 1. 任务卡、已有交接与源码核对

1. **任务卡核对**: `backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`（`status: PARTIAL`, `ordinal: 38000`, `dependencies: []`）。
2. **最新交接核对**: `nsh/migration/handoffs/20261231-0812_group-feed-masonry-parity-to-coordinator_r234-hel-nsh38.md`（已于 R234 落盘 `PtiloArtworkBadgeRow.tsx` 内边距 `7×2.5` 与 `PtiloOverlayArtworkCard.tsx` 浮层底部/信息栏/标签行间距 4 处 1:1 校准；`errorContainer`/`onErrorContainer` 仍作为 `shared-file-request` 待 `coordinator` 补齐 `VenireResolvedColors`）。
3. **本轮隔离修复**:
   - 复制并修正 `nsh/migration/screenshots/r237o_hel_nsh38_feed_masonry/FeedCardsMobileParity.tsx`：将无效的 `accentFamily="orange"` 修正为 `accentFamily="yellow"`（对齐 `PtiloTrendingTagCard.tsx` 的 `PtiloTagAccentFamily = "blue" | "red" | "yellow" | "green"`）。

---

## 2. 执行命令、退出码与阻塞说明

| 步骤 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| 关联目录 | `client:connect_folders` | `0` | `/Users/glow/Base/Code/Freya/Venire`、`~/.local/zeron-cli`、`~/.zeron` 均已获准接入 |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| Zeron MCP 工具调用 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| Paseo 备选检查 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（stderr 阻断） | `/bin/sh: .../paseo: Operation not permitted` |
| 桌面端测试截图 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx` | `1` | `open("./FeedCardsRealParity.tsx"): the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| Workbench 类型检查（默认 HOME） | `PATH="/opt/homebrew/opt/rustup/bin:..." CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh check --offline` | `1` | 沙盒重定向 `HOME=/Users/glow/.gemini/users/user1`，读取 `~/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 失败并触发离线 DNS 解析失败 |
| Workbench 类型检查（真实 HOME） | `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo ... nsh check --offline` | `1` | `error File exists (os error 17)` |
| 四联图生成（6 组） | `/opt/homebrew/bin/uv run --offline --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | 6 组全部成功生成并输出 `MAE` / `Match(<=12)` |

---

## 3. 四联图产物与量化指标（R237O 隔离目录）

产物目录：`nsh/migration/screenshots/r237o_hel_nsh38_feed_masonry/compare/`

本轮改用仓内更新的 `2026-12-30` 全壳层 `group_recommend_shell_real/nsh/recommend_{desktop,mobile}_dark.png` 替换 R234 所引用的 `2026-12-28` `r54` 推荐页截图，并补齐 Following 与 Discover 信息流双端同主题（暗色）对比：

| 对比组 | Flutter 真实基线 | NSH 原图 | 四联图输出 | `MAE` | `Match(<=12)` | 较 R234 变化 |
| --- | --- | --- | --- | ---: | ---: | --- |
| Recommend 桌面暗色 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_desktop_dark.png` (`2026-12-30`) | `compare/r237o_recommend_desktop_dark_4panel.png` | `62.59` | `22.7%` | `MAE -20.27`, `Match +7.6pp` |
| Recommend 移动暗色 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_mobile_dark.png` (`2026-12-30`) | `compare/r237o_recommend_mobile_dark_4panel.png` | `68.39` | `25.4%` | `MAE -14.04`, `Match +6.2pp` |
| Following 信息流桌面暗色 | `flutter_latest/ptilo/desktop/tab-following.png` | `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `compare/r237o_following_desktop_dark_4panel.png` | `72.12` | `16.9%` | 新增基线对比 |
| Following 信息流移动暗色 | `flutter_latest/ptilo/mobile/tab-following.png` | `r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `compare/r237o_following_mobile_dark_4panel.png` | `81.65` | `16.9%` | 新增基线对比 |
| Discover 信息流桌面暗色 | `flutter_latest/ptilo/desktop/tab-discover.png` | `r54_neon_nsh38_parity_pass/raw/discover_desktop_dark.png` | `compare/r237o_discover_desktop_dark_4panel.png` | `81.00` | `11.8%` | 新增基线对比 |
| Discover 信息流移动暗色 | `flutter_latest/ptilo/mobile/tab-discover.png` | `r54_neon_nsh38_parity_pass/raw/discover_mobile_dark.png` | `compare/r237o_discover_mobile_dark_4panel.png` | `87.13` | `14.1%` | 新增基线对比 |

---

## 4. 差异分析与剩余步骤（回传调度者 / `coordinator`）

1. **宿主非沙盒重采（最高优）**：请在具有原生 macOS WindowServer 权限或 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的 Zeron 会话中执行：
   - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r234_hel_nsh38_feed_masonry`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx`
   - 重采后用 `compare_parity.py` 刷新 `MAE` 与 `Match(<=12)`。
2. **`shared-file-request` 延续（`expressive_theme.tsx`）**：请在 `VenireResolvedColors` 中补齐 `errorContainer` / `onErrorContainer` 语义色角色字段，便于 `PtiloArtworkBadgeRow`（`R-18`）与 `PtiloOverlayArtworkCard`（屏蔽标签）1:1 对齐 Flutter。
3. **像素差距主因**：当前推荐页全壳层对比 `Match(<=12)` 已提升至 `22.7%`（桌面）/ `25.4%`（移动），残余 `MAE 62.59–87.13` 主要来自真实在线 Pixiv 封面图与离线缩略图不同源、推荐页列数断点（桌面 5 列 / 移动 2 列）与左侧/顶部壳层差异；在同素材高分辨率缩略图接入与 `nsh-macos-host` 重采完成前保持 **`PARTIAL`**。
