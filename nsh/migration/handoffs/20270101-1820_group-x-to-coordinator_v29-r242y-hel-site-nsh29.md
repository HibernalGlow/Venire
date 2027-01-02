---
id: 20270101-1820_group-x-to-coordinator_v29-r242y-hel-site-nsh29
from: group-x
to: coordinator
task: NSH-29
tag: V29-R242Y-HEL-SITE-NSH29
type: handoff
status: open
created: 2027-01-01 18:20
---

# V29-R242Y-HEL-SITE-NSH29 — X/Twitter 站点 UI 静态盘点交接

- **Task Card**: `NSH-29`（`[多站点适配] X UI 适配与 Flutter 基准截图验收`，`ordinal: 29000`，`milestone: m-1`，`status: In Progress`，`dependencies: NSH-13, NSH-14`）
- **Mode**: **严格只读盘点**（零代码修改、零共享热点改动、零 Cargo/nsh 构建与截图采样）
- **Parity Status**: `BLOCKED` / `PARTIAL`（**缺真实 Flutter 基线与 NSH 宿主实拍截图，无 MAE/Match(<=12) 实测值，不得标为 `VERIFIED`**）

## 1. 环境检查与禁跑原因（磁盘 < 5Gi）

| 检查项 | 命令 / 路径 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 磁盘可用空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` `460Gi` 已用 `427Gi`，**可用 `4.9Gi`（Capacity `99%`）** |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| 原版 Flutter 基线目录 | `nsh/migration/screenshots/flutter_latest/x/` | — | **不存在**（`NO_X_BASELINES`；当前 `flutter_latest/` 仅含 `anime_pictures`、`ptilo`、`realbooru`、`rossi`、`rule34`、`safebooru`、`wallhaven`） |
| 既有独立 Harness | `nsh/migration/screenshots/group_x_r237x/` | — | 已存在 `XM3SiteHome.tsx`、`XM3Parity.test.tsx` 及本地 shim，但尚无已落盘截图产出 |
| 本轮构建/测试/采样 | `CARGO_TARGET_DIR=.../nsh/workbench/target` / `nsh test` / `compare_parity.py` | **未执行** | 按任务约束因磁盘 `4.9Gi < 5Gi` 严禁 Cargo/nsh 构建与截图采样 |

## 2. 原版 Flutter 源码与基线核对

- `vendor/ptilo` HEAD：`ac43ba8b3`（`2027-01-01 21:18:12 +0800`, `venire`, `feat(ptilo-engine): add cooperative download control and path service`）
- `vendor/ptilo/flutter/lib/features/x/` 最新提交：`27ea6aaae`（`2026-12-18 15:59:34 +0800`, `fix(navigation): 搜索气泡与 X 时间线保活并保留返回现场`）
- 站点图标真源：`vendor/ptilo/flutter/lib/site_icons/x.svg`（`379` bytes）及 `ptilo_site_glyphs.dart` 中 `_gSiteX`
- 关联盘点前序交接：
  - `20261228-0005_group-x-to-coordinator_nsh29-ui-diff-inventory.md`（AC #2 七维度差异真源）
  - `20261228-2358_group-x-to-coordinator_v28-big-nsh29-twitter-r28.md`（R28 `X_SITE_PRESET` / `XPostCard` / `XSiteShowcase`）
  - `20261230-r212e_hel-x-quickreview.md`（禁用 API 清零）
  - `20261231-0938_group-x-to-coordinator_v29-r237x-hel-nsh29.md`（`group_x_r237x` 独立 harness）
  - `20270101-0630_gemini-to-coordinator_x-backend-wiring.md`（`xClient.ts` + `XWorkspaceHost.tsx` 接线）

## 3. 时间线 / 详情 / 交互与视觉差异汇总（X vs Pixiv / Telegram）

| 维度 | 原版 Flutter 真源 (`vendor/ptilo/flutter/lib/`) | 核心差异（相对 Pixiv / Telegram） |
| --- | --- | --- |
| **顶栏 & 主页子标签** | `features/x/ptilo_x_flare_home.dart`、`presenter/x_home_timeline_tabs_presenter.dart`、`shell/ptilo_top_bar_config.dart` | 独立 `topBarPageId: "x"`；主页带 **6 项默认时间线子标签**（`forYou`/`following`/`popular`/`bookmarks`/`likes`/`deviceFollow`）+ `x.home.pinnedTabs.v1` 动态固定；动作组含 `layout`/`history`/`discover`/`compose`/`manageTabs`/`density`/`refresh` |
| **导航壳 & Dock** | `shell/ptilo_site_archetype.dart`、`shell/ptilo_standalone_site_shell.dart`、`features/dialogs/ptilo_dock_customization_dialog.dart` | 走独立外壳 `PtiloStandaloneSiteShell`（不进图库 `PtiloNavigationShell`）；桌面端 **8 项**（`home/following/search/notifications/lists/dm/overview/settings` + 隐藏 `browser`），移动端 **5 项**（`home/following/search/notifications/overview`），对比 Telegram 4 项 |
| **时间线 / 卡片形态** | `features/x/ptilo_x_feed.dart`、`features/x/ui/x_post_card.dart` | 双模式切换：`stream`（消费 `cards.socialPostColumnMode = "DOUBLE"`，含长文胶囊、嵌套引用、社区注释）与 `masonry`（首图/视频时长/GIF/`NP` 角标、2~6 行正文、操作轮盘）；独立 `XPostCard` 额外含转推头、认证标、内联投票、语音空间 Chip 与 5 项底栏 |
| **详情页双路径** | `features/x/ptilo_x_work.dart`、`features/x/ui/x_post_detail_view.dart` | 路径 A：多标签媒体详情宿主（`PtiloLiveDetailHost` + `VideoPageSurface` + `_handoffXWorkToRossi`）；路径 B：推文会话详情 `XPostDetailView`（`ancestors` 链路、焦点推文 `viewCount`、长文 `bodyMarkdown`、语音空间卡、回复排序 `Relevance/Recency/Likes` 及 回复/引用/转发者 3 栏 `SegmentedButton`） |
| **搜索与交互** | `features/x/ptilo_x_sections.dart` | 3 模式 `SegmentedButton`（`posts`/`users`/`timeline`）+ `posts` 下 `Top/Latest/Media` `ChoiceChip` + 历史 `InputChip` + `XDiscoverPanel`；按 `capabilities()` 门控按钮 |
| **视觉与主题** | `features/x/ui/`、`site_icons/x.svg` | 仅复用 Dark / Light / Energy 三套语义 token，禁止硬编码 hex、内联 `<svg>` 与 `numberOfLines`；遵循 `nsh-m3@0.3.3` |

## 4. Rust Core 站点配置切片归属（`core/venire_state_core`）

| 模块 / 路径 | 现状 | 归属与判断 |
| --- | --- | --- |
| `core/venire_state_core/src/domain/site_switch.rs` | 已覆盖（lines `121, 132, 475, 546`） | `"twitter"` → `"x"` 规范化映射为 `SiteArchetype::Social` |
| `core/venire_state_core/src/domain/top_bar_config.rs` | 已覆盖（line `40`） | 已注册 `"x"` 顶栏上下文 ID |
| `core/venire_state_core/src/domain/x_site.rs` | **缺失** | 对比已落地的 `anime_pictures_site.rs`、`booruflow_site.rs`、`pawchive_site.rs`，**X 尚无独立 Crux 领域切片**（时间线标签切换、固定标签、搜索模式/筛选、会话门控、乐观点赞/撤销、通知/私信未读状态等尚未下沉 `core/venire_state_core`） |
| `vendor/ptilo/rust/crates/ptilo-engine/src/x_rpc.rs` | 部分就绪 | 据 `20270101-0630` 交接记录，`x.searchUsers`、`x.notifications`、`x.lists`、`x.dmRooms` 尚未暴露 RPC |

## 5. NSH 现状盘点与缺口

- **代码规模与现状**（较 `R28` 已大幅演进）：
  - `nsh/packages/venire-ui/src/components/x/`：共 **26 个文件 / 7,989 行**（含 `ptilo_x_flare_home.tsx` `854` 行、`ptilo_x_feed.tsx` `772` 行、`ptilo_x_sections.tsx` `701` 行、`ptilo_x_page.tsx` `619` 行、`ui/x_user_profile_view.tsx` `544` 行、`ptilo_x_work.tsx` `402` 行、`presenter/x_recommend_history_store.tsx` `391` 行等；均 `<= 1,000` 行）。
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：已落地 `X_SITE_PRESET`、`X_DEFAULT_HOME_TIMELINE_TABS`（6 项）及 `resolveSiteDockLayout("x", "social")`（桌面 8 / 移动 5 独立回退）。
  - `nsh/workbench/`：已存在 `XSiteShowcase.tsx`（`19,371` B）、`XSiteShowcase.test.tsx`（`7,205` B）、`XPageDataWireHarness.tsx`（`5,185` B）、`src/xClient.ts`（`17,731` B）、`src/XWorkspaceHost.tsx`（`18,747` B）。
- **静态卫生扫描**：
  - `grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg|useState\(|localStorage" nsh/packages/venire-ui/src/components/x/` → **0 命中**。
  - **遗留 `errorContainer` / `onErrorContainer`（共 10 行命中，较 `R237X` 的 16 行已减少 6 行）**：
    - `nsh/packages/venire-ui/src/components/x/ui/x_article_sheet.tsx:118`
    - `nsh/packages/venire-ui/src/components/x/ui/x_compose_sheet.tsx:151,152,288`
    - `nsh/packages/venire-ui/src/components/x/ptilo_x_video.tsx:56,57`
    - `nsh/packages/venire-ui/src/components/x/ptilo_x_sections.tsx:102,160`
    - `nsh/packages/venire-ui/src/components/x/ptilo_x_optimistic_like.tsx:37`
    - `nsh/workbench/XSiteShowcase.tsx:376`
- **关键缺口**：
  1. **真实 Flutter 基线缺失**：`nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 为空，无法进行 4-Panel 对照与 `Match(<=12px) >= 95%` 验收。
  2. **Rust Core 切片缺失**：`core/venire_state_core/src/domain/x_site.rs` 尚未建立；当前部分过滤/筛选/视图模式状态仍停留在 TSX 层。
  3. **后端 RPC 缺口**：`x.searchUsers`、`x.notifications`、`x.lists`、`x.dmRooms` 待 `ptilo-engine/src/x_rpc.rs` 暴露。
  4. **组件层双份卡片并存**：`XPostCard.tsx`（`371` 行）与 `ui/x_post_card.tsx`（`244` 行）并存，需收敛单一实现避免维护分叉。
  5. **遗留错误容器色令牌**：上述 10 行 `errorContainer` / `onErrorContainer` 待收敛为 `surfaceContainerHigh` + `error` 描边/文字色（对齐 `r201` 规范）。
  6. **无头测试与宿主截图未完成**：`XSiteShowcase.test.tsx` 与 `group_x_r237x/XM3Parity.test.tsx` 在磁盘腾挪至 `>5Gi` 且具备非沙箱宿主终端后补跑。

## 6. 可派发任务清单（并行安全拆分）

1. **`NSH-29-A`（Rust Core 切片）**：新增 `core/venire_state_core/src/domain/x_site.rs`（Event→Model→Effect→ViewModel），承载主页 6 标签/固定标签、搜索 3 模式与 `Top/Latest/Media` 筛选、乐观点赞状态机与通知/私信未读计数；需在磁盘释放后单跑 `cargo test`。
2. **`NSH-29-B`（RPC 补齐，归属 `vendor/ptilo`）**：在 `ptilo-engine/src/x_rpc.rs` 补齐或确认 `x.searchUsers`、`x.notifications`、`x.lists`、`x.dmRooms` 接口契约，供 `nsh/workbench/src/xClient.ts` 对接。
3. **`NSH-29-C`（UI 令牌与卡片收敛）**：清理 10 行遗留 `errorContainer`/`onErrorContainer`，评估并合并 `XPostCard.tsx` 与 `ui/x_post_card.tsx`，对齐 `ptilo_x_feed.tsx` 与 `x_post_detail_view.tsx` 视觉细节（不动共享热点）。
4. **`NSH-29-D`（Flutter 基线采集，阻塞 AC #1）**：在有足够磁盘空间且获准的桌面环境采集真实 Flutter App `x` 站点桌面端（`1920×1209`）与移动端（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/`。
5. **`NSH-29-E`（NSH 宿主截图与四联图验收，阻塞 AC #4）**：磁盘释放至安全水位（建议 `>10Gi`）后，在非沙箱终端或 Zeron/Paseo 终端跑 `XSiteShowcase.test.tsx` 与 `group_x_r237x/XM3Parity.test.tsx`，再用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并回填实测 `MAE` / `Match(<=12)`。
6. **`NSH-29-F`（共享导出收口，由 `coordinator` 独占）**：如需从 `nsh/packages/venire-ui/src/index.ts` re-export `X_SITE_PRESET` / `X_DEFAULT_HOME_TIMELINE_TABS` / `XPostCard`，由 `coordinator` 统一合入。

## 7. 未修改项确认

- 未修改任何源码、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`；未触碰 Telegram 原生对话及远程浏览器/Quill 会话。
- 仅新增本交接文件：`nsh/migration/handoffs/20270101-1820_group-x-to-coordinator_v29-r242y-hel-site-nsh29.md`。
