# [V29-R241I-HEL-FEAT-NSH3] NSH-3 PtiloFeedCards 真实基线重采、暗色角标对比度修复与 4-Panel 对比报告

- **任务卡**: `NSH-3` — `[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比` (`ordinal: 3000`, `dependencies: []`)
- **状态**: `PARTIAL`（本轮通过专属 Paseo 终端 `V29-R241I NSH-3 PtiloFeedCards` 成功执行真实 `nsh test --target macos --offline` 全套桌面/移动端/动效关键帧采样，发现并修复 1 处真实生产组件对比度 bug 与 2 处 harness 缺陷，产出两轮四联对比图与 `t0..t240ms` 动效关键帧胶片；因历史 `flutter_latest/ptilo_feed_cards_*.png` 仍使用旧版 Google Blue 配色且 `nsh/workbench` 要求 `nsh 0.12.0` 与当前 `nsh 0.11.1` 不一致，保持 `In Progress` / `PARTIAL`，严守证据门槛不虚标 `VERIFIED`）
- **独立产物目录**: `nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/`（未覆盖 `group_d_cards_real/`、`r241f_hel_nsh38_feed_masonry/` 或任何并行组目录）
- **认领边界确认**: 仅修改 `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`（3 处暗色 scrim 角标前景对比度修复）与独立目录 `nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/`；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 1. 环境检查与执行通道

| 检查项 | 命令 / 方式 | 结果 |
| --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow` | `/dev/disk3s5` 可用 **`9.0Gi`**（使用率 `98%`，无 `no space left on device`） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| Zeron 执行 | `zeron tool call run_command --stdin` | `Error: HTTP 403: bearer token belongs to a different agent process` |
| Paseo 兜底通道 | `workspace create` + `terminal create` (`V29-R241I NSH-3 PtiloFeedCards` / `nsh3-parity`) | **成功**，在无沙盒 macOS 终端实测执行全部 `nsh test` 与截图采样 |
| `nsh check`（主工作区） | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh check --offline` | `CHECK_RC=1`：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |

---

## 2. 本轮发现并修复的真实缺陷

### 2.1 生产组件 Bug：`PtiloArtworkBadgeRow.tsx` 暗色角标前景不可读
- **现象（首轮实图核验发现）**：`ptilo_feed_cards_dark.png` 与 `ptilo_feed_cards_mobile_dark.png` 中，`▶ GIF`、`4P`、`7P`、`8P`、`#4+` 角标几乎不可读（深灰字压黑底）。
- **根因**：`expressive_theme.tsx:460,509` 在暗色模式下 `inverseOnSurface` 为深色 **`#2E312A`**，而角标背景固定使用 `rgba(scrim, 0.62~0.72)`（黑底）。对比 Flutter 原版 `ptilo_feed_card_metadata.dart`，上述角标固定使用 `Colors.white` 前景。
- **修复**：`nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx` 将 3 处暗色 scrim 角标（`rankBadge > 3`、`GIF`、`pageCount`）的 `foreground={() => colors().inverseOnSurface}` 修复为 `foreground={() => "#FFFFFF"}`。
- **保留新增功能**：保留 `TopRankCookieBadge`（排名 1..3 的 M3E Expressive 星形徽章），不删减 NSH 已有增强。

### 2.2 隔离 Harness 修复（`r241i_hel_nsh3_feed_cards/`）
1. `nsh-m3.shim.tsx`：复用 `r241f_hel_nsh38_feed_masonry/nsh-m3.shim.tsx`（含 `LoadingIndicator` / `Carousel` / `CarouselItem` 导出补齐）。
2. `FeedCardsRealParity.tsx`：外层补齐 `<VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride={isDark() ? "dark" : "light"}>` 并传入 `tagDisplayMode="ALL"`，修复亮色模式下 `PtiloTrendingTagCard` 标题浅字压白底不可见问题。
3. `FeedCardsMobileParity.tsx`：macOS 窗口实际高度被限制在 `1170×1952`（`585×976@2x`），原卡片高度 `390` 导致第二行 `雪国列车` / `午后茶会` 被裁切；调整为 `330` 后 4 张作品卡与 3 张热度标签卡全部完整可见。
4. `FeedCardsRealParity.test.tsx`：将排名徽章断言由 `"#1"` 更新为 `"1"`（对齐现有 `TopRankCookieBadge` 渲染行为）。

---

## 3. 测试执行结果（Paseo 实测）

| 测试用例 | 轮次 | 结果 | 关键断言输出 |
| --- | --- | --- | --- |
| `FeedCardsRealParity.test.tsx` | 首轮 | `0 passed, 1 failed (1.5s)` | 断言 `"#1"` 失败，实际渲染 `"1"`（`TopRankCookieBadge`） |
| `FeedCardsMobileParity.test.tsx` | 首轮 | `0 passed, 1 failed (779ms)` | 断言 `"雪国列车"` 失败，macOS 窗口高度截断至 `1952px` |
| `FeedCardsRealParity.test.tsx` | **v2 修复后** | **`1 passed, 0 failed (6.4s)`** | 完整产出 Dark、Light 及 `t0..t240ms` 共 9 张 `840×840` 截图 |
| `FeedCardsMobileParity.test.tsx` | **v2 修复后** | **`1 passed, 0 failed (668ms)`** | 全部 4 张卡片（`暮色海平线`/`晨曦云海`/`雪国列车`/`午后茶会`）断言通过 |

---

## 4. 四联图产物与实测 MAE / Match(<=12)

脚本：`python3 nsh/migration/tools/compare_parity.py`（退出码 `0`）

| 对比组 | 轮次 | 四联图路径（`r241i_hel_nsh3_feed_cards/compare/`） | `MAE` | `Match(<=12)` |
| --- | --- | --- | ---: | ---: |
| Dark (`840×840`) vs `flutter_latest/ptilo_feed_cards_dark.png` | 首轮 | `r241i_feed_cards_dark_4panel.png` | `7.85` | `91.2%` |
| Light (`840×840`) vs `flutter_latest/ptilo_feed_cards_light.png` | 首轮 | `r241i_feed_cards_light_4panel.png` | `11.64` | `91.9%` |
| Mobile Dark vs `flutter_latest/ptilo/mobile/tab-recommend.png` | 首轮 | `r241i_feed_cards_mobile_dark_4panel.png` | `76.11` | `20.3%` |
| **Dark (`840×840`)** vs `flutter_latest/ptilo_feed_cards_dark.png` | **v2** | **`r241i_v2_feed_cards_dark_4panel.png`** | **`8.77`** | **`91.1%`** |
| **Light (`840×840`)** vs `flutter_latest/ptilo_feed_cards_light.png` | **v2** | **`r241i_v2_feed_cards_light_4panel.png`** | **`11.89`** | **`64.2%`** |
| **Mobile Dark** vs `flutter_latest/ptilo/mobile/tab-recommend.png` | **v2** | **`r241i_v2_feed_cards_mobile_dark_4panel.png`** | **`82.47`** | **`19.7%`** |

- **动效关键帧胶片**: `nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_motion_filmstrip.png`（`1680×240`，覆盖 `t = 0, 40, 80, 120, 160, 200, 240ms`）
- **原图目录**: `nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/nsh/`（共 10 张 PNG：`ptilo_feed_cards_dark.png`、`ptilo_feed_cards_light.png`、`ptilo_feed_cards_mobile_dark.png`、`ptilo_feed_cards_motion_t0..t240.png`）

---

## 5. 逐项视觉审阅差异结论

1. **Dark (`840×840`, `MAE=8.77, Match=91.1%`)**：
   - 修复后 `▶ GIF` / `4P` / `8P` 角标对比度与 Flutter 原版一致，清晰可读。
   - 主要 diff 热区仅来自 3 项有意保留的 NSH 演进：`ptiloSage` 鼠尾草绿配色（替代历史基线 Google Blue）、排名 `1` 的 M3E Cookie 徽章（替代 `#1` 矩形胶囊），以及 `#风景 #插画 +1` 芯片内边距与字体微差。
2. **Light (`840×840`, `MAE=11.89, Match=64.2%`)**：
   - 补齐 `VenireExpressiveThemeProvider(preset="ptiloSage")` 后，热度标签标题恢复深色清晰可读，卡片几何、徽章与文本完全对齐。
   - `Match(<=12)` 下降源于 `ptiloSage` 亮色画布底色为暖米绿 `#F8FAF0`（与旧基线纯白 `#FFFFFF` 在全图背景区产生固定色差），而非布局错位。
3. **Mobile Dark (`1170×1952`)**：
   - 3 张热度标签卡与全部 4 张作品卡均已完整渲染、零裁切、角标清晰。与 `flutter_latest/ptilo/mobile/tab-recommend.png` 的高 MAE 仅因前者为孤立卡片 harness、后者为含顶栏/排行榜/底栏的真实推荐页整屏。

---

## 6. 剩余阻塞与后续步骤

1. **主工作区工具链版本漂移**：`nsh/workbench` 运行 `nsh check --offline` 报 `nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`，需协调者统一升级 `build/nsh/nsh-latest` 或对齐 lockfile。
2. **隔离 Flutter `ptilo_feed_cards.dart` 基线重采**：仍受既有 `zephyr` Rust build hook 阻塞，且历史 `flutter_latest/ptilo_feed_cards_*.png` 为旧 Google Blue 配色。
3. **建议**：将 `PtiloArtworkBadgeRow.tsx` 的白色 scrim 角标修复纳入下一轮 `group-d` 合并；待 `flutter_latest` 补齐 `ptiloSage` 同配色隔离卡片基线后复测达 `>=95%` 再将 `NSH-3` 标为 `VERIFIED`。
