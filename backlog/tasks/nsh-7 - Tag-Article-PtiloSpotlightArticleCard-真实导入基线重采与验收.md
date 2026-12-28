---
id: NSH-7
title: '[Tag & Article] PtiloSpotlightArticleCard 真实导入基线重采与验收'
status: In Progress
assignee:
  - '@group-tag-article'
created_date: '2026-12-27T13:14:57Z'
labels:
  - group-tag-article
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/tag_article_cards/
  - nsh/workbench/TagArticleCardsShowcase.tsx
priority: medium
ordinal: 7000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
  - at: '2026-12-27T13:48:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。手写基线测试已删除，NSH 测试零警告，等待真实导入基线验收。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-27 21:58: 已完成 `PtiloSpotlightArticleCard.tsx` 与真实 Dart 源码（`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart`、`ptilo_feed_cards.dart` `_CornerBadge`、`bridges/ptilo_bridge/lib/src/ptilo_content_models.dart`）逐行核对。
- 已修复 `_CornerBadge` 偏差：`paddingHorizontal` `8->7`、`paddingVertical` `3->2.5`、`borderRadius` `999->8`（与 Dart `BorderRadius.circular(8)` 一致）。
- 2026-12-27 22:08: 已接通 Zeron MCP `run_command`（`glow-air`），实测结果：
  - `nsh test ./TagArticleCardsShowcase.test.tsx`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）成功编译 `venire-ptilo-native`（1.4s），随后因另一并发 `nsh` 进程持有 `.nsh/rust/.describe.lock` 等待超时（300s）。未强杀其他会话进程。
  - `flutter test`（真实导入 `package:ptilo_flutter/features/discover/ptilo_feed_cards.dart` + `PtiloSpotlightArticle`）在编译 `cnativeapi-0.6.3` native hook（`libcnativeapi.dylib`）阶段阻塞/超时；临时测试文件 `_tmp_ptilo_tag_article_real_baseline_test.dart` 已立即清理，`vendor/ptilo` 保持干净。
  - 已更新 handoff：`nsh/migration/handoffs/20261227-2158_group-tag-article-to-coordinator_nsh7-corner-badge-fix-and-baseline-blocker.md`。
- 2026-12-28 23:45（R18）：
  - 核查 `nsh/packages/venire-ui/src/components/tag_article_cards/`（仅含 `PtiloSpotlightArticleCard.tsx`、`PtiloTagArticleMotion.ts`、`index.ts`）。
  - 升级 `PtiloSpotlightArticleCard.tsx`：引入 `nsh-m3` 的 `Badge`（`inline`, `containerColor="tertiaryContainer"`, `contentColor="onTertiaryContainer"`，遵循 `ColorRole` 枚举约束）替换原手写分类角标，并移除未使用的 `badgeBg`/`badgeFg`；引入 `VenireSuperellipseSurface`（`radius={20}`, `fillColor={cardBg()}`, `overflow: "hidden"`, `flexDirection: "column"`）替换外层手写 `borderRadius: 20, borderCurve: "continuous"`。保留全部现有 props、`dateOnly`、`title`、`publishDate`、`hoverProgress` 行为与 `testID`。
  - 核对 `nsh/workbench/TagArticleCardsShowcase.test.tsx`：断言集合（`星海幻境`、`星海ファンタジー`、`薄暮光影`、`精选特辑`、`画师访谈`、`2026-12-20`、`2026-12-24`）及暗/亮/悬停关键帧截图路径均与当前实现兼容，无需改动测试文件。
  - 沙盒内尝试运行 `nsh test --offline --target macos --headless ./TagArticleCardsShowcase.test.tsx`（含补充 `PATH="/Users/glow/.cargo/bin:$PATH"`）均返回 `exit 1`（`error run cargo metadata: No such file or directory (os error 2)`），且尚未采集真实 Dart 导入基线 4-Panel，故保持 `status: In Progress` / `PARTIAL`，不虚标 `VERIFIED`。
  - 已新增只追加 handoff：`nsh/migration/handoffs/20261228-2345_group-tag-article-to-coordinator_nsh7-tag-r18.md`。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且写回 handoff
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
