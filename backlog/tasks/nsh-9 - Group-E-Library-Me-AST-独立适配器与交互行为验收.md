---
id: NSH-9
title: '[Group E] Library & Me AST 独立适配器与交互行为验收'
status: In Progress
assignee:
  - '@group-e'
created_date: '2026-12-27T13:25:00Z'
labels:
  - group-e
  - ast
  - partial
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/me/
  - nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx
  - nsh/migration/ptilo_ast/lanes/E/
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png
priority: high
ordinal: 9000
workflow_history:
  - at: '2026-12-27T13:25:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
按 `ptilo-flutter-to-nsh-ast` 与 `nsh/migration/ptilo_ast/AGENT_TASKS.md` E 组规则迁移 `library`（23 文件）与 `me`（10 文件）：复用 `MeTinyBadge` 兼容入口（`./MeTinyBadge.gen`），补齐收藏分段、下载摘要、9 个 Me 小组件（含 `MeFrequentSettingsWidget`）及 `library/` 核心视图的交互回调、空态、状态切换与跳转参数；严格只改 E 组独立适配器与 `lanes/E/`，不碰生成物、共享出口、宿主或其他分组，图片详情调用链只读。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [x] #1 复用 `MeTinyBadge` 兼容入口（`PtiloMeWidgetShell.tsx -> ./MeTinyBadge.gen`）并通过浅深双主题与空态响应验证
- [x] #2 补齐收藏分段（`MeLibraryWidget`）、下载摘要（`MeDownloadsWidget` + `PtiloDownloadActiveStrip`）与 9 个 Me 小组件的交互回调、空态、状态切换与跳转参数（`manual-ast-audit.json` 12 组 `reviewCallbacks` 全覆盖）
- [x] #3 交付 `library/` 第一批核心独立适配器（`PtiloFollowingQuickFilterStripAdapter`、`PtiloWatchLaterTriageListAdapter`、`PtiloLibraryKeepHeaderAdapter`、`PtiloLibraryHistoryListAdapter`）并覆盖空态与操作回调
- [x] #4 离线无头行为与布局测试通过（`nsh check --offline` 0 errors、`nsh build --offline` 通过、`nsh test --offline` 12/12 passed）
- [ ] #5 通过 Zeron CLI 在非沙箱本地终端运行 `lanes/E/capture.sh` 采集 macOS 无头截图并完成对照 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 的 4-Panel `>=95%` 像素校验
- [ ] #6 补齐 `library/` 其余视图/对话框适配器及 `ptilo_me_page.dart` 父级编排接线（待总控统一合入共享出口）
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 当前实测（2026-12-27）
- 离线检查：`nsh check --offline` -> 0 type errors
- 离线构建：`nsh build --offline` -> 89.6 KB js / 284.0 KB bytecode
- 离线测试：`nsh test --offline` -> **12 / 12 passed, 0 failed**（`BaselineAudit.test.tsx` 2/2、`LaneE.test.tsx` 7/7、`LibraryAdapters.test.tsx` 3/3）

### 阻塞记录（保持 In Progress / PARTIAL）
1. 当前对话沙箱内执行 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`；执行 `nsh test --offline --target macos --headless`（`lanes/E/capture.sh`）返回 `cannot start a dev server: Operation not permitted (os error 1)`。
2. 需在允许 Zeron CLI 的本地环境执行以下命令补齐无头截图与 4-Panel 验收：
   ```sh
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E && ./capture.sh
   ```
<!-- SECTION:NOTES:END -->
