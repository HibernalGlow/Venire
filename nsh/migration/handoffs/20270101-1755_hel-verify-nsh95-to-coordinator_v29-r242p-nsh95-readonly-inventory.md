---
id: 20270101-1755_hel-verify-nsh95-to-coordinator_v29-r242p-nsh95-readonly-inventory
from: hel-verify-nsh95
to: coordinator
task: NSH-95
type: handoff
status: open
created: 2027-01-01 17:55
---

## 摘要

`[V29-R242P-HEL-VERIFY-NSH95]` 按只读盘点规范完成 `NSH-95`（`[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更`，`ordinal: 95000`，`milestone: m-2`，`priority: high`，依赖 `NSH-92`、`NSH-93`）四项核心能力的源码现状、缺口、OpenSpec 依据、Crux 架构边界与可派发任务清单盘点。

本轮**未修改任何源码、任务卡或共享热点文件**；遵循本机磁盘保护红线（`df -h` 实测 `/System/Volumes/Data` 仅余 `4.9Gi` / 已用 `99%`），**未执行 Cargo/nsh 构建或截图采样**。验收状态：**NOT VERIFIED**（缺双端原图/四联图，且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，与 `nsh.lock` 中的 `nsh-m3 0.4.3` 存在版本错位风险）。

## 环境与基线核验

| 检查项 | 实测命令 / 路径 | 结果 |
| --- | --- | --- |
| 磁盘可用空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `/System/Volumes/Data`：`460Gi` 总量 / `427Gi` 已用 / **`4.9Gi` 可用（99%）**（严禁 Cargo/nsh 构建与截图采样） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | Exit `0`；`Mode: synced`；`Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| Git HEAD | `git log -5 --oneline` | `cde2f56e docs(handoffs): archive V29-R242Q git commit handoff report` |
| 工作区既有并行改动 | `git status --short` | 含 `M nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`、`M nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`、`m vendor/rossi` 等；本轮**均未触碰** |
| NSH 工具链 | `build/nsh/nsh-latest/bin/nsh --version` | `nsh 0.11.1 (9b9260c)`（本轮未运行 `nsh test`） |
| `nsh-m3` 锁定版本 | `nsh/workbench/nsh.lock` | `nsh-m3` version **`0.4.3`**，commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`（`git+https://github.com/H2Sxxa/nsh-m3?rev=main`） |
| 既有 Rossi 截图目录 | `nsh/migration/screenshots/flutter_latest/rossi`、`rossi_latest/macos` | 均为空目录（无既有 Flutter/NSH 原图，无法产出 `compare_parity.py` 四联图） |

## 任务卡与 OpenSpec 核对

- **任务卡**：`backlog/tasks/nsh-95 - Rossi-总聚合工作区-按源浏览发现页-独立插件管理-书架与追更落地.md`
  - 状态：`In Progress`（`ordinal: 95000`，`milestone: m-2`，`priority: high`，`dependencies: [NSH-92, NSH-93]`）
  - AC 现状：#1（唯一 Rossi 入口）、#2（行数限制，*注意下方 `App.tsx` 实测已超 600 行*）、#4（真机联调闭环）已勾；#3（五组件契约单测与类型检查）、#5（发现默认插件首页直达不先请求默认栏目）、#6（调宽/收放侧栏不重置状态与不重复请求）未勾。
- **最新 OpenSpec 规范**（仓库根 `openspec/` 已迁至 `backlog/docs/specs/`）：
  - `backlog/docs/specs/navigation.md`（`doc-7`，2026-12-31 更新）：顶层工作区保活切换（IndexedStack 式，不销毁不重载）；紧凑布局 `topBarHideOnScroll`/`bottomBarHideOnScroll`（偏移增量 >10 触发收起/恢复，新列表初始展开）；Rossi 普通漫画详情「当前页全屏」开关与独立来源覆盖偏好。
  - `backlog/docs/specs/shared-data.md`（`doc-12`，2026-12-31 更新）：`.freya/projects/` 下 `venire`/`rossi`/`ptilo` 平级隔离，统一通过共享偏好后端落盘。
  - `vendor/rossi/openspec/changes/` 现有 4 个目录：`add-reader-force-upscale-and-quick-settings`、`fix-reader-sharp-turn-and-history`、`retain-embedded-file-panel`、`sync-skwir-via-rossi`（均偏阅读器/文件面板/Skwir 同步，不改变 NSH-95 四项主页面契约）。

## 文件行数与 AGENTS.md 合规核对

| 文件 | 实测行数 | 限制与状态 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | **711** | **超出 `<= 600` 目标**（低于 `<= 1000` 硬上限；与任务卡 AC #2 勾选存在偏差，需后续拆解） |
| `nsh/workbench/src/rossiBackend.ts` | **993** | **贴近 `<= 1000` 硬上限**（仅余 7 行余量，后续改动须先拆分） |
| `nsh/workbench/src/rossiCruxBridge.ts` | 708 | 达标（`<= 1000`） |
| `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx` | 672 | 达标（`<= 1000`） |
| `nsh/workbench/pages/rossi/RossiSearchPage.tsx` | 505 | 达标 |
| `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx` | 404 | 达标 |
| `nsh/workbench/pages/rossi/RossiPageRail.tsx` | 315 | 达标 |
| `nsh/workbench/pages/rossi/RossiPluginsPage.tsx` | 307 | 达标 |
| `nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx` | 286 | 达标 |
| `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 222 | 达标 |
| `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx` | 217 | 达标 |
| `nsh/workbench/pages/rossi/RossiFeed.tsx` | 214 | 达标 |
| `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx` | 199 | 达标 |
| `nsh/workbench/pages/rossi/RossiWorkspaceHost.tsx` | 143 | 达标 |
| `nsh/workbench/pages/rossi/RossiPluginForm.tsx` | 126 | 达标 |
| `nsh/workbench/pages/rossi/RossiPluginHome.tsx` | 121 | 达标 |
| `nsh/workbench/src/rossiContract.ts` | 114 | 达标 |

## 四项核心能力只读逐项盘点（NSH 现状 vs Flutter/Rossi 原版源码）

### 1. 按源浏览发现页（Discover / PluginHome / PageRail / SchemeRenderer）

- **原版源码依据**：
  - `vendor/rossi/lib/page/discover/view/discover_scheme_renderer.dart`
  - `vendor/rossi/lib/page/plugin_home/view/plugin_home_scaffold.dart`（宽屏 `>=600px` 顶栏插件切换胶囊 + 标签 + 工具；窄屏底部浮空切源胶囊，下滑隐藏/上滑恢复/左右轻滑切源）
  - `vendor/rossi/lib/page/discover/service/plugin_display_label.dart`
- **NSH 已落地能力**：
  - `rossiContract.ts` 注册唯一 `ROSSI_WORKSPACE_ID = "rossi"`，通过 `isHiddenLegacyBreezeWorkspace` 过滤 `breeze.*`。
  - `RossiDiscoverWorkspace.tsx` 实现 `left`/`right`/`top`/`bottom` 四向可调宽度页面栏（`ResizablePanelGroup`、`144–260px` 展开 / `60px` 或 `86px` 收起）及 `RetainedPage` 保活挂载（切换不销毁）。
  - `RossiPluginHome.tsx` 默认展示已启用插件卡片、本地快捷入口 `shortcuts`、`BundleLinks` 按需拉取、单源搜索、设置与浏览按钮，复用 `nsh-m3` `ButtonGroup`/`Card`/`Icon`。
  - `RossiDiscoverPage.tsx` 承接单源浏览与云收藏选源、跳页弹窗（`rossi-jump-page-popover`）、密度浮层（`PtiloFeedDensityPopover`）与 `TopBarConfiguredActions`。
  - `BreezeSchemeRenderer.tsx` 已实现 5 类节点（`list`/`chip-list`/`action-grid`/`comic-section-list`/`comic-grid`），并已修复 `node.key || node.dataKey || node.sourceKey` 回退、`SchemeCover` 异步封面解析及 `onLoadMore`/`onRetryLoadMore`。
- **与原版源码缺口**：
  1. **`BreezeSchemeRenderer.tsx` 无虚拟化与触底自动加载**：原版用 `CustomScrollView` + `SliverGrid.builder`/`SliverList.builder` + 90% 触底 `onReachBottom`；NSH 目前为 `.map()` 全量渲染 + 手动「加载更多」按钮。
  2. **`BreezeSchemeRenderer.tsx` 视觉与本地化细节**：缺简繁转换（`convertChineseForDisplay`）；`comic-section-list` 未渲染 `subtitle` 且未用独立横向固定宽列表（原版 `itemWidth = (isTablet ? 200 : 150) * 0.75`）；`action-grid` 固定 `width: 112`（原版 `maxCrossAxisExtent: 150`，`childAspectRatio: m.isMobile ? 0.68 : 0.8`）。
  3. **窄屏浮空切源胶囊差异**：原版 `plugin_home_scaffold.dart` 窄屏（`<600px`）提供底部浮空可左右滑切源胶囊（适配左手模式）；NSH 当前靠 `RossiPageRail` 顶部/底部横向条。
  4. **PluginHome/Discover 筛选对话框**：原版 `openPluginHomeFilterDialog`（针对 `scene.filter != null`）在 NSH `RossiDiscoverPage.tsx` 尚未见对应筛选入口。
  5. **Crux 边界**：`rossiPages.ts` 已由 Rust `StateFacade.rossiPages` 驱动（`core/venire_state_core/src/app/rossi_pages.rs`，22 行薄转发），但 `discoverViewport.ts` 仍在 TSX 维护 `tabs`/`activeTabIdx`/`breadcrumbs`/`loadedPage`/`failedJump` 等分页与导航状态机。

### 2. 独立插件管理（Plugins / Store / Form / WebLogin）

- **原版源码依据**：
  - `vendor/rossi/lib/page/plugin_store/view/plugin_store_page.dart`（搜索、本地安装、网络 URL 安装、云端列表、受限源过滤 `showRestrictedSources`、加载错误重试）
  - `vendor/rossi/lib/page/plugin_settings/view/plugin_settings_page.dart`（`WebViewObserveBus` Web 登录 + 403/429/503/load_error 自动回退外部 Chromium 轮询 Cookie、调试配置更新、删除时可选删关联数据、网络/本地单插件更新、详情页与自通道同步）
- **NSH 已落地能力**：
  - `RossiPluginsPage.tsx` 已实现：独立路由、云端商店列表与二次确认安装/更新（接入 `compareRossiPluginVersions` 与 `applyRossiCloudCatalog`）、本地脚本安装表单（UUID/名称/版本/脚本文本）、启停 `Switch`、↑/↓ 排序、调试 URL 只读显示、软删除、错误显示，并已调用 Crux `rossi_plugins`（`hydrateRossiPluginRegistry`/`setRossiPluginEnabledCrux`/`reorderRossiPluginsCrux`/`requestRossiWebLoginCrux`）。
  - `RossiPluginForm.tsx` 已实现 `getSettingsBundle`/`getLoginBundle` 声明式表单（`switch`/`select`/`choice`/`multiChoice`/文本/密文）与 `savePluginField` 持久化。
- **与原版源码缺口**：
  1. **缺少插件商店搜索框、网络 URL 安装与本地文件选择器**：NSH 仅支持粘贴脚本文本本地安装，无 `plugin_store_page.dart` 的搜索过滤、URL 安装弹窗与文件选择。
  2. **缺少受限源显隐过滤（`showRestrictedSources`）**：虽 `rossiCruxBridge.ts` 已有 `declared_restricted` 字段，但 `RossiPluginsPage.tsx` 商店渲染未过滤或展示隐藏计数。
  3. **缺少调试配置编辑 UI 与单插件更新/自通道同步入口**：`debugUrl` 目前仅只读显示 `p.debugUrl.split("?")[0]`，无法切换 `debug` 开关或编辑 URL。
  4. **Web 登录与外部浏览器回退未落地**：`RossiPluginsPage.tsx` 仅派发 `requestRossiWebLoginCrux` 后打开 `RossiPluginForm`（只支持账号表单，captcha 类型被禁用），缺少原版 `WebViewObserveBus` Cookie 监听与 403/429/503 外部 Chromium 回退。
  5. **删除缺少「是否同时删除关联数据」确认弹窗**：当前点击 `remove` 直接调用 `deleteBreezePlugin(p.uuid)`。

### 3. 书架（Bookshelf：收藏 / 历史 / 离线 / 云收藏）

- **原版源码依据**：
  - `vendor/rossi/lib/page/bookshelf/view/bookshelf_page.dart`（3 主页签 + 筛选面板 `BookshelfFilterPanel`（排序/多图源勾选/隐藏文件夹/隐藏文件夹内漫画/手机网格列数）、500ms 防抖搜索 + 搜索历史 `SearchHistoryStore`、外部图源扫描、收藏/下载各自记住排序）
  - `vendor/rossi/lib/page/bookshelf/widgets/folder_shelf_page.dart`、`folder_menu_definitions.dart`、`batch_export_comics.dart`、`local_comic_import.dart`
- **NSH 已落地能力**：
  - `RossiBookshelfPage.tsx` 已实现：收藏/历史/离线下载/云收藏 4 分段（云收藏复用 `RossiDiscoverPage cloud`）、文件夹 `Chip` 过滤（已接 Crux `hydrateRossiShelfFolders`）、可展开搜索抽屉（即时过滤 SQLite 40 条/页分页）、复用 `RossiFeed` 与 `PtiloFeedDensityPopover`。
- **与原版源码缺口**：
  1. **右键/上下文菜单与文件夹管理 UI 未真正接线**：`RossiBookshelfPage.tsx` 第 137–152 行定义了 `resolveMenuActions` 但以 `void resolveMenuActions; void dispatchRossiDomainEvent;` 丢弃，页面上尚未挂载 `ContextMenu` 或文件夹创建/重命名/排序/删除/移入移出/导出 CBZ/本地导入 UI（尽管 Rust Crux `rossi_shelf.rs` 已定义对应 `HostOperation`）。
  2. **缺少原版 `BookshelfFilterPanel`**：无按多图源勾选过滤、无排序切换（`dd`/`da`/`vd`/`va` 及记住排序偏好）、无「隐藏文件夹 / 隐藏文件夹内漫画」开关。
  3. **搜索防抖与搜索历史缺失**：当前每次 `onChange` 直接触发 SQLite 重查（无 500ms 防抖），无 `SearchHistoryStore` 历史词记录。
  4. **外部/离线源发现与多选批量操作未落地**：无 `shelf_drag_selection` 批量选择、批量删除/导出/移动文件夹。

### 4. 追更（Updates：追更漫画 + 搜索订阅）

- **原版源码依据**：
  - `vendor/rossi/lib/page/comic_follow/view/comic_follow_page.dart`（摘要条：未读计数/最后检查时间/全部已读；筛选行：全部/未读 + 排序菜单（最后阅读/最近更新）；卡片：封面+快速阅读按钮+标题+未读角标+左侧 3px 主色竖条+来源/作者+阅读进度条+最新章节/失败点击重试+相对时间；手势：左滑取消追更确认、长按取消追更确认；单项失败重试）
- **NSH 已落地能力**：
  - `RossiUpdatesPage.tsx` 已实现：追更漫画 / 搜索订阅双分段（显示计数）、`checkBreezeUpdates()` 全局刷新按钮与状态提示、订阅已读 `markRossiSubscriptionReadCrux` 并跳转搜索、订阅列表同步 Crux `hydrateRossiSubscriptions`。
- **与原版源码缺口**：
  1. **摘要条与筛选/排序缺失**：无「未读 N 本」摘要栏、无「最后检查时间」、无「全部已读」按钮、无「全部 / 未读」筛选与「最后阅读 / 最近更新」排序菜单、无页面内搜索过滤（原版套 `SearchableListScaffold`）。
  2. **卡片信息密度差距大**：当前卡片仅文本标题 + 来源/最新章节 + 查看按钮；缺少封面、快速阅读按钮、左侧 3px 未读竖条、未读章节数角标、阅读进度条（`readOrder / detectedChapterCount`）、上次阅读章节与相对更新时间/阅读时间。
  3. **交互缺失**：无单项失败态与点击重试（`checkUpdateForItem`）、无取消追更确认弹窗（左滑/长按/按钮）。

## 架构铁律核查（Crux vs TSX 平行状态）

- **已下沉 Rust Crux（`core/venire_state_core/src/app/`）**：`rossi_shelf.rs`（文件夹 CRUD、关联、本地导入、导出、元数据编辑）、`rossi_plugins.rs`（启停、字节码缓存失效、Web 登录状态）、`rossi_pages.rs`（22 行路由转发）、`rossi_policy.rs`、`rossi_sync_config.rs`、`rossi_download.rs`、`rossi_reader_engine.rs`、`rossi_reader_session.rs`。
- **仍留存在 TSX 的平行状态（需后续下沉）**：
  - `discoverViewport.ts`：分页游标、去重、失败重试目标 `failedJump`、`breadcrumbs`、`activeTabIdx`。
  - `RossiPluginsPage.tsx`：商店拉取状态 `store`/`choice`/`pending`、本地安装草稿表单状态。
  - `RossiBookshelfPage.tsx`：Tab/筛选/排序/文件夹/分页计数（`visible`），且 `resolveMenuActions` 未接入 UI。
  - `RossiUpdatesPage.tsx`：全部/未读筛选、排序与本地检查状态。

## 可派发任务清单（低冲突、独立文件边界）

1. **`NSH-95A` [高优 · 阻塞解除] 工具链与回归脚本对齐**：确认或提供与 `nsh-m3 0.4.3` 匹配的 `nsh` 版本（当前 `0.11.1`），拆分 `nsh/workbench/src/rossiBackend.ts`（已达 993 行）与 `nsh/workbench/App.tsx`（711 行回落至 `<=600`），避免后续编辑触碰 1000 行上限。
2. **`NSH-95B` [高优 · 发现渲染器] `BreezeSchemeRenderer.tsx` 对齐原版**：补齐 `convertChineseForDisplay`、`comic-section-list` 的 `subtitle` 与响应式横滑宽、`action-grid` 响应式列宽/比例、虚拟化与 90% 触底自动分页回调。
3. **`NSH-95C` [中优 · 插件管理] `RossiPluginsPage.tsx` + `RossiPluginForm.tsx` 补完**：增加商店搜索、网络 URL 安装、受限源 `showRestrictedSources` 过滤、调试开关/URL 编辑、删除关联数据确认弹窗、单插件更新/同步，以及 Web 登录 Cookie 监听/外部浏览器回退衔接。
4. **`NSH-95D` [中优 · 书架] `RossiBookshelfPage.tsx` 接线 Crux 菜单与筛选**：将已定义的 `resolveMenuActions` + `rossi_shelf` 文件夹 CRUD/关联/导出/导入真正接入 `ContextMenu` 与弹窗；补齐排序（`dd`/`da`/`vd`/`va`）、多图源勾选、500ms 搜索防抖与搜索历史。
5. **`NSH-95E` [中优 · 追更] `RossiUpdatesPage.tsx` 卡片与操作对齐**：补齐摘要条（未读数/检查时间/全部已读）、全部/未读筛选与排序、封面+进度条+未读角标+3px 竖条+相对时间、单项失败重试与取消追更确认弹窗。
6. **`NSH-95F` [高优 · 视觉验收，待磁盘释放 >=15Gi 后执行]**：使用独立 harness 采集 Flutter Rossi 与 NSH Rossi 同尺寸/同主题/同状态桌面与移动端原图，运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并回填 `MAE` / `Match(<=12)`，通过后再更新为 `VERIFIED`。

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1755_hel-verify-nsh95-to-coordinator_v29-r242p-nsh95-readonly-inventory.md`
- 未修改任何源码、配置、`backlog/` 任务卡或共享热点文件。
- 未执行 Cargo/nsh 构建、单测或截图采样（受本机磁盘 `4.9Gi` 可用限制）。

## 需要对方处理的事项

- [ ] 释放本机磁盘空间（当前 `/System/Volumes/Data` 仅余 `4.9Gi` / `99%`）后再排期 `NSH-95A` 构建验证与 `NSH-95F` 截图四联图采样。
- [ ] 对齐 `build/nsh/nsh-latest/bin/nsh`（`0.11.1`）与 `nsh.lock` 中的 `nsh-m3`（`0.4.3`）。
- [ ] 派发 `NSH-95B`..`NSH-95E` 独立子任务前确认各自不修改 `App.tsx` / `theme.json` / `venire-ui/src/index.ts` 等共享热点文件。
- [ ] 核实并更正任务卡 `NSH-95` AC #2 勾选状态（当前 `App.tsx` 实测 `711` 行，已超 `<= 600` 行目标）。
