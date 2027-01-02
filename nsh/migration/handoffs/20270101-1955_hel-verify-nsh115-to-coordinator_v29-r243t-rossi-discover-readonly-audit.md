---
id: 20270101-1955_hel-verify-nsh115-to-coordinator_v29-r243t-rossi-discover-readonly-audit
from: hel-verify-nsh115
to: coordinator
task: NSH-115
type: readonly-static-audit
status: open
created: 2027-01-01 19:55
---

## 摘要

完成 `NSH-115`（`[V29-R243T-HEL-VERIFY-NSH115]`，Rossi 发现页封面工作区与气泡切换）**只读静态盘点**。全程未修改任何业务源码、任务卡或共享热点文件，也未执行任何 Cargo / nsh 构建或截图采样（实测 `/System/Volumes/Data` 仅剩 **`5.8Gi` / `99%`**）。

盘点结论：**NSH 发现页工作区与气泡切换为真实 Crux 驱动实现（非占位）**，但与 Flutter 原版源码对照仍存在**4 类明确视觉/功能差异**、**3 处可下沉 Rust Core/nshm 的边界**、**1 处已知横向选中卡片宽度压缩隐患**与**4 项验证/工程阻塞**。因此任务卡 **AC #3 仍未闭环，不得标为 `VERIFIED`**。

## 任务卡与环境基线核查

- **任务卡**：`backlog/tasks/nsh-115 - Rossi-发现页封面工作区与气泡切换.md`
  - `ordinal`: `115000`，`status`: `In Progress`，`dependencies`: `[]`
  - AC #1 / #2 / #4 / #5 / #6：`[x]`；AC #3：`[ ]`（隔离环境验证桌面和触屏拖动、收放、导航及截图）
- **磁盘实测**：`df -h / /Users/glow/Base/Code/Freya/Venire` → exit `0`
  - `/dev/disk3s5`: `Size 460Gi | Used 427Gi | Avail 5.8Gi | Capacity 99%`
  - 严守禁令：**本轮未运行 Cargo、nsh test、compare_parity.py 或截图采样**。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`
  - `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`
- **工作区 Git 状态**：`git status --short nsh/workbench/pages/rossi/ nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/bubbles/ core/venire_state_core/ nsh/workbench/ext/venire-state-nshm/` → 干净（exit `0`）
- **文件行数实测（`wc -l`）**：
  - `nsh/workbench/App.tsx`：**`711` 行**（超出 `<= 600` 目标线，未超 `<= 1000` 硬上限）
  - `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx`：`217` 行
  - `nsh/workbench/pages/rossi/RossiPageRail.tsx`：`315` 行
  - `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx`：`672` 行
  - `nsh/workbench/pages/rossi/RossiPluginHome.tsx`：`121` 行
  - `nsh/workbench/pages/rossi/rossiPages.ts`：`404` 行
- **依赖锁漂移**：`nsh/workbench/nsh.lock` 第 5–9 行锁定 `nsh-m3` **`0.4.3`**（`git+https://github.com/H2Sxxa/nsh-m3?rev=main`，commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`），与 `AGENTS.md` 基线 `0.3.3` 不一致。

## 现有截图与最新 OpenSpec 核查

- **基准截图目录**：
  - `nsh/migration/screenshots/flutter_latest/rossi/`：**空**
  - `nsh/migration/screenshots/rossi_latest/macos/`：**空**
  - `nsh/migration/screenshots/r240v_hel_nsh115/nsh/`：留存 R240V 的 **7 张** NSH-115 实拍截图（桌面 `1280×800` ×4、移动 `390×844` ×3）
  - `nsh/migration/screenshots/r240v_hel_nsh115/compare/bubble_rail_reference_4panel.png`：仅为共享气泡轨参考图（R240V 记录 `MAE=7.38`、`Match(<=12)=84.2%`），**不构成 Rossi 发现页专属四联图**。
- **最新 OpenSpec**：旧 `openspec/` 已迁移至 `backlog/docs/specs/`（13 份）。与 NSH-115 直接相关的是 `doc-7`（`backlog/docs/specs/navigation.md`）：
  1. 顶层工作区保活切换（`IndexedStack` 式，切走不销毁/不重载）。
  2. 紧凑布局随列表滚动收起导航：读取 `navigation.topBarHideOnScroll` 与 `navigation.bottomBarHideOnScroll`（默认开启，逻辑像素偏移增量 `> 10` 触发收起/恢复）。
  3. Rossi 普通漫画详情「当前页全屏」：整站共用并支持按来源单独覆盖，不改写悬浮台窗口偏好。

## Flutter 原版 vs NSH 现状逐项对照

| 维度 | Flutter 原版源码依据 | NSH 现状源码依据 | 差异 / 缺口 |
| :--- | :--- | :--- | :--- |
| **竖向封面标签卡形态** | `vendor/rossi/lib/page/discover/widgets/discover_cover_tab_chip.dart`：书本比例 `1:1.35`（`clamp(84, 240)`）、封面 `BoxFit.cover`、左侧 `10px` 书脊渐变光影、特殊页面中央 `44×44` 圆形徽章 + 专属渐变底板（`ranking`/`latest`/`search`/`popular`/`recommend`）、底部叠层暗渐变（`0 → 0.65 → 0.92`）+ 插件简称胶囊 + 2 行白字标题、右上角 `22×22` 圆形关闭按钮、悬停 `scale 1.02` / 按压 `0.96` | `nsh/workbench/pages/rossi/RossiPageRail.tsx`：`coverHeight = min(224, width * 1.1)`、上下分段卡片（上方 `objectFit: "contain"` 封面区，下方独立 `48px` 文本栏）、无书脊光影、无特殊页中央徽章、无主题渐变底板、关闭按钮在右下角 `PageAction` 或 `connected()` 右侧 `32px` 拆分按钮 | 视觉结构与原版拟真书封差异显著，需按原版补齐比例、书脊光影、叠层标题与特殊页渐变/徽章（或先经产品确认是否保留当前 NSH 折叠圆形 + 展开分段风格） |
| **横向顶栏选中卡片宽度** | `discover_cover_tab_chip.dart` `_buildHorizontalChip`：固定高 `40`、`width` 由内容决定（`maxWidth: 140` + 左封面 `26×32`） | `nsh/workbench/pages/rossi/RossiPageRail.tsx:172-206` + `nsh/packages/venire-ui/src/components/bubbles/BubbleDrag.tsx:90-104`：`connected()` 态在 `<BubbleDragTarget>` 内渲染 `rossi-connected-*`（`width: 194` / `144`），但 `BubbleDragTarget` 外层 `<View>` 未设 `flexShrink: 0` / 宽度透传 | R240V 在 `mobile_top_expanded_dark_390x844.png` 已实拍复现选中态卡片被压窄（约 `68px`） |
| **发现首页内容结构** | `vendor/rossi/lib/page/discover/view/discover_page.dart` `_PluginHome`：顶部**插件商店入口横幅**（`cookie4Sided` `48×48`）、`M3EList` 分段式插件管理列表（含禁用态与启用开关、错误重试）、右下角**聚合搜索 FAB**（`cookie4Sided` `56×56`，支持左手模式）、`RefreshIndicator` 下拉刷新 | `nsh/workbench/pages/rossi/RossiPluginHome.tsx`：仅展示已启用插件平铺 `Card` 列表 + 顶栏 `ButtonGroup`（聚合搜索、管理、自定义顶栏）；无商店入口横幅、无禁用态/启用开关、无下拉刷新、无右下角聚合搜索 FAB | 缺少原版首页关键入口与管理闭环（当前管理被外移至 `RossiPluginsPage`） |
| **多标签与分屏** | `vendor/rossi/lib/page/discover/service/discover_tabs.dart`：基于 `PlatController` 支持右键横向分屏（`moveTabBeside` / `duplicateTabOf`）、多 `TabGroup` 朝向同步（`setSide` 事务） | `core/venire_state_core/src/domain/rossi_pages.rs`：单组顺序表 + 气泡分离/停靠模型（`Detach`/`Dock`/`Move`/`CycleTabs`），保留 `LIVE_LIMIT` 保活与 `Reader` 顶层会话 | 无横向多窗格分屏树（当前改为气泡浮窗体系，属既有架构演进，保留 NSH 新增功能） |
| **新增能力（必须保留）** | 无 | 四向封面轨（`left`/`right`/`top`/`bottom`）、默认收起圆形封面（`RossiPageAvatar`）、`ScrollChrome` 联动自动隐藏、气泡岛手势、顶部功能区自定义草稿/撤销、搜索框与按钮互斥、`FeedPosition` 滚动检查点 | 后续视觉对齐时须完整保留 |

## Rust Core / nshm 下沉边界与缺口

- **已正确下沉 Rust Core / nshm（无需重复建设）**：
  - `core/venire_state_core/src/domain/rossi_pages.rs`：页面增删改查、顺序重排（`Move`）、同名去重（`label()`）、`PageBadge` 分类、气泡分离/停靠（复用 `BubbleState::for_pages()`）、`LIVE_LIMIT`（6 页保活）、`Reader` 票据与游标、`FeedPosition` 校验。
  - `nsh/workbench/ext/venire-state-nshm/src/rossi_pages.rs`：提供 `view` / `checkpoint` / `island` / `route` 与事件派发；`island` 通过 `static POINTER: Mutex<Option<(String, Island)>>` 采样，避免高频拖动序列化全表。
- **仍在 TSX / 建议下沉或收口的缺口**：
  1. **批量关闭原子事件缺失**：`RossiPageRail.tsx:63-68` 的 `closeOthers()` 在 TSX 内循环逐条 `pages.send({op:"close",id:t.id})`，建议在 `PagesEvent` 增加原子 `CloseOthers { id }`。
  2. **标签交互规则在 TSX**：`RossiPageRail.tsx:33-42` 的 `pluginShortName` 字符串规则与 `59-78` 的双击 `320ms` 判定（`lastPressAt`）在 TSX；可下沉至 Rust 只读计算字段与事件状态机。
  3. **`rossiPages.ts` 状态容器偏重**：`openComicReader`（离线下载匹配 → 远端详情 → 章节页拉取与 `quickReadInFlight` 去重）及 `transfers`/`comics`/`pendingTabs`/`routeKinds`/`books`/`cache` 6 个并行 `Map` 生命周期均在 TSX；可按领域逐步收口为 Rust Crux Effect。
  4. **布局阈值与 Preferences 计算**：`RossiDiscoverWorkspace.tsx:101-130` 中 `shelfCover`（`clamp(48, 96, round(height * 0.4) - 120)`）、`width`（`144..260` / `86` / `60`）散落于 TSX，仅保留绘制所需纯布局参数。

## 可派发任务清单（按优先级与文件边界）

1. **[P1 · 独立小修] 修复 `RossiPageRail.tsx` 横向选中卡片宽度压缩**
   - 目标文件：`nsh/workbench/pages/rossi/RossiPageRail.tsx`、`nsh/packages/venire-ui/src/components/bubbles/BubbleDrag.tsx`
   - 依据：`BubbleDragTarget` 外层 `<View>` 缺少 `flexShrink: 0` / 宽度约束，导致 `rossi-connected-*` 在横向列表中被压窄（R240V `mobile_top_expanded_dark_390x844.png` 已复现）。
   - 前置条件：本机磁盘释放至安全水位（建议 `>= 15Gi`）后复拍确认。
2. **[P1 · 基准补证] 采集真实 Flutter Rossi 发现页基准图并完成专属四联图验收**
   - 目标目录：`nsh/migration/screenshots/flutter_latest/rossi/`、`nsh/migration/screenshots/rossi_latest/macos/`
   - 依据：当前两个目录均为空，AC #3 未闭环；需覆盖桌面与移动端、展开与折叠、深浅色，产出 Rossi 专属 `MAE` / `Match(<=12)`。
3. **[P2 · 架构下沉] `PagesEvent::CloseOthers` 与 `pluginShortName` 下沉 Rust Core**
   - 目标文件：`core/venire_state_core/src/domain/rossi_pages.rs`、`nsh/workbench/ext/venire-state-nshm/src/rossi_pages.rs`、`nsh/workbench/pages/rossi/RossiPageRail.tsx`
   - 依据：消除 TSX 批量循环 `send({op:"close"})` 与重复字符串规则。
4. **[P2 · 视觉对齐决策] 书封标签卡片拟真视觉与首页结构对齐**
   - 目标文件：`nsh/workbench/pages/rossi/RossiPageRail.tsx`、`nsh/workbench/pages/rossi/RossiPluginHome.tsx`
   - 依据：对照 `discover_cover_tab_chip.dart` 与 `discover_page.dart`，确认并补齐书脊光影、特殊页徽章/渐变、插件商店入口横幅、禁用态开关及聚合搜索 FAB（保留现有 NSH 圆形折叠、四向轨与顶栏自定义功能）。
5. **[P2 · 工程基线治理] 工具链与锁版本对齐、离线 `ort-sys`、`App.tsx` 瘦身、`rossiFeed.test.ts` 契约修复**
   - `build/nsh/nsh-latest/bin/nsh` 与 `nsh/workbench/nsh.lock`（当前 `nsh-m3 0.4.3` vs `AGENTS.md` `0.3.3`）需由 `coordinator` 统一拍板。
   - `nsh/workbench/App.tsx` 当前 `711` 行，待认领方拆回 `<= 600` 行目标线。
   - `rossiFeed.test.ts` 既有 2 项失败（R240V 已定位为 `withPersistentCache` 与 `releaseBreezeCard` / `MAX_CARD_DETAILS=48` 预期冲突）待对齐。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1955_hel-verify-nsh115-to-coordinator_v29-r243t-rossi-discover-readonly-audit.md`（仅新增本独立交接文件）

未修改任何源码、`backlog/tasks/nsh-115*.md`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 Cargo/nsh 构建或截图采样；未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram / Quill 会话。
