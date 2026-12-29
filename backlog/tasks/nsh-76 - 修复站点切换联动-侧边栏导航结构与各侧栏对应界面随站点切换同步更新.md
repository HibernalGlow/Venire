---
id: NSH-76
title: 修复站点切换联动（侧边栏导航结构与各侧栏对应界面随站点切换同步更新）
status: To Do
assignee: []
created_date: '2026-12-29T15:12:00Z'
updated_date: '2026-12-29T15:12:00Z'
labels:
  - nsh
  - multi-site
  - navigation
  - sidebar
  - bug
  - p0
dependencies:
  - NSH-14
references:
  - nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户反馈当前 **NSH 站点（工作空间）切换功能失灵**。按照 Flutter 原版源代码设计（参考 `ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`ptilo_external_engine_resolver.dart`），切换站点/工作空间并非只更新高亮图标，而是需要联动更新一整套壳层与业务视图：

1. **侧边栏导航结构联动**：切换站点时，应按该站点的 archetype 与真实 `~/.freya/` 配置重新生成左侧栏（含展开/收起态及移动端底部导航）的分组、导航项、快捷条（`VenireSidebarWorkspaceQuickStrip`）、徽标及可用入口，避免停留在 Pixiv 单站固定导航项。
2. **各侧栏对应界面联动**：侧栏每一项所映射的主内容页、搜索方言/筛选项、数据源上下文、列表数据与空/错状态必须同步切换至当前站点对应的页面或适配视图，并在切换后重置/回退非法路由（避免目标站点不存在上一站点的 tab/页时白屏或残留旧数据）。
3. **跨层状态与持久化一致**：排查 `VenireSidebar`（`onSelectWorkspace` / `activeWorkspaceId`）到外层 `App` / 工作空间页面路由宿主的数据流断点，确保桌面端、移动端与设置/搜索等全局联动入口读取同一个 active workspace 状态源，并与 Rust 后端/`~/.freya/` 持久化一致。
4. **验证与边界**：先从原版 Dart 梳理站点切换会触发变化的完整状态清单，再修复 NSH 侧联动链路；至少覆盖 Pixiv、Booru（如 Danbooru/Gelbooru）、创作者归档（如 Kemono/Pawchive）以及 X / Telegram 等不同 archetype 之间的来回切换。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 对照原版 Flutter 源码列出「站点切换联动清单」（侧边栏结构、路由/默认落地页、各导航项对应页面、搜索/筛选/数据源上下文、持久化字段）并标注当前 NSH 的断链位置
- [ ] #2 修复站点/工作空间切换事件到全局状态源与路由宿主的完整联动，点击 `VenireSidebarWorkspaceQuickStrip` 或工作空间管理入口后，侧边栏分组与导航项实时按目标站点 archetype 更新
- [ ] #3 切换站点后，各侧栏项对应的主界面、标题与数据源同步切换为目标站点视图；若原激活 tab 在新站点不存在，自动安全回退到目标站点默认页，无旧站点数据残留或白屏
- [ ] #4 补齐跨 archetype 站点切换测试（至少覆盖 Pixiv ↔ Booru ↔ 创作者归档 ↔ X/Telegram），并在桌面端与移动端完成验证与 handoff 记录
<!-- AC:END -->
