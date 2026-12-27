---
id: 20261227-2158_group-tag-article-to-coordinator_nsh7-corner-badge-fix-and-baseline-blocker
from: group-tag-article
to: coordinator
task: NSH-7
type: blocker
status: open
created: 2026-12-27 21:58
---

## 摘要

已认领 `NSH-7`（保持 `In Progress`），完成 `PtiloSpotlightArticleCard.tsx` 与真实 Dart 源码核对，并修复 `_CornerBadge` 内边距（`7x2.5`）与圆角（`8px`）。已通过 Zeron MCP（`glow-air`）实际发起 `nsh test` 与真实导入的 `flutter test`，当前被两个运行时阻塞（并发 `.nsh/rust/.describe.lock` 锁、以及 `cnativeapi-0.6.3` native hook 编译）。

## 实测与验收证据

- OpenSpec / 源码核对：
  - `vendor/ptilo` 分支确认：`venire` @ `27bc6bf9c`（`2026-12-26 13:16:31 +0800`）
  - 目标源码：`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart`（`2026-12-17 a0484d638`）
  - 模型定义：`bridges/ptilo_bridge/lib/src/ptilo_content_models.dart:534`（`PtiloSpotlightArticle`）
  - 已修复 1 处真实源码偏差（`_CornerBadge`，`ptilo_feed_cards.dart:861-864`）：`paddingHorizontal` `8->7`、`paddingVertical` `3->2.5`、`borderRadius` `999->8`
- `nsh test`（通过 Zeron MCP `run_command`）：
  - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test ./TagArticleCardsShowcase.test.tsx`（cwd: `nsh/workbench`）
  - 结果：`venire-ptilo-native` 编译成功（1.4s），随后输出 `→ waiting for another nsh using .nsh/rust/.describe.lock` 并在 300s 超时（未强杀其他会话进程）。
- `flutter test`（通过 Zeron MCP `run_command`）：
  - 真实导入 `package:ptilo_flutter/features/discover/ptilo_feed_cards.dart`、`PtiloSpotlightArticle` 与 `VenireTheme.build(preset: VenirePalettePreset.ptiloSage)`
  - 结果：在 `cnativeapi-0.6.3` native hook 编译 `libcnativeapi.dylib` 阶段超过 180s 未完成，未生成 `ptilo_tag_article_real_{dark,light}.png`。临时文件 `_tmp_ptilo_tag_article_real_baseline_test.dart` 已清理。
- 4-Panel Parity / Motion Filmstrip：待锁释放与 `cnativeapi` hook 预热后补采。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`
- `backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待并发 `nsh` 释放 `.nsh/rust/.describe.lock` 后重跑 `TagArticleCardsShowcase.test.tsx` 刷新截图
- [ ] 在 `cnativeapi` hook 已缓存或跳过无关 hook 的环境下重跑真实导入 Flutter 基线采集，再用 `compare_parity.py` 验证 `Match(<=12px) >= 95%` 后将 `NSH-7` 标为 `Done`
