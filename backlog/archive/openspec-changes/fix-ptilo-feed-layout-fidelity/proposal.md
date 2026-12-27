# 作品流真实画幅与布局模式一致性

## Why

快速回顾的“瀑布流”在缺少宽高元数据时被统一填成 `900×1200`，历史来源甚至不存宽高，导致所有卡片同高，视觉上退化成等高网格；同时快速回顾仍保留单击即进入的 `grid` 分支并强制 `1:1`。同类问题遍布留存、稍后再看、搜索、榜单、推荐批次与 Prisma 画师页：固定比例格子、容器与内容两套比例、瀑布流容器里塞定比卡片，使“瀑布流/信息流”名不副实。

## What Changes

- **BUGFIX / BEHAVIOR / VISUAL**：作品卡片在瀑布流模式下按真实画幅决定高度；未知宽高不再用单一固定比例冒充，改为在图片解码后按 intrinsic size 回填并按作品键缓存。
- 补齐历史与外部来源的宽高链路：`ptilo_browse_history` 持久化宽高，快速回顾历史批次、外站映射与 DTO 不再把缺失值统一写成 `900×1200` / `1000×1000`。
- 统一布局模式语义：`masonry` 使用变高瀑布流；`grid` 使用真正的等高网格容器并显式标注“等高网格”；`stream` 使用单列信息流。任何模式 SHALL NOT 用另一个模式的容器伪装。
- 快速回顾：布局按钮单击只在“瀑布流/信息流”间切换，不再把用户带进网格；`grid` 仍可在布局选项中显式选择，但走独立等高网格实现；旧的持久化 `grid` 不再劫持瀑布流。
- 显式画框模式（1:1 / 3:4 / 4:3）保留为用户的卡片模板；仅在用户明确选择时允许所有卡片等高。
- 修复榜单、推荐批次、Prisma 画师页等“容器固定比例 + 内容另一套比例”的错配；补齐真实画幅的 widget 比例测试与成对截图证据。

## Capabilities

### New Capabilities

- `ptilo-feed-layout`：作品瀑布流、等高网格与信息流的画幅来源、容器语义与快速回顾布局一致性契约。

### Modified Capabilities

无。受影响稳定 ID：`openspec/ids.yaml` 当前没有作品流布局条目；本变更以新增 capability 的 Requirement 标题作为后续稳定 ID 锚点。

## Impact

涉及 `vendor/ptilo/rust`（history 宽高持久化与召回候选）、`bridges/ptilo_bridge`（摘要 DTO 不再伪造默认尺寸）、`vendor/ptilo/flutter`（快速回顾、留存/稍后再看、搜索、榜单、推荐批次、详情相关作品）、`flutter/modules/module_prisma`（画师页作品网格）与 `flutter/packages/venire_design_system`（共享瀑布流/网格适配器）。范围外（out of scope）：不改变原版 CMP 的 `0.60~1.25` 阻尼算法、不改卡片叠层/圆角/动效、不重做社交信息流的分组排版、不批量生成其他 capability、不一次性改写迁移账本。
