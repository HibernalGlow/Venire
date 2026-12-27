# 作品流真实画幅与布局模式一致性

## 1. 宽高数据链路

- [x] 1.1 `ptilo_browse_history` 增加宽高列，详情/阅读写入路径持久化真实宽高；`quick_review_history::page` 返回宽高。
  - 验证：`cargo test -p ptilo-engine browse_history_`（2 passed）
- [x] 1.2 历史批次缺失宽高时不写死 `900×1200`：卡片按首帧 intrinsic size 回填并按作品键缓存，未知项保持中性占位。
  - 验证：`flutter test test/ptilo_feed_aspect_test.dart`（3 passed）
- [x] 1.3 `PtiloIllustSummary.fromJson` 与外站映射保留 `0`/未知语义，移除 `900×1200`、`1000×1000` 默认写入。
  - 验证：`flutter analyze bridges/ptilo_bridge/lib/src/ptilo_content_models.dart`
  - Unknown：外站来源是否在返回体中提供宽高需逐站点确认。

## 2. 卡片 intrinsic size 与缓存

- [x] 2.1 瀑布流卡片在元数据缺失时监听图片 intrinsic size，按作品键缓存并触发局部重排；占位高度中性化。
  - 验证：`flutter test test/ptilo_feed_aspect_test.dart`（3 passed）
- [x] 2.2 `computePtiloAspectRatioOrNull` 让未知瀑布流返回 null 交给卡片回填；保留原版 `0.60~1.25` 阻尼算法与显式画框模式。
  - 验证：`flutter test test/ptilo_feed_aspect_test.dart`
  - Needs Verification：重排导致的滚动位置稳定性需真机/桌面手测。

## 3. 布局模式容器语义

- [x] 3.1 快速回顾单击布局只在瀑布流/信息流间切换；等高网格仅从布局选项显式进入并改用 `SliverGrid`；旧 `grid` 回落瀑布流；瀑布流分支移除强制 `square`。
  - 验证：`flutter analyze lib/features/quick_review/ptilo_quick_review_page.dart`；比例测试覆盖卡片高度。
- [x] 3.2 留存、稍后再看、收藏库、R18、个人资料弹层的旧 `grid` 统一归一为瀑布流；瀑布流分支不再强制 `square`。
  - 验证：`flutter analyze lib/features/library lib/features/dialogs/ptilo_extra_pages_and_panes.dart`
- [x] 3.3 搜索（Pixiv/外站）、推荐、发现子频道统一使用归一化布局；`stream` 走信息流，其余走变高瀑布流，不再把 `portrait` 强塞进瀑布流容器。
  - 验证：`flutter analyze lib/features/search lib/features/discover`
- [x] 3.4 本地热度榜在瀑布流模式下改用变高容器；推荐批次的等高模式使用与卡片一致的固定比例。
  - 验证：`flutter analyze lib/features/discover/ptilo_local_ranking_board.dart lib/features/discover/ptilo_recommendation_batch_detail.dart`
- [x] 3.5 following 列数改用 `resolvePtiloWaterfallColumns`，与其他页面共享 `cards.cardMinWidthDp` 与间距。
  - 验证：`flutter analyze lib/features/library/ptilo_following_view.dart`

## 4. Prisma 作品流

- [x] 4.1 画师页 masonry 使用 `MediaWork.aspectRatio` 真实值；grid 格子比例与卡片比例一致，stream 不再硬编码 `1.35` 压扁所有作品。
  - 验证：`flutter analyze flutter/modules/module_prisma/lib/src/creator_ui/creator_profile_page.dart`
- [x] 4.2 作品搜索网格移除“固定 `0.76` 格子 + 卡片 `1:1`”错配，统一为真实等高 `1:1` 网格。
  - 验证：`flutter analyze flutter/modules/module_prisma/lib/src/creator_ui/creator_list_work_search.dart`

## 5. 验证与证据

- [x] 5.1 比例测试覆盖至少三种画幅，断言瀑布流卡片高度不同；等高网格断言高度相同且标签为“等高网格”。
  - 验证：`flutter test test/ptilo_feed_aspect_test.dart`（3 passed）
- [ ] 5.2 采集快速回顾、关注、搜索、榜单、Prisma 画师页的原版/Venire 成对真实截图并落到 `docs/parity/screenshots/`。
  - 验证：截图文件非空且成对；`openspec/ids.yaml` 证据路径更新。
- [x] 5.3 运行 `openspec validate fix-ptilo-feed-layout-fidelity --strict` 与 `openspec validate --specs --strict`。
  - 验证：两条命令均通过。
- [x] 5.4 更新 `openspec/ids.yaml` 新增 `ptilo-feed-layout` 条目，状态按实际证据标注 `source-inferred` / `verified`。
  - 验证：Requirement 标题与 `specs/ptilo-feed-layout/spec.md` 逐字一致。
- [x] 5.5 按 ADR-0006 报告 Rust、桥接、Flutter UI 三层结果；未复跑项显式列为 Unknown，不得声称 1:1 完成。
  - 验证：变更归档前检查门禁报告。
