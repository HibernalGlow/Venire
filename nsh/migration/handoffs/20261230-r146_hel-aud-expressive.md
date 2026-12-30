# V29-R146-HEL-AUD-EXPRESSIVE：`ExpressiveShowcase.tsx` 只读审计

- **审计对象**：`nsh/workbench/ExpressiveShowcase.tsx`（重点审计前 300 行，并附注 300 行后显著风险）
- **约束核对**：未改源码、未动 `App.tsx`/`vendor/`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`、未写 `done_queue.jsonl`。

## 1. 硬编码 hex/RGB 颜色与建议主题 token

- **前 300 行**：**无硬编码 hex/RGB**。全部色彩均经 `theme().colors`（`surface`、`onSurface`、`onSurfaceVariant`、`surfaceContainer`、`surfaceContainerHigh`、`primary`、`primaryContainer`、`onPrimaryContainer`、`outlineVariant`）与语义色名（`secondaryContainer`/`tertiaryContainer` 及对应 `on*`）读取。
- **300 行后附注（Section 7 Bento 演示）**：
  - 封面取色种子（fixture）：`#FF4FA3`（`hotSeed`）、`#FF9ED2`（`guardDarkCalmContainer` 入参）、`#4A7CFF`（`rankHero`）、`#E86A33`（`rankSubCard`）→ 建议收口为 `DEMO_COVER_SEEDS` 常量并标注测试数据用途。
  - 占位封面底色与文字：`#2C4C9B`、`#B34B1E`、`#9E2A64` 及 3 处 `#FFFFFF` → 若需零硬编码，建议改用 `c.primaryContainer`/`c.tertiaryContainer`/`c.secondaryContainer` 搭配 `c.on*Container`（或 `c.onPrimary`）。

## 2. 硬编码中英文文案与建议 `nsh-i18n` key

全文件暂未接入 `nsh-i18n`，建议命名空间统一为 `showcase.expressive.*`（因属独立展示台，按需迁移即可）：

| 区域 | 硬编码文案示例 | 建议 `nsh-i18n` key |
| --- | --- | --- |
| 导航枚举 | `推荐`/`发现`/`搜索`/`我的` | `showcase.expressive.dock.{recommend,discover,search,me}` |
| 实体枚举 | `专辑`/`创作者`/`活跃`/`收藏池`/`荣誉`/`清除` | `showcase.expressive.entity.{album,creator,active,pool,honor,clear}` |
| Header | `Venire M3 Expressive`、`nsh-m3 0.3.3 复用 + 缺失表现力薄适配 · ζ=...` | `showcase.expressive.header.{title,subtitle}` |
| 顶部控制条 | `外观:`/`主题:`/`AMOLED:`/`动效:`/`全局形状:`/`预设:`/`on`/`off` | `showcase.expressive.ctrl.{appearance,preset,amoled,motionTier,morph,heroPreset}`、`common.{on,off}` |
| 第 1–2 节 | 标题、`形状按钮操作`、`clicks:`、`切换色调方圆徽标`、`active`/`idle` | `showcase.expressive.sec1.title`、`sec2.{title,shapedActionA11y,clicks,tonalBadgeA11y,active,idle}` |
| 第 3 节 | 标题、`checked:`、`person/group/channel/forum/saved` | `showcase.expressive.sec3.{title,checked,kind.*}` |
| 第 4 节 | 标题、`系统动态配色`/`临界阻尼弹簧（零过冲）`/`周期形状轮换`/`Energy Shader（后续批次）` 及描述 | `showcase.expressive.sec4.{title,items.<id>.{title,desc}}` |
| 第 5–6 节 | 标题、`label:`/`collapsed:`、`Standard`/`Connected`/`Wavy`、`M3E Shape Loader`/`M3E Wavy Progress` | `showcase.expressive.sec5.{title,labelMode,collapsed}`、`sec6.{title,group.*,loaderA11y,progressA11y}` |
| 300+ 行（7–8 节） | Bento 文案、`HERO COVER`/`SUB #2`/`FEED COVER`/`SELECTED`、`已赞`/`点赞`/`收藏`、`回到主页`/`点赞作品`/`收藏作品`、`滑动切换收藏状态`/`点击或滑动切换` | `showcase.expressive.sec7.*`、`showcase.expressive.sec8.*` |

## 3. 平行手搓 M3 组件风险与 `nsh-m3 0.3.3` 复用

- **正向复用**：已直接复用 `nsh-m3@0.3.3` 的 `Icon`、`ButtonGroup`/`ButtonGroupItem`、`LoadingIndicator`、`LinearProgressIndicator` 及 `nsh-m3/icons/rounded`；自定义表现力组件均走 `../packages/venire-ui/src/components/expressive` 薄适配。
- **风险与改进点**：
  1. **中风险（芯片样式）**：`chipStyle`/`chipTextStyle` + `nsh/base` `Button` 手搓了 `borderRadius: 999` 描边胶囊开关；虽限于 showcase，但若业务页拟复用，应优先评估 `nsh-m3` 原生 Chip/FilterChip，避免平行造轮子。
  2. **低风险（卡片容器）**：`sectionCardStyle` 手搓 `borderRadius: 20` 描边容器，作布局分隔可接受，不应扩散为通用 M3 Card 模板。
  3. **待下游核查（300+ 行）**：`VENIRE_SHAPE_TOKENS` 为未使用导入，可顺手清理；Section 7/8 在 IIFE 渲染闭包内调用 `signal(...)`（`heroLiked`/`feedSelected`/`swipeActive`/`dialAction`），重渲染有重置风险，建议上提至 `ShowcaseContent` 顶层。

## 4. 最小单测覆盖建议

1. **状态循环与主题派生**：断言 `PRESET_CYCLE`、`VENIRE_MOTION_TIER_ORDER`、`VENIRE_DOCK_LABEL_MODES` 周期切换无越界；断言 `resolveVenireMotionSpec("navTab", tier, reduced)` 在 `off`/`rich` 档位下 `enableSpatialTransform`/`durationMs` 符合预期。
2. **核心交互回归（基于现有 `testID`）**：依次触发 `btn-appearance`、`btn-amoled`、`btn-motion-tier`、`btn-morph`、`btn-shaped-action`、`btn-avatar-checked`、`btn-dock-collapse`，校验 `status-summary`、`motion-spec-summary`、`shaped-action-count`、`dock-selected-summary` 同步更新。
3. **无障碍与对比度护栏**：校验 `btn-shaped-action`、`btn-tonal-badge`、`LoadingIndicator`、`LinearProgressIndicator`、`swipe-capsule-demo` 均提供非空 `accessibilityLabel`；对 4 套 `preset` × 亮/暗模式断言 `contrastRatio` 满足阈值（正文 `>= 4.5:1`）。
