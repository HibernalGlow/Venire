# V29-R117-HEL-SITE-COORD Handoff

- **Date**: 2026-12-30
- **Task**: V29-R117-HEL-SITE-COORD（极简 1 模块）
- **Status**: Done（未 `git commit`，未跑 `nsh test` / `cargo build`）

## 改动摘要

- **只读参考**：`nsh/workbench/src/siteArchetype.ts`（未修改）
- **新建文件**：`nsh/workbench/src/siteSwitchCoordinator.ts`
  - 纯 TypeScript 无副作用协调器（零 DOM、零 `node:*`、零响应式 signal、零可变全局状态）。
  - 复用 `siteArchetype.ts` 导出的 `ptiloCanonicalSiteKey`、`resolvePtiloSiteArchetypeForInstance`、`isPtiloSiteArchetype`、`isStandaloneArchetype`、`getSiteArchetypeMeta`、`allowsTabName`、`isGlobalSpineTabName`、`isSiteBrowseTab`、`tabLabel`。
  - 导出类型：`SiteSwitchTarget`、`ResolvedSiteIdentity`、`SidebarRouteItem`、`SidebarSectionKind`、`SidebarSectionGroup<T>`、`SiteSwitchFilterOptions`、`SiteSwitchResolution`。
  - 导出纯函数：
    - `normalizeRouteId(raw)`：统一路由 ID 为 trim + lowercase。
    - `resolveSiteIdentity(target)`：规范化 `siteKey` 并解析 `archetype`（显式合法 `archetype` 优先于 `siteKey` 推断）与 `isStandalone`。
    - `resolveDefaultRouteForArchetype(archetype)` / `resolveDefaultRouteForSite(target)`：返回目标原型/站点的默认首页路由（lowercase，如 `recommend` / `search` / `chats` / `feed`）。
    - `isRouteAllowedForSite(target, routeId, options?)`：委托 `allowsTabName` 校验目标站点是否允许该路由。
    - `resolveFallbackRoute(target, currentRoute, options?)`：若当前路由被目标站点允许则保留（规范化后），否则回退到目标默认首页路由。
    - `classifySidebarRoute(archetype, routeId)`：将路由归类为 `browse` / `spine` / `standalone` / `other`。
    - `filterSidebarRoutesForSite(target, items, options?)`：按目标站点权限过滤侧栏项，支持 `allowDiscoverForLegacy` 与 `includeSpine`（默认 `true`），保留原 item 引用不做就地修改。
    - `groupSidebarRoutesForSite(target, items, options?)`：过滤后按顺序分桶输出非空分组（独立站 `standalone -> other`；非独立站 `browse -> spine -> other`）。
    - `resolveSidebarRouteLabel(target, routeId, defaultLabel?)`：委托 `tabLabel` 获取按原型定制的侧栏标签。
    - `coordinateSiteSwitch(target, currentRoute, options?)`：一次性返回 `{ siteKey, archetype, defaultRoute, activeRoute, didFallback, isStandalone }`。

## 约束遵守

- 未修改 `nsh/workbench/src/siteArchetype.ts`
- 未修改 `App.tsx` / `AppWorkspacePages.tsx` / `VenireSidebar.tsx`
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`
- 未执行 `nsh test` / `cargo build` / `git commit`
- 未写 `done_queue.jsonl`

## 后续接入建议（可选）

- 后续宿主解除锁并允许集成时，可在站点切换逻辑与侧栏构建处按需接入 `coordinateSiteSwitch` / `groupSidebarRoutesForSite` / `resolveSidebarRouteLabel`，并补充单测覆盖 `pixiv` / `creatorArchive` / `booru` / `comic` / `messaging` / `social` 六类原型及 `allowDiscoverForLegacy`、`includeSpine: false` 边界。
