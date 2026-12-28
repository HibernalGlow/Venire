---
id: NSH-29
title: '[多站点适配] X UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-x'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-x
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/x/
  - nsh/packages/venire-ui/src/components/x/
  - nsh/packages/venire-ui/src/components/sites/
  - nsh/workbench/XSiteShowcase.tsx
  - nsh/workbench/XSiteShowcase.test.tsx
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/x.svg
priority: high
ordinal: 29000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T23:58:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`x`
- **原型分类**：`social`
- **引擎映射**：`x`
- **说明**：独立社交站点原型（FEED 首页与 X 会话/浏览视图）

当前状态（`V28-BIG-NSH29-TWITTER-R28`，`PARTIAL` / `BLOCKED`，**未达 95%，不标记 `VERIFIED`**）：
- 已完成 **AC #2**（既有差异盘点：`nsh/migration/handoffs/20261228-0005_group-x-to-coordinator_nsh29-ui-diff-inventory.md`）。
- 本轮（`R28`）完成 `NSH-29`（X/Twitter）多站点组件与 Showcase 全闭环升级：
  - **共享站点配置与矢量图标**：
    - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：新增 `X_SITE_PRESET`（`archetype: "social"`, `topBarPageId: "x"`, `defaultHomeTabName: "FEED"`, `accentColor: ""`）、`X_DEFAULT_HOME_TIMELINE_TABS`（6 项：`forYou`/`following`/`popular`/`bookmarks`/`likes`/`deviceFollow`），并修正 `resolveSiteDockLayout("x", "social")` 独立社交入口回退（桌面端 8 项 `home/following/search/notifications/lists/dm/overview/settings`，移动端 5 项 `home/following/search/notifications/overview`，不再误继承 Pixiv 图库 Tab）。
    - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：1:1 移植 `_gSiteX` 为 `drawXGlyph` 并支持 `siteKey === "x" || siteKey === "twitter"`。
  - **X/Twitter 组件升级（复用 `nsh-m3@0.3.3`）**：
    - `x_tokens.ts`：`getXUiScheme(isDark, isEnergy)` 支持 **Dark / Light / Energy** 三套动态主题，并新增 `onOverlay`/`overlayScrim`/`overlayMask` 令牌。
    - `XActionButton.tsx`：补齐含计数的完整 `accessibilityLabel` 与 `accessibilityState`。
    - `XDmMessageRow.tsx`：复用 `nsh-m3` `Badge`（未读点）与 `Button`（删除按钮），补齐 `accessibilityLabel` 与 `line-clamp-1` 截断。
    - `XNotificationRow.tsx`：复用 `nsh-m3` `Card`（空态/错误态）与 `Button`（`重试`），补齐 `accessibilityLabel` 与 `line-clamp-1/2` 截断。
    - `XPostMediaGalleryPlaceholder.tsx`：清零 2 处硬编码 `#FFFFFF`，改用 `scheme().onOverlay` / `overlayScrim` / `overlayMask`，补齐每格 `accessibilityLabel`。
    - `XPostCard.tsx`（新增）：基于 `nsh-m3` `Card` / `Badge` / `Chip` + `XPostMediaGalleryPlaceholder` + `XActionButton`，支持转推头、认证标、回复提示、长文本截断、长文章/语音空间 `Chip`、投票摘要、引用推文、社区注释与四项操作栏。
  - **Showcase 与测试**：
    - `nsh/workbench/XSiteShowcase.tsx`（新增）：集成 `VenireExpressiveThemeProvider`、`NavigationRail`/`NavigationBar`、`ButtonGroup`（6 首页时间线标签）、`Chip`（搜索模式与帖子筛选）、`XPostCard`（5 图 `+1`、3 图混排、视频 `0:45`、GIF、长文本）、通知与私信示例，支持 Dark/Light/Energy 与桌面/移动双尺寸及 `ready`/`empty`/`error` 边界态。
    - `nsh/workbench/XSiteShowcase.test.tsx`（新增）：覆盖站点契约、Dock 布局断言、formatter 工具、三主题 token、桌面/移动双尺寸 × 三主题切换、搜索筛选与空错态重试。
- **验证结果**：
  - `grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" ...`（覆盖全部 9 个改动/新增 X 文件）→ `GREP_EXIT=1`（**0 命中**）。
  - `nsh check --offline`（`nsh/workbench`）→ `CHECK_EXIT=1`（`error run cargo metadata: No such file or directory (os error 2)`；当前环境未在 `/Users/glow/.cargo/bin/cargo` 找到 `cargo`）。
  - `nsh test --offline --target macos --headless XSiteShowcase.test.tsx`（`nsh/workbench`）→ `TEST_EXIT=1`（同上，缺少 `cargo`）。
- **阻塞 1（AC #1 / AC #4）**：`nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 尚无真实 Flutter App 基准截图，无法执行 `compare_parity.py` 四联图与 `Match(<=12px) >= 95%` 验收。
- **阻塞 2（工具链环境）**：当前执行环境中 `cargo` 不在 `PATH` 与 `/Users/glow/.cargo/bin/cargo`，`nsh/workbench` 的 `nsh check` / `nsh test` 均在调用 `cargo metadata` 时退出。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `X` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/`（**BLOCKED**：尚无真实 Flutter 基线）
- [x] #2 盘点 `X` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）（见 `20261228-0005_group-x-to-coordinator_nsh29-ui-diff-inventory.md`）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）（**PARTIAL**：R28 已落地 `X_SITE_PRESET`、`X_DEFAULT_HOME_TIMELINE_TABS`、`resolveSiteDockLayout("x", "social")`、`drawXGlyph`、`XPostCard`、既有 X 组件全面升级及 `XSiteShowcase`+测试，静态审计 0 命中；待补跑 `cargo` 可用环境下的 `nsh check`/`nsh test` 并接通主壳页面）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（**BLOCKED**：依赖 AC #1 真实 Flutter 基线；已追加 R28 交接单）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
