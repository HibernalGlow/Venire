## Context

作品流的高度目前由三层默认值决定：Rust mapper、bridge DTO 与 Flutter Artwork 都把缺失宽高写成固定值，瀑布流引擎只拿到恒定输入；历史来源的 SQL 甚至没有宽高列。快速回顾另有独立 `presentation` 状态，单击布局按钮会从瀑布流切到强制 `1:1` 的 `grid`。视觉依据为仓库根 `venire.DESIGN` 的 `components.artist_workspace` 与 `tokens.radius.card`；本次不修改任何 `locked` 路径。

## Goals / Non-Goals

- 目标：真实画幅优先；未知尺寸不塌缩成统一格子；布局模式名与容器实现一致；快速回顾不再意外退化成网格。
- 非目标：不改变 Ptilo 原版瀑布流阻尼算法与卡片视觉；不重做信息流社交排版；不新增第二套设计系统。

## Decisions

### D1 真实画幅优先级

瀑布流卡片高度 SHALL 来自：作品元数据宽高 → 图片 intrinsic size → 来源可用比例线索。渲染层不得再用 `900×1200`、`1000×1000` 或单一 `0.85` 作为所有作品的最终比例。缺失时按未知处理，卡片先以中性占位高度渲染，`ImageStreamListener` 拿到 intrinsic size 后按作品键缓存并触发重排。

### D2 容器语义单一化

- `masonry`：`SliverMasonryGrid` + 变高卡片。
- `grid`：`SliverGrid` + 明确等高的 `childAspectRatio` 或 `mainAxisExtent`，卡片内容比例与格子比例一致。
- `stream`：单列/社交信息流。
- 禁止“瀑布流容器 + 每张卡同一个比例”或“等高格子 + 每张卡按原画幅溢出”的混搭。

### D3 快速回顾布局

布局按钮单击只切换 `masonry ↔ social`；`grid` 仅在布局选项中显式选择，并进入真正的等高网格。旧持久化 `quickReview.presentation=grid` 回落为 `masonry`；`quickReview.layout=grid` 仅作为旧值兼容，不再覆盖已保存的瀑布流选择。瀑布流分支不得因 `cardAspectMode == masonry` 而强制 `square`。

### D4 历史与外部来源

`ptilo_browse_history` 增加宽高列并在详情/阅读写入时落库；`quick_review_history::page` 返回宽高。无法回填的历史行在批次启动时按缺失 ID 批量拉 `illustration.detail`，失败则标记未知，不得写死默认比例。外站映射与 `PtiloIllustSummary.fromJson` 保留 `0`/空值语义，由渲染层统一解析 intrinsic size。

### D5 显式画框模式例外

用户选择 `1:1`、`3:4`、`4:3` 时，所有卡片等高是预期行为；此时 UI 标签与布局模式 SHALL 明确表达“等高画框”，不得仍宣称“原比例瀑布流”。原版 `0.60~1.25` 阻尼算法保持不变，只修正其输入。

## Risks / Trade-offs

- 图片解码后重排可能造成滚动位置跳动；用占位比例 + 稳定键 + 缓存首帧避免重复重排。
- 历史宽高列需要数据库迁移与旧数据回填；旧行缺失时可能短暂使用中性占位，需接受首屏轻微再排版。
- 移除快速回顾的单击网格入口会改变现有交互；旧用户仍可通过布局选项选择网格，避免功能删除。
- Prisma 与 Ptilo 的卡片组件不同，需分别补比例测试，不能只改共享包。

## Migration

先落真实画幅与容器语义，再切快速回顾入口，最后补 Prisma 与截图证据。每个模块独立提交，按 ADR-0006 三层门禁验证；未实际复跑 golden/截图前不得标记 `verified`。
