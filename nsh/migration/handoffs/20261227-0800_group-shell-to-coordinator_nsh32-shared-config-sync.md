---
id: 20261227-0800_group-shell-to-coordinator_nsh32-shared-config-sync
from: group-shell
to: coordinator
task: NSH-32
type: handoff
status: open
created: 2026-12-27 08:00
---

## 摘要

已完成 `NSH-32`：NSH 主壳已直连原版 Rust 后端（`ptilo-engine` / `~/.freya/`）实现共享配置与工作空间的单一真源实时读写，移除 `App.tsx` 中硬编码的桌面/移动端 Tab、顶栏、工作区与侧栏展开态，并将推荐页接入原版 `recommendation_history.feed`（支持历史批次恢复、`onEnter`/`refresh` 语义与 `browsing.*` 设置）。全部 7 项无头回归测试（含真实后端联调与 Mock 同步回归）已通过。

## 实测与验收证据

- **架构与契约核对**：
  - 对齐 `nsh/workbench/src/ptilo/catalog.gen.ts`、`vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart`、`ptilo_workspace_recommend_actions.dart`、`ptilo_settings_store.dart` 与 `ptilo_top_bar_config.dart`。
  - `freya_defaults.ts` 仅保留作为无后端离线/headless 兜底，运行态不维护第二套独立配置。
- **4-Panel Parity**：`N/A`（本任务为配置共享数据链路与壳层导航/推荐刷新修复）。
- **Motion Keyframe Filmstrip**：`N/A`。
- **测试命令与结果**（通过 Zeron CLI 在 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench` 执行，`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target`）：
  - `nsh check App.tsx`：本任务修改的所有文件 0 个 TypeScript 错误（仓库原有 `GlyphShowcase.tsx:56` 与 `GlyphShowcase.test.tsx:5` 报错未改动）。
  - `CARGO_INCREMENTAL=0 nsh test SharedConfigSync.test.tsx App.test.tsx`：**`✓ 7 tests: 7 passed, 0 failed (3.4s)`**
    - `App.test.tsx`（4/4 通过，联调真实 `~/.freya/` 后端验证了工作空间列表、`recommendation_history.feed · 30 项` 历史批次恢复、会话恢复与设置写回）。
    - `SharedConfigSync.test.tsx`（3/3 通过，验证 `~/.freya/` 实时水合、动态变更 Tab 顺序/隐藏项/主题/自动刷新开关、写回 `settings.set`/`workspace.switch`/`workspace.session.save`、非 `ptilo` 工作区站点独立 Dock 布局，以及 `recommendation_history.feed` 过滤云占位符且不再调用 `feed.home`）。

## 涉及改动文件

- `nsh/workbench/src/ptiloBackend.ts`：封装 `settings.get` / `settings.set` / `settings.export`、`workspace.list` / `workspace.active` / `workspace.switch` / `workspace.session.get` / `workspace.session.save`，新增 `fetchRecommendationHistoryFeed` / `fetchAuxiliaryRecommendations` 并将 `fetchFeed("recommend")` 接入 `recommendation_history.feed`。
- `nsh/workbench/src/freyaSharedStore.ts`：新增 `~/.freya/` 单一真源响应式 Store，支持桌面/移动端 Dock、非 `ptilo` 工作区 `siteDockLayouts`、`topBarCustomization`、`sidebarExpanded`、明暗主题、`cards.*`/`detail.*`/`browsing.*` 及启动 Tab 恢复。
- `nsh/workbench/App.tsx`：移除硬编码导航/工作区数组与 `sidebarExpanded=true` / `discover` 写死启动，接入 `createFreyaSharedStore()` 与实时写回。
- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`、`VenireSidebarFooterRow.tsx`：补充 `accessibilityLabel={props.label}`，确保侧栏折叠态图标按钮可访问、可交互。
- `nsh/workbench/SharedConfigSync.test.tsx`：新增 `NSH-32` AC #1–#4 无头回归测试。
- `nsh/workbench/App.test.tsx`：同步实时 `~/.freya/` 会话与 `recommendation_history.feed` 断言，并在测试结束后还原默认状态。
- `backlog/tasks/nsh-32 - 修复-配置共享-直连原版-Rust-后端实时读写-freya-共享配置并修复推荐页自动刷新与-Tab-配置.md`：更新为 `Done` 并勾选 AC #1–#4。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 提醒：`backlog/tasks/` 中存在两个以 `nsh-32` 编号开头的任务文件（`nsh-32 - 修复-配置共享-...md` 与 `nsh-32 - Wulfperl-Skwir-...md`），建议 `coordinator` 核对编号去重。
- [ ] `nsh/workbench/App.tsx` 当前总行数为 1123 行（因历史壳层与多个工作区视图内联），后续可在壳层重构任务中将子视图拆分为独立文件以保持 `<= 1000` 行。
- [ ] 未执行 `git commit`（当前工作区尚有 `App.test.tsx`、`freyaSharedStore.ts`、任务卡及本 handoff 待统一提交）。
