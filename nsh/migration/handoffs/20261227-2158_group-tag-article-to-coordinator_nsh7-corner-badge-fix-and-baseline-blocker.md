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

已认领 `NSH-7`（状态保持 `In Progress`），完成 `PtiloSpotlightArticleCard.tsx` 与真实 Dart 源码（`ptilo_feed_tag_and_article_cards.dart`、`ptilo_feed_cards.dart` `_CornerBadge`、`ptilo_content_models.dart` `PtiloSpotlightArticle`）的逐行比对，并修复了分类角标内边距与圆角偏差。由于当前会话沙盒仅授权 `/Users/glow/Base/Code/Freya/Venire`，无法访问 Zeron CLI、`~/.pub-cache`、`/Volumes/BOX/rossi-target` 及 `nsh` 可执行文件，尚未重新执行真实导入 Flutter 基线截图、`nsh test` 与 4-Panel 对比。

## 实测与验收证据

- OpenSpec / 源码核对：
  - `vendor/ptilo` 分支确认：`venire` @ `27bc6bf9c`（`2026-12-26 13:16:31 +0800`）
  - 目标源码：`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart`（`2026-12-17 a0484d638`）
  - 模型定义：`bridges/ptilo_bridge/lib/src/ptilo_content_models.dart:534`（`PtiloSpotlightArticle`）
  - 已发现并修复 1 处真实源码偏差（`_CornerBadge`，`ptilo_feed_cards.dart:861-864`）：
    - `paddingHorizontal`: `8` -> `7`
    - `paddingVertical`: `3` -> `2.5`
    - `borderRadius`: `999` -> `8`
  - 已目视核对现有 NSH 暗色截图 `nsh/migration/screenshots/nsh_latest/ptilo_tag_article_dark.png`（`540x380 RGBA`），确认修复前角标确实呈胶囊圆角而非 8px 圆角矩形。
- 4-Panel Parity：待补（当前沙盒无 `~/.pub-cache` / Zeron CLI / `nsh` 权限，未伪造结果）
- Motion Keyframe Filmstrip：待补（现有 `ptilo_tag_article_motion_t*.png` 需随角标修复后与真实基线一并重采）
- 测试命令与结果：未执行 `flutter test` / `nsh test`（`ls: /Users/glow/.local/zeron-cli/zeron: Operation not permitted`、`ls: /Users/glow/.pub-cache: Operation not permitted`、`ls: /Volumes/BOX/rossi-target: Operation not permitted`、`/opt/homebrew/bin/nsh: No such file or directory`）

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`（对齐 `_CornerBadge` 的 `7x2.5` 内边距与 `8px` 圆角）
- `backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`（状态更新为 `In Progress` 并记录核对结果与阻塞原因）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 Zeron CLI / `~/.pub-cache` / `nsh` 权限的环境中，补采导入真实 `package:ptilo_flutter/features/discover/ptilo_feed_cards.dart` 与 `PtiloSpotlightArticle` 的 Flutter 2x 基线（暗色/亮色，加载 `PingFang SC` + `MaterialIcons-Regular.otf`）
- [ ] 重跑 `TagArticleCardsShowcase.test.tsx` 刷新 `nsh/migration/screenshots/nsh_latest/ptilo_tag_article_*.png`
- [ ] 使用 `python3 nsh/migration/tools/compare_parity.py` 生成 4-Panel 对比图，确认 `Match(<=12px) >= 95%` 后将 `NSH-7` 标为 `Done` 并更新 `ptilo_batch1_ledger.md`
