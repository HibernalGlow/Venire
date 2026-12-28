---
id: NSH-32
title: '[修复][配置共享] 直连原版 Rust 后端实时读写 ~/.freya/ 共享配置，禁止自建第二套配置并修复推荐页自动刷新与 Tab 配置'
status: Done
assignee:
  - '@group-shell'
created_date: '2026-12-27T15:05:00Z'
labels:
  - bug
  - settings
  - freya-shared-config
  - recommend
  - navigation
  - p0
milestone: m-1
dependencies:
  - NSH-13
references:
  - nsh/workbench/App.tsx
  - nsh/workbench/src/ptiloBackend.ts
  - nsh/workbench/src/ptilo/catalog.gen.ts
  - nsh/packages/venire-ui/src/tokens/freya_defaults.ts
  - vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_workspace_recommend_actions.dart
priority: high
ordinal: 32000
workflow_history:
  - at: '2026-12-27T15:05:00Z'
    status: To Do
  - at: '2026-12-27T16:00:00Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### 问题根因（核查结论）
1. **未真正共享 `~/.freya/` 配置，而是自建了静态拷贝 + 硬编码**：
   - `NSH-13` 仅导出了一份静态快照 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`，且只替换了 6 个组件的 10 处 `themeMode`。
   - 主壳 `nsh/workbench/App.tsx` 甚至完全没有读取原版配置，也未调用原版 Rust 后端已暴露的 `settings.get` / `settings.set` / `settings.export` 与 `workspace.list` / `workspace.active` / `workspace.session.get` RPC，而是自行硬编码了一套独立状态。
2. **Tab / 侧栏 / 工作区配置完全错误**：
   - 桌面侧栏 `DESTINATIONS` 硬编码了 `[recommend, discover, ranking, search, library, quickReview]`，无视 `~/.freya/` 真实配置中隐藏 `ranking` / `library` / `quickReview`、展示 `recommend / discover / following / search / me` 的规则；
   - 移动端 `MOBILE_DOCK_TABS` 硬编码了 `[recommend, discover, ranking, library]`（原版为 `recommend / discover / following / me`）；
   - `TOP_TABS` 硬编码为 `[recommend, discover, ranking]`，未读取 `navigation.topBarCustomization`；
   - `SIDEBAR_WORKSPACES` / `POPOVER_WORKSPACES` 硬编码为 3 个假工作区，未调用 `workspace.list` / `workspace.active`；
   - `sidebarExpanded` 硬编码为 `true`（原版 `~/.freya/` 为 `false`），启动默认 Tab 硬编码为 `discover` 而非按工作空间 `homeTabName` / `workspace.session.get` 恢复。
3. **推荐页未按原版机制自动刷新 / 走错接口**：
   - 启动与切换 Tab 未接入原版 `recommendation_history.feed`（含 `refresh` / `onEnter` / `restore` 语义），`ptiloBackend.ts` 的 `fetchFeed("recommend")` 仍调用旧接口 `feed.home` / `feed.walkthrough`，且未读取原版刷新相关设置（如 `browsing.recommendedArtistsRefreshOnEnter` 等）。

### 硬性架构约束
- **严禁在 NSH 侧自建或维护第二套独立配置**：NSH 与原版 Flutter 客户端必须共享同一份 `~/.freya/` 数据目录，运行时统一通过原版 Rust 后端（`ptilo-engine` / `settings.*` / `workspace.*` RPC）实时读取与写回，修改任一端设置另一端立即可见。
- `freya_defaults.ts` 仅允许作为无后端 headless 单测的静态类型/离线兜底，禁止作为线上运行时的独立配置源。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 接入原版 Rust 后端共享配置 Store：在 `nsh/workbench/src/ptiloBackend.ts` 封装 `settings.get` / `settings.set` / `settings.export` 与 `workspace.list` / `workspace.active` / `workspace.switch` / `workspace.session.get` / `workspace.session.save`，启动时实时从 `~/.freya/` 读取完整用户配置与工作空间列表，修改设置直接写回原版后端，不再维护 NSH 独立配置副本
- [x] #2 修复 Tab、侧栏与顶栏配置：删除 `App.tsx` 中硬编码的 `DESTINATIONS`、`MOBILE_DOCK_TABS`、`TOP_TABS`、`SIDEBAR_WORKSPACES`、`POPOVER_WORKSPACES` 与 `sidebarExpanded=true`，改为完全由 `~/.freya/` 中的 `navigation.dockTabOrder` / `dockHiddenTabs`、`mobileDockTabOrder` / `mobileDockHiddenTabs`、`ptiloExtensions.desktopDockProfile` / `mobileDockProfile`、`navigation.topBarCustomization` 及 `workspace.list` 动态驱动，并按工作空间 `homeTabName` / 上次会话恢复启动 Tab
- [x] #3 修复推荐页自动刷新与数据链路：将推荐页接入原版 `recommendation_history.feed`（支持 `restore` / `refresh` / `onEnter`），对齐原版进入推荐页时的自动刷新与历史批次恢复逻辑（含相关 `browsing.*` 设置键读取），不再走写死的 `discover` 启动和旧版 `feed.home`
- [x] #4 同步清理与防回归：更新所有已迁移页面/壳层消费共享配置 Store（主题、明暗、卡片样式、详情页模块顺序与宽度、侧栏展开态等），并补充无头回归测试验证：变更 `~/.freya/` 后端配置项后 NSH 侧 Tab 顺序、隐藏项、主题及推荐页自动刷新行为实时生效
<!-- AC:END -->

## 审计与单测补充（2026-12-28 【V28-CORE-NSH32-SHAREDCFG-R24】）
- 审计 `nsh/workbench/src/freyaSharedStore.ts`（918 行，未改 `App.tsx`）：
  - **动态色持久化**：`useDynamicColor` (`appearance.useDynamicColor`)、`themePreset` (`appearance.activeThemePresetId`)、`customSeedColor` (`appearance.customSeedColor`)、`amoledBlack` (`appearance.blackTheme`) 与 `isDark` (`appearance.themeMode`) 读写链路与 `kvCache` / `snapshot` 双层同步一致。
  - **`resolveThemeSeedConfig()` 优先级与边界**：确认遵循 `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`；`energy` 包固定 `preset="energy"`（`#3186FF`）；`normalizeHexSeed` 严格校验 6 位 `#RRGGBB`，非法值（`#123`、8 位 hex、非 hex、空串）均安全回退为 `null`；未知 `themePreset` 回退 `ptiloSage`。
  - **Tab / Dock / TopBar 归一化**：桌面侧栏去重、过滤隐藏项与 `DEFAULT_HIDDEN_TAB_IDS`（`browser` 默认隐藏除非显式写入 `dockTabOrder`）、按工作空间 `visibleTabNames`/`features` 过滤、`wulfperl` 置尾及全隐藏保底 `["recommend"]`；移动 Dock 上限 5 项且 `cyan → blue` 映射；TopBar `placement` / `tabDisplayMode` 钳位与 `pages` 覆盖；启动 Tab 优先级 `session.activeTab > homeTabName > 首个可见 Tab > "recommend"`。
- 新建独立单测 `nsh/workbench/FreyaSharedStore.test.tsx`（3 个 mock adapter 单元测试，零网络/Rust 依赖）。
- 阻塞：当前沙箱无 `nsh` CLI（未伪造 `nsh test` 结果），待宿主侧运行 `FreyaSharedStore.test.tsx`。
- 详单：`nsh/migration/handoffs/20261228-1715_worker-to-coordinator_core-nsh32-sharedcfg-r24.md`。
