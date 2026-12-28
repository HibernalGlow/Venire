---
id: NSH-16
title: '[多站点适配] Kemono UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-kemono'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-kemono
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/kemono/
  - nsh/migration/screenshots/group_kemono/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_qjs_kemono.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart
  - vendor/ptilo/flutter/lib/site_icons/kemono.png
priority: high
ordinal: 16000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T10:15:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_qjs_kemono.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`kemono`
- **原型分类**：`creator_archive`
- **引擎映射**：`creator_archive`
- **说明**：创作者归档原型（关注创作者 / 搜索 / Patreon & Fanbox 归档流）

当前状态：**`PARTIAL` / `BLOCKED`**（非 `VERIFIED`）：
- 已完成 Flutter/Dart 真源（`vendor/ptilo` `venire` `27bc6bf9c`）UI 差异盘点与独立隔离 harness `nsh/migration/screenshots/group_kemono/`；
- **R28 闭环升级（`V28-BIG-NSH16-KEMONO-R28`）**：
  - 新增纯契约模块 `kemono_contract.ts`（400 行）：收敛单一 Dart seed `#C05621`、`KEMONO_PAGE_SIZE = 50`、`service:user:id` 详情路由与创作者 URL 构造、`tag:`/`service:` 搜索解析、附件分类聚合（`image`/`video`/`audio`/`file` + `previewOnly`）、创作者/帖子过滤、分页及响应式网格指标；
  - 新增复用 `nsh-m3@0.3.3` 的业务组件库 `KemonoComponents.tsx`（541 行）：创作者分段列表（`List variant="segmented"` + `ListItem` + `Avatar` + 关注切换）、帖子卡片（`Card` + `Image src` + 附件计数 `Badge` + 收藏/详情）、平台筛选条（`Chip variant="filter"` + 横向 `Scroll`）、分页栏、空态/错误态恢复，以及 1:1 复刻 `_gSiteKemono` 几何坐标的动态着色 `<Canvas>` 徽标（`draw={(ctx, size) => ...}`）；
  - 升级 `KemonoM3SiteHome.tsx`（678 行）与 `KemonoRealParity.tsx`（129 行）：全面消费 `ThemeProvider render={(scheme) => ...}` 动态语义令牌并支持 **Dark / Light / Energy** 三主题切换（UI 硬编码 hex 清零、`numberOfLines` 清零、内联 `<svg>` 清零，累计 **53** 处 `accessibilityLabel`）；
  - 扩充 `KemonoM3Parity.test.tsx`（209 行）与 `KemonoRealParity.test.tsx`（56 行）：新增契约单元测试 + Dark/Light/Energy 三主题 × 桌面（`960×604`）/移动（`293×604`）双尺寸 + 创作者列表/平台筛选/详情路由/空态重置/错误重试恢复用例；
  - `tsc --noEmit -p group_kemono/tsconfig.json` 已通过（`TSC_EXIT=0`）。
- 阻塞点：① 尚缺真实 Kemono Flutter 基准截图（`flutter_latest/kemono/` 不存在）；② 本机沙箱无法直接调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`）且 Zeron Engine IPC 未监听 `127.0.0.1:27654`（`401 Unauthorized` / 未监听），暂无法重跑 `nsh check/build/test --offline --target macos --headless` 与 `compare_parity.py` 产出四联对比图与 `Match(<=12px) >= 95%`。
- R15 详情见：`nsh/migration/handoffs/20261228-2300_group-kemono-to-coordinator_nsh16-kemono-r15.md`。
- R28 详情见：`nsh/migration/handoffs/20261228-1638_group-kemono-to-coordinator_v28-big-nsh16-kemono-r28.md`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Kemono` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`（BLOCKED：尚无真实基准）
- [x] #2 盘点 `Kemono` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制，详见 `nsh/migration/handoffs/20261228-1015_group-kemono-to-coordinator_nsh16-harness-and-blockers.md`）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `nsh-m3@0.3.3` 原语与 `@venire/ui` 领域契约，避免单站点硬编码污染公共组件；R28 已完成全量组件升级、静态审计清零及 `tsc --noEmit` 通过，待宿主环境复跑 `nsh` 无头测试并由 `coordinator` 合入共享配置）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（BLOCKED：已写 R28 阻塞 handoff，待非沙箱截图与真实基线补齐）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
