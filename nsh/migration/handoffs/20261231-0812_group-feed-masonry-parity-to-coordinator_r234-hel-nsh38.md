# [V29-R234-HEL-NSH38] NSH-38 信息流与瀑布流细节对照还原及四联图对比报告

- **任务卡**: `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比` (`ordinal: 38000`, `dependencies: []`)
- **状态**: `PARTIAL`（本轮因沙盒拦截 `com.apple.hiservices-xpcservice` 且当前会话无 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 环境变量，未能在修改后重新拉起 `nsh-macos-host` 采集新截图；严守证据门槛，禁止虚标 `VERIFIED`）
- **独立产物目录**: `nsh/migration/screenshots/r234_hel_nsh38_feed_masonry/`（未覆盖任何并行组目录）
- **认领边界确认**: 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

---

## 1. Flutter 原版 vs NSH 源码逐项核对与已落盘修复

对照 `vendor/ptilo/flutter/lib/features/discover/{ptilo_feed_cards.dart,ptilo_feed_card_metadata.dart,ptilo_masonry_grid.dart}` 逐项检查后，在独立卡片组件目录修正了 4 处间距/内边距像素偏差：

1. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
   - `_CornerBadge` 内边距：`paddingHorizontal: 6 -> 7`，`paddingVertical: 2 -> 2.5`（对齐 Flutter `ptilo_feed_cards.dart:618` `EdgeInsets.symmetric(horizontal: 7, vertical: 2.5)`）。
   - **语义色边界记录（shared-file-request）**：Flutter `ptilo_feed_card_metadata.dart:382-383` 的 `R-18` 角标使用 `scheme.errorContainer` / `scheme.onErrorContainer`，但当前 `expressive_theme.tsx` 的 `VenireResolvedColors` 未导出这两个字段（`nsh check --offline` 报错 `TS2339`），已安全回退保留 `colors().error` / `colors().onError`，请 `coordinator` / `expressive` 维护者补齐角色字段后切换。
2. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
   - 浮层底部边距：`bottom: isTight ? 6 : 10` → `bottom: isTight ? 5 : 8`（对齐 Flutter `ptilo_feed_cards.dart:417` `bottom: isTightCard ? 5 : 8`）。
   - 下方信息栏（`classic`/`below`）内边距：`paddingHorizontal: overlayLeft, paddingVertical: isTight ? 5 : 7` → `paddingLeft: 10, paddingRight: 8, paddingTop: 8, paddingBottom: 9`（对齐 Flutter `ptilo_feed_cards.dart:500` `EdgeInsets.fromLTRB(10, 8, 8, 9)`）。
   - 标题→标签行间距：`marginTop: isTight ? 3 : 4` → `marginTop: isTight ? 3 : 5`（对齐 Flutter `ptilo_feed_card_metadata.dart:40` `SizedBox(height: compact ? 3 : 5)`）。
   - 标签/标题→画师身份行间距：`marginTop: isTight ? 2 : 4` → `marginTop: isTight ? 2 : 3`（对齐 Flutter `ptilo_feed_card_metadata.dart:151` `SizedBox(height: compact ? 2 : 3)`）。
   - 同上，屏蔽标签 `errorContainer` / `onErrorContainer` 因 `VenireResolvedColors` 缺失暂保留 `colors().error` / `colors().onError`。

---

## 2. 执行命令、退出码与阻塞说明

| 步骤 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| Zeron MCP 工具调用 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| Paseo 备选检查 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（stderr 阻断） | `Operation not permitted`（沙盒拦截） |
| 统一测试（无网络） | `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx` | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| 统一测试（含回环/headless） | 同上 + `--headless` | `1` | `the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice` |
| R234 目录类型检查 | `.../build/nsh/nsh-latest/bin/nsh check --offline`（在 `r234_hel_nsh38_feed_masonry`） | `1` | **修改的 `PtiloArtworkBadgeRow.tsx` 与 `PtiloOverlayArtworkCard.tsx` 零报错**；剩余报错为 shim 文件（`nsh-m3.shim.tsx`、`FeedCardsMobileParity.tsx` `"orange"` 类型）及零依赖 harness 中未映射 `nsh-m3` 类型声明 |
| 四联图生成（离线 uv+pillow） | `/opt/homebrew/bin/uv run --offline --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` × 3 | `0` | 成功产出桌面卡片、移动推荐页、桌面推荐页 3 张四联图 |

---

## 3. 四联图产物与量化指标（基于现有实图产出，待宿主重采更新）

产物目录：`nsh/migration/screenshots/r234_hel_nsh38_feed_masonry/compare/`

| 对比组 | Flutter 基线 | NSH 原图 | 四联图输出 | `MAE` | `Match(<=12)` |
| --- | --- | --- | --- | ---: | ---: |
| 桌面端单卡暗色（`group_d_cards_real`） | `group_d_cards_real/flutter/real_artwork_card_single.png` | `group_d_cards_real/nsh/ptilo_feed_cards_dark.png` | `compare/r234_nsh38_cards_desktop_dark_4panel.png` | `96.62` | `2.9%` |
| 移动端推荐页暗色（`585×1209`） | `flutter_latest/ptilo/mobile/tab-recommend.png` | `r54_neon_nsh38_parity_pass/raw/recommend_mobile_dark.png` | `compare/r234_nsh38_recommend_mobile_dark_4panel.png` | `82.43` | `19.2%` |
| 桌面端推荐页暗色（`1920×1209`） | `flutter_latest/ptilo/desktop/tab-recommend.png` | `r54_neon_nsh38_parity_pass/raw/recommend_desktop_dark.png` | `compare/r234_nsh38_recommend_desktop_dark_4panel.png` | `82.86` | `15.1%` |

---

## 4. 差异说明与剩余步骤（给调度者 / `coordinator`）

1. **宿主非沙盒重采（最高优）**：请在带 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 或原生 macOS WindowServer 权限的终端执行：
   - `cd nsh/migration/screenshots/r234_hel_nsh38_feed_masonry`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx`
   - 重采后重跑 `compare_parity.py` 覆盖刷新 `compare/` 指标。
2. **`shared-file-request`（`expressive_theme.tsx`）**：请在 `VenireResolvedColors` 中补齐 `errorContainer` 与 `onErrorContainer` 两个只读语义色字段，以便 `PtiloArtworkBadgeRow` 的 `R-18` 角标和 `PtiloOverlayArtworkCard` 的屏蔽标签完全对齐 Flutter。
3. **像素 MAE 主因**：`cards_desktop_dark` 的 `MAE=96.62` 主要源于基线单卡（纯图画幅）与 showcase 420×420 四卡网格布局尺寸/素材不同源；推荐页双端（`MAE=82.43/82.86`）主要源于在线 Pixiv 封面、左侧 `NavigationRail` 壳层与离线占位图差异。
