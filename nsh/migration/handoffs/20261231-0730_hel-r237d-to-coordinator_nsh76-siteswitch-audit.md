---
id: 20261231-0730_hel-r237d-to-coordinator_nsh76-siteswitch-audit
from: hel-r237d
to: coordinator
task: NSH-76 (站点切换联动)
type: handoff
status: open
created: 2026-12-31 07:30
unique_tag: V29-R237D-HEL-NSH-76
---

## 摘要

按要求对 **NSH-76（站点切换联动：侧边栏导航结构与各侧栏对应界面随站点切换同步更新，priority high / p0）** 执行只读无冲突盘点与独立交接。由于前置依赖 **NSH-14** 仍为 `In Progress`，本轮未修改任何源码或共享热点文件。同时核实到 **`NSH-76` 与 `NSH-14` 在 `backlog/tasks/` 均存在重号任务卡**，且当前 `client:run_command` 沙箱内 `cargo` 不可见、Zeron Engine 虽在运行（`pid 695`）但 `IPC` 未监听 `127.0.0.1:27654`，因此**不得标记 `VERIFIED`**（状态：`AUDIT_COMPLETE / PENDING_HOST_TESTS_AND_PARITY_SCREENSHOTS`）。

## Backlog 重号与依赖核对

| 任务 ID | 文件路径 | 状态 | 优先级 / ordinal | 备注 |
| :--- | :--- | :--- | :--- | :--- |
| `NSH-76`（本任务） | `backlog/tasks/nsh-76 - 修复站点切换联动-侧边栏导航结构与各侧栏对应界面随站点切换同步更新.md` | `To Do` | `high` / 未设 `ordinal` | labels 含 `p0`；依赖 `NSH-14` |
| `NSH-76`（重号） | `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md` | `To Do` | `high` / `76000` | `dependencies: []`；我的页登录态修复 |
| `NSH-14`（本任务依赖） | `backlog/tasks/nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md` | `In Progress` | `high` / `14000` | `@coordinator`；18 个空间基准截图仍未补齐 |
| `NSH-14`（重号） | `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md` | `In Progress` | `high` / `14000` | `@group-d`；推荐页与移动 Dock 复刻 |

## 源码只读盘点：Flutter vs NSH 站点切换联动差异清单

对账范围：`VenireSidebar.tsx`、`VenireSidebarWorkspaceHeader.tsx`、`VenireSidebarWorkspaceQuickStrip.tsx`、`nsh/workbench/App.tsx`、`nsh/workbench/src/AppWorkspacePages.tsx`、`nsh/workbench/src/freyaSharedStore.ts`、`nsh/workbench/src/freyaSharedStoreHelpers.ts`、`nsh/workbench/src/freyaSharedStorePersistence.ts`、`nsh/workbench/src/siteArchetype.ts`、`nsh/workbench/src/siteArchetypeMeta.ts`、`nsh/workbench/src/siteSwitchCoordinator.ts`、`nsh/workbench/src/appBackendController.ts`，对照 `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart` 与 `ptilo_external_engine_resolver.dart`。

### 1. 已对齐且已在运行时接通的部分（参考 R223 落地）

- **原型与引擎映射（1:1 对齐）**：`siteArchetype.ts` / `siteArchetypeMeta.ts` 已完整移植 `PtiloSiteArchetype` 6 类原型（`pixiv` / `creatorArchive` / `booru` / `comic` / `messaging` / `social`）、`globalSpineTabNames`、`RUST_ENGINE_BY_SOURCE`、`CREATOR_ARCHIVE_INSTANCE_IDS` 与 `ptiloCanonicalSiteKey`。
- **侧栏门控与上下文标签**：`freyaSharedStoreHelpers.ts` `workspaceAllowsTab` 已接入 `resolveActiveSiteContext(ws)` + `allowsTabName(archetype, tabId, { allowDiscoverForLegacy: true })`，`creatorArchive` 下放行 `following`；`freyaSharedStore.ts` `resolveDesktopDestinations` 与 `resolveMobileDockTabs` 已接入 `resolveSidebarRouteLabel`（`creatorArchive` 下 `following` → `"关注创作者"`）。
- **切站路由回退与详情关闭**：`App.tsx`（`555` 行，满足 `<= 600`）的 `handleSwitchWorkspace` 已在切站时调用 `backend.closeDetail()`、`sharedStore.switchActiveWorkspace(...)`、`coordinateSiteSwitch(...)` 安全回退，并触发 `backend.triggerTabFeed(...)`；针对 `telegram`（桌面端）与 `rossi` 也有独立分支切换。
- **侧边栏组件本身**：`VenireSidebar.tsx` 为纯受控展示组件（接收 `destinations` / `workspaces` / `activeWorkspaceId` / `onSelectWorkspace`），不持有站点原型或硬编码站名逻辑；`VenireSidebarWorkspaceQuickStrip.tsx` 已正确透传 `onSelect(ws.id)` 与 `activeId()`。

### 2. 仍存在的差异与断链清单（待后续修复轮次处理）

| 编号 | 差异维度 | Flutter 源（函数/常量） | NSH 当前现状（文件/函数） | 影响 / 风险 |
| :--- | :--- | :--- | :--- | :--- |
| D-1 | **直达站点目录与自动物化缺失** | `ptilo_direct_site_catalog.dart`: `kPtiloDirectSitePrefix` (`'site:'`)、`PtiloDirectSiteEntry`、`buildPtiloDirectSiteCatalog`、`ensurePtiloWorkspaceForTarget`、`ensurePtiloWorkspaceForSiteKey`、`resolveActiveDirectSiteId`、`findDuplicateSingleSiteWorkspaceIds` | `nsh/workbench/src/` 下无对应目录模块；`freyaSharedStore.ts` `sidebarWorkspaces()` / `popoverWorkspaces()` 仅映射 `orderedWorkspaces()`（已建工作空间） | 切换器无法像 Flutter 一样列出未建空间的内置模板站点或已启用外部图源并点击即自动物化单站空间 |
| D-2 | **快捷模板与分类排序常量缺失** | `ptilo_site_archetype.dart`: `kPtiloQuickSiteTemplates`（11 项）、`kPtiloSiteCategoryOrder`、`ptiloSiteCategoryLabel` | `siteArchetypeMeta.ts` 未定义上述常量与分类排序函数 | 切换器缺乏与 Flutter 一致的 6 大站点分类排序（Pixiv / 创作者归档 / Booru / 漫画 / 社交 / 多源聚合） |
| D-3 | **侧边栏「站点浏览 / 全局脊柱」分组差异** | `ptilo_site_archetype.dart`: `isSiteBrowseTab` / `isGlobalSpineTab` 将侧栏分为上半区「站点浏览」与下半区「全局资产脊柱」 | `freyaSharedStoreHelpers.ts` `TAB_CATALOG` 仍使用静态 `group`（`探索` / `个人资产` / `工具`）；`VenireSidebar.tsx` 按 `d.group` 分组，未消费 `siteSwitchCoordinator.ts` 的 `groupSidebarRoutesForSite` | 切换站点后分组标题与顺序不会按 `browse` / `spine` / `standalone` 重组（仅过滤项和改部分文案） |
| D-4 | **主内容页与搜索/数据流未按站点分派** | Flutter 切站后同步切换搜索方言、筛选器、数据源上下文与外部引擎请求 | `AppWorkspacePages.tsx` 中 `PtiloSearchBoardView`、`PtiloDiscoverPage`、`PtiloFollowingPage`、`PtiloLibraryPage`、`PtiloMePage`、`PtiloRecommendPage` 未透传 `activeSiteContext` / `sourceId`；`appBackendController.ts` `loadFeed` 仍走 Pixiv 语义接口且 `hydrateArtworkCovers` 仅将 `sourceLabel !== "Pixiv"` 转为小写传给缓存 | 切到 Booru / CreatorArchive 后虽路由落到 `search`，但页面标题、搜索筛选、缓存/收藏/队列（`liveDownloadsTasks` 硬编码 `sourceId: "pixiv"`）仍残留 Pixiv 上下文 |
| D-5 | **站点级 Dock 布局持久化边界** | Flutter `ptilo_direct_site_catalog.dart` + `PtiloActiveSiteContext` 按规范站点键（`canonicalKey`）归类 | `freyaSharedStore.ts` `siteDockLayoutFor(ws)` 用 `ws.id` 作为 `navigation.siteDockLayouts` 键（而非 `canonicalKey`） | 同一站点重建工作空间或 ID 别名不同（如 `booru.danbooru` vs `danbooru`）时无法共享布局 |
| D-6 | **Switcher 徽标 / 图标与 `toSidebarItem` 字段缺失** | `ptilo_direct_site_catalog.dart`: `badgeText`、`leading`（`ptiloSiteLogo`）、`onEditNetwork`、`onOpenInNewWindow`、`onToggle` | `VenireSidebarWorkspaceSpec`（`VenireSidebarWorkspaceHeader.tsx`）仅含 `id / name / iconText / subtitle / accentColor / pinned`，无 `badgeText`、`logo` 或网络/新窗口动作回调 | 侧栏头部与快捷条无法展示原型徽标与站点专属矢量 logo，也缺少网络配置与多窗直达入口 |
| D-7 | **桌面/移动 `telegram` 与 `x` 一致性** | Flutter 对 `messaging`（`CHATS`）/ `social`（`FEED`）统一通过原型门控 | `App.tsx` 中 `isTelegramWorkspace()` 限制 `!isMobileOs`，且 `mobileDockTabs()` 未对 `telegram` 单独分支，也未对 `x` 做独立页面分支 | 移动端切入 `telegram` 或双端切入 `x` 时，壳层行为与 Flutter 不一致 |
| D-8 | **多站点基准截图缺口** | 需覆盖 `pixiv`、`booru`、`creator_archive`、`telegram`、`x` 等桌面与移动端基准 | `nsh/migration/screenshots/flutter_latest/` 仅见 `ptilo/`、`anime_pictures/`、`realbooru/`、`rule34/`、`safebooru/`、`wallhaven/`；缺 `danbooru` / `pawchive` / `kemono` / `telegram` / `x` 及切站态四联图 | 无法完成跨 archetype 站点切换的 `Match(<=12) >= 95%` 视觉门禁验收 |

## 实测与验收证据

- **Zeron 状态检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出摘要：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
- **`App.tsx` 行数核对**：
  - 命令：`wc -l nsh/workbench/App.tsx`
  - 退出码：`0`
  - 结果：`555` 行（满足 `AGENTS.md` `<= 600` 行约束）
- **NSH 测试执行（受沙箱工具链阻塞）**：
  - 命令：`export PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; export CARGO_TARGET_DIR="/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target"; /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SiteSwitchRuntimeLinkage.test.ts SiteSwitchCoordinator.test.ts SiteArchetypeTransition.test.ts SiteArchetypeInvalidRoute.test.ts FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx`
  - 退出码：`1`
  - 报错：`error run cargo metadata: No such file or directory (os error 2)`（当前 `client:run_command` 沙箱中 `/Users/glow/.cargo/bin/cargo`、`/Users/glow/.local/share/mise/shims/cargo`、`/opt/homebrew/bin/cargo` 均不可见；且 `rg`、`uv` 亦不在默认 PATH）。
  - 同理 `SidebarShowcase.test.tsx WorkspaceSwitcherFilter.test.tsx` 亦退出码 `1`，报相同 `cargo metadata` 缺失错误。
- **4-Panel Parity / 原图与四联图**：本轮为只读盘点且依赖 `NSH-14` 未完成、受限于沙箱无 `cargo`/`uv`，未生成新四联图；`MAE` 与 `Match(<=12)` 均标记为**待补**。
- **状态结论**：**非 `VERIFIED`**（`AUDIT_COMPLETE / PENDING_HOST_TESTS_AND_PARITY_SCREENSHOTS`）。

## 涉及改动文件（严格只读源码，仅追加交接）

- 新增：`nsh/migration/handoffs/20261231-0730_hel-r237d-to-coordinator_nsh76-siteswitch-audit.md`
- 未修改任何源码、`vendor/`、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`、未重启应用、未修改系统设置。

## 可执行验收步骤（供宿主机 / Zeron IPC 就绪后执行）

1. **跑通单元与契约测试**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
     SiteSwitchRuntimeLinkage.test.ts SiteSwitchCoordinator.test.ts SiteArchetypeTransition.test.ts \
     SiteArchetypeInvalidRoute.test.ts FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx \
     SidebarShowcase.test.tsx WorkspaceSwitcherFilter.test.tsx
   ```
2. **修复轮次边界（待 `NSH-14` 就绪或总控拆卡后派发）**：
   - 在 `nsh/workbench/src/` 新增 `directSiteCatalog.ts`（移植 D-1、D-2），不直接改动共享热点文件。
   - 在 `freyaSharedStore.ts` / `freyaSharedStoreHelpers.ts` 接入 `groupSidebarRoutesForSite` 与 `canonicalKey` 级 `siteDockLayouts` 键（D-3、D-5）。
   - 在 `AppWorkspacePages.tsx` / `appBackendController.ts` 透传 `activeSiteContext` 并移除 `liveDownloadsTasks` 硬编码 `"pixiv"`（D-4）。
   - 对齐 `telegram` / `x` 双端路由分支（D-7），扩展 `VenireSidebarWorkspaceSpec` 需走 `shared-file-request` 变更单（D-6）。
3. **补齐基准截图与四联图验收**：
   - 按 `pixiv`、`danbooru`（booru）、`pawchive`/`kemono`（creatorArchive）、`telegram`、`x` 采集同尺寸同主题同状态的 Flutter 与 NSH 桌面/移动原图，放于独立目录避免覆盖并行工作。
   - 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> "<title>"` 生成四联图，记录 `MAE` 与 `Match(<=12)`，全部 `>= 95%` 后方可更新 ledger 为 `VERIFIED`。
4. **调度者建议处理**：
   - 为 `backlog/tasks/` 中的重号 `NSH-76` 与 `NSH-14` 卡片分配唯一 ID/ordinal，避免后续派发混淆。
   - 排查 `glow-air` 上 Zeron Engine 的 `IPC 127.0.0.1:27654` 未监听问题，以便后续对话直接通过 Zeron `mcp`/`tool call` 运行 `cargo` 与 `nsh test`。
