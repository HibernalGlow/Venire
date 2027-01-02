# [V29-R243A-HEL-VERIFY-NSH38] NSH-38 信息流与瀑布流视觉对照只读静态盘点与可派发修复清单

- **任务标记**: `[V29-R243A-HEL-VERIFY-NSH38]`
- **任务卡**: `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比` (`ordinal: 38000`, `dependencies: []`, `priority: high`)
- **当前状态**: **`PARTIAL`**（只读静态盘点完成；严守证据门槛与磁盘红线，**禁止标为 `VERIFIED`**）
- **盘点时间**: `2027-01-01`（`glow-air`）
- **本轮约束执行确认**:
  - **只读盘点**: 未修改任何业务/UI/测试/配置源码，未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
  - **磁盘红线**: 严禁 Cargo/nsh 构建与截图采样，本轮**未执行**任何 `cargo`/`nsh check`/`nsh test`/`compare_parity.py` 写盘操作。
  - **安全红线**: 未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话、未执行 `git commit`。

---

## 1. 环境实测快照（`glow-air`）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘容量 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/`：`460Gi` 总 / `13Gi` 用 / **`4.9Gi` 可用** (`73%`)；`/System/Volumes/Data`：`460Gi` 总 / `427Gi` 用 / **`4.9Gi` 可用** (`99%`) —— **已低于 5Gi 安全阈值**（较 R241F 的 `12Gi` 明显下降） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（`Mode: synced`, `Edge: https://edge.zeron.sh`） |

---

## 2. 现有 Flutter / NSH 截图与四联图证据全量盘点

### 2.1 Flutter 真实基线与组件级基线

| 基线来源 | 路径 | 关键文件 / 尺寸说明 |
| --- | --- | --- |
| Ptilo 真实应用桌面端基线 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` | 含 `discover-{recommend,following,ranking,latest,edit}.png`、`tab-{recommend,discover,following,library,me}.png` 等（84+ 张，`1920×1209`，历史 handoff 引用） |
| Ptilo 真实应用移动端基线 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/` | 同源移动端真实截图（`585×1209`，历史 handoff 引用） |
| 单卡/排行榜组件级 Flutter 基线 | `nsh/migration/screenshots/group_d_cards_real/flutter/` | `real_artwork_card_single.png` (194 KB)、`real_artwork_card_multipage.png` (134 KB)、`real_ranking_strip_1_3.png` (190 KB) |

### 2.2 现有 NSH 原图与四联图目录清单

| 目录 | 轮次 / 日期 | 原图证据 | 四联图产物 (`compare/`) |
| --- | --- | --- | --- |
| `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/` | R1–R4 (`2026-12-28`) | 仅存 `compare/` | `nsh38_recommend_{desktop,mobile}_4panel.png`、`nsh38_masonry_vs_flutter_{desktop,mobile}_4panel.png`、`nsh38_masonry_realcovers_{desktop,mobile}_r4_4panel.png`（共 6 张） |
| `nsh/migration/screenshots/group_d_cards_real/nsh/` | R1 / 重采 (`2026-12-27`–`12-30`) | `ptilo_feed_cards_{dark,light}.png`、`_2x.png`、动效帧 `motion_t{0,40,80,120,160,200,240}.png` | 见 `r234` 引用 |
| `nsh/migration/screenshots/group_p0_masonry/` | `2026-12-28`–`12-30` | `MasonryHarness.tsx`、`PtiloFeedParityHarness.tsx` + 回归测试 | `compare/` 下 2 项 |
| `nsh/migration/screenshots/r54_neon_nsh38_parity_pass/` | R54 (`2026-12-28`) | `raw/` 共 20 张：`{discover,following,library,me,recommend}_{desktop_{dark,light,energy},mobile_dark}.png` | `compare/` 共 10 张：5 页 × 双端 `*_4panel.png` |
| `nsh/migration/screenshots/group_recommend_shell_real/nsh/` | `2026-12-30` | `recommend_desktop_{dark,light,density_popover}.png`、`recommend_mobile_{dark,light}.png`（共 5 张，最新全壳层推荐页原图） | 供 `r237o` / `r241f` 复用对比 |
| `nsh/migration/screenshots/r234_hel_nsh38_feed_masonry/` | R234 (`2026-12-31`) | `raw/` 为空（XPC/沙盒阻塞未重采） | `r234_nsh38_{cards_desktop_dark,recommend_desktop_dark,recommend_mobile_dark}_4panel.png`（共 3 张） |
| `nsh/migration/screenshots/r237o_hel_nsh38_feed_masonry/` | R237O (`2026-12-31`) | 仅存 `FeedCardsMobileParity.tsx`（修正 `"orange"→"yellow"`） | `r237o_{discover,following,recommend}_{desktop,mobile}_dark_4panel.png`（共 6 张） |
| `nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry/` | R241F (`2027-01-02`) | `raw/` 为空；已补齐 `nsh-m3.shim.tsx` 中 `LoadingIndicator`/`Carousel`/`CarouselItem` 导出 | `r241f_{discover,following,recommend}_{desktop,mobile}_dark_4panel.png`（共 6 张） |

> **关键发现**：`r234`、`r237o`、`r241f` 三轮的 `raw/` 目录均为空，最新四联图复用的是 `2026-12-30`（Recommend 全壳层）与 `2026-12-28`（Following/Discover R54 历史图），**R234 已落盘的卡片间距修复至今尚未经过真实 `nsh-macos-host` 重采验证**。

---

## 3. 历史 `MAE` / `Match(<=12)` 实测记录汇总

以下指标均直接摘自对应轮次已落盘 handoff / `nsh-38` 任务卡（目标门槛：`Match(<=12) >= 95%`）：

| 轮次 | 对比组 | 四联图文件名 | `MAE` | `Match(<=12)` | NSH 原图来源 |
| --- | --- | --- | ---: | ---: | --- |
| R1 (`12-28`) | Recommend 桌面 | `nsh38_recommend_desktop_4panel.png` | `65.99` | `17.1%` | 旧占位图 |
| R1 (`12-28`) | Recommend 移动 | `nsh38_recommend_mobile_4panel.png` | `56.84` | `24.8%` | 旧占位图 |
| R4 (`12-28`) | Masonry 桌面 | `nsh38_masonry_realcovers_desktop_r4_4panel.png` | `85.73` | `10.9%` | 离线缩略图 |
| R4 (`12-28`) | Masonry 移动 | `nsh38_masonry_realcovers_mobile_r4_4panel.png` | `80.06` | `14.0%` | 离线缩略图 |
| R54 (`12-28`) | Recommend 桌面暗色 | `recommend_desktop_4panel.png` | `82.82` | `15.1%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Recommend 移动暗色 | `recommend_mobile_4panel.png` | `82.28` | `19.2%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Discover 桌面暗色 | `discover_desktop_4panel.png` | `81.00` | `11.8%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Discover 移动暗色 | `discover_mobile_4panel.png` | `87.13` | `14.1%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Following 桌面暗色 | `following_desktop_4panel.png` | `72.12` | `16.9%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Following 移动暗色 | `following_mobile_4panel.png` | `81.65` | `16.9%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Library 桌面/移动暗色 | `library_{desktop,mobile}_4panel.png` | `79.39` / `76.24` | `20.2%` / `21.9%` | `r54/raw` 离线 6 图 |
| R54 (`12-28`) | Me 桌面/移动暗色 | `me_{desktop,mobile}_4panel.png` | `33.94` / `43.98` | `46.1%` / `37.1%` | `r54/raw` 离线 6 图 |
| R234 (`12-31`) | 单卡桌面暗色 | `r234_nsh38_cards_desktop_dark_4panel.png` | `96.62` | `2.9%` | `group_d_cards_real/nsh` |
| R234 (`12-31`) | Recommend 桌面/移动暗色 | `r234_nsh38_recommend_{desktop,mobile}_dark_4panel.png` | `82.86` / `82.43` | `15.1%` / `19.2%` | `r54/raw` |
| **R237O/R241F** (`12-31`–`01-02`) | **Recommend 桌面暗色** | `r241f_recommend_desktop_dark_4panel.png` | **`62.59`** | **`22.7%`** | `group_recommend_shell_real/nsh` (`12-30`) |
| **R237O/R241F** (`12-31`–`01-02`) | **Recommend 移动暗色** | `r241f_recommend_mobile_dark_4panel.png` | **`68.39`** | **`25.4%`** | `group_recommend_shell_real/nsh` (`12-30`) |
| R237O/R241F | Following 桌面/移动暗色 | `r241f_following_{desktop,mobile}_dark_4panel.png` | `72.12` / `81.65` | `16.9%` / `16.9%` | `r54/raw` (`12-28`) |
| R237O/R241F | Discover 桌面/移动暗色 | `r241f_discover_{desktop,mobile}_dark_4panel.png` | `81.00` / `87.13` | `11.8%` / `14.1%` | `r54/raw` (`12-28`) |

---

## 4. 核心代码行数与语义色静态审计

| 文件 | 实测行数 (`wc -l`) | 规范检查 |
| --- | ---: | --- |
| `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx` | `435` | `<=1000` 行 ✅ |
| `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` | `755` | `<=1000` 行 ✅；**L322 使用 `hexWithAlpha(colors().error, 0.85)` 临时近似 `errorContainer`**（grep 确认） |
| `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx` | `227` | `<=1000` 行 ✅；R234 遗留 `R-18` `errorContainer`/`onErrorContainer` 回退 |
| `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx` | `249` | `<=1000` 行 ✅ |
| `nsh/workbench/App.tsx` | **`711`** | **超出 `AGENTS.md` `<=600` 行限制 ⚠️**（共享热点，本轮未改动，仅记录告警） |

`grep` 核实：`nsh/packages/venire-ui/src/components/expressive/` 中仅 `VenireShapedWidgets.tsx:72` 出现 `case "errorContainer":`，**`expressive_theme.tsx` 的 `VenireResolvedColors` 仍未导出 `errorContainer` / `onErrorContainer`**（R234/R237O/R241F 三轮连续挂起的 `shared-file-request` 尚未关闭）。

---

## 5. 未还原细节与逐项修复清单

| 优先级 | 编号 | 未还原细节 / 残余差异 | 影响范围 | 修复口径 |
| --- | --- | --- | --- | --- |
| **P0** | F1 | **磁盘与运行环境阻塞（未重采）** | 全局 | 先清理磁盘至 `>=10Gi`（当前仅 `4.9Gi`），再于具备 WindowServer / 匹配 Zeron 会话（`IPC: listening`）或 Paseo 终端的环境重采 `r241f_hel_nsh38_feed_masonry` |
| **P0** | F2 | **素材不同源导致 `MAE 62.59–96.62` 主导误差** | Recommend / Following / Discover / 单卡 | 离线缩略图（`2.1–3.0 KB`）与在线 Pixiv 封面不同源；需在隔离 harness 接入与 Flutter 基线同源的高分辨率缩略图（或同步重采同素材 Flutter+NSH 双端） |
| **P0** | F3 | **Recommend 移动端顶栏垂直对齐与图标色偏差** | `r241f_recommend_mobile_dark_4panel.png` | NSH 顶部 `Pixiv` 标识、筛选胶囊与右侧操作图标较 Flutter 略偏上约半行高度，4× diff 顶部整条高亮 |
| **P0** | F4 | **Recommend 移动端底部悬浮导航栏缺失** | `group_recommend_shell_real/nsh/recommend_mobile_dark.png` | 历史全壳原图缺少 Flutter 底部的悬浮药丸导航栏（`推荐` / `发现` / `动态` / `我的`） |
| **P1** | F5 | **瀑布流卡片垂直基线 `4–12px` 偏移** | Recommend 移动 2 列 / `group_d_cards_real` | 标题/标签/画师行 `lineHeight` / `paddingVertical` 与 Flutter 存在残余偏移，需在 R234 间距校准重采后复测 |
| **P1** | F6 | **`VenireResolvedColors` 缺失 `errorContainer` / `onErrorContainer`** | `expressive_theme.tsx` / `PtiloArtworkBadgeRow` / `PtiloOverlayArtworkCard` | 协调者补齐字段后，移除 `PtiloOverlayArtworkCard.tsx:322` 的 `hexWithAlpha(colors().error, 0.85)` 近似回退与 `PtiloArtworkBadgeRow` `R-18` 回退 |
| **P1** | F7 | **Energy 模式下 `deriveCoverTintedSurface` 蓝色残留** | `PtiloDiscoverPage`（`#1/#2/#3`、`Pixivision`、`Shaft`） | R54 遗留：在 `deriveCoverTintedSurface` 中检测 `isEnergy` 时强制跳过色相混合，返回中性灰表面色 |
| **P1** | F8 | **Following 桌面端缺失右侧详情分栏 & Discover 仅存 R54 历史图** | Following / Discover | 使用最新全壳层重新采集双端 Dark/Light/Energy 原图，替换 `2026-12-28` R54 历史图 |
| **P2** | F9 | **桌面端 `PtiloMePage` 内容区宽度占比 & `App.tsx` 711 行超限** | `PtiloMePage` / `nsh/workbench/App.tsx` | 协调者统一桌面全宽容器约束，并安排 `App.tsx` 瘦身至 `<=600` 行 |

---

## 6. 可直接派发的独立任务清单（零文件冲突）

1. **`[DISPATCH-A · 环境与磁盘先行]`**：释放 macOS 磁盘空间至 `>=10Gi`，确认 Zeron IPC 监听正常（当前 `not listening on 127.0.0.1:27654`），然后直接运行已修好 shim 的 `r241f_hel_nsh38_feed_masonry` 双端测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx
   ```
2. **`[DISPATCH-B · coordinator 共享文件]`**：在 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` 的 `VenireResolvedColors` 补齐 `errorContainer` / `onErrorContainer`；同时在 `deriveCoverTintedSurface` 修复 `isEnergy` 下蓝色残留（F6、F7）。
3. **`[DISPATCH-C · cards 语义色收口]`**（依赖 B）：将 `PtiloArtworkBadgeRow.tsx`（`R-18`）与 `PtiloOverlayArtworkCard.tsx:322`（屏蔽标签）切换到 `colors().errorContainer` / `colors().onErrorContainer`，消除临时 `hexWithAlpha` 近似。
4. **`[DISPATCH-D · Recommend 移动壳层对齐]`**：排查并修复 `group_recommend_shell_real` / `PtiloRecommendPage` 移动端顶栏半行垂直偏移与底部悬浮导航栏缺失（F3、F4），重采后刷新四联图。
5. **`[DISPATCH-E · Following/Discover 全壳层重采]`**：在同素材高分辨率缩略图接入后，重采 Following（含右侧详情分栏）与 Discover 双端原图，替换 `r54` 历史占位图并刷新四联图（F2、F8）。
6. **`[DISPATCH-F · 热点治理]`**（coordinator）：安排 `nsh/workbench/App.tsx`（当前 `711` 行）拆分瘦身至 `<=600` 行（F9）。

---

## 7. 交接声明

- 本轮仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1825_hel-verify-nsh38-to-coordinator_v29-r243a-readonly-inventory.md`。
- 本轮未修改任何源码/任务卡/台账，未运行任何 Cargo/nsh 构建或截图采样，因磁盘仅 `4.9Gi` 且缺失修改后实机 `nsh-macos-host` 重采证据，`NSH-38` 严格保持 **`PARTIAL`**。
