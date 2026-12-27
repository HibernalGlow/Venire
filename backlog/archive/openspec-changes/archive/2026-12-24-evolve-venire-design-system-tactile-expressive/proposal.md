# Proposal

## Why

Venire 聚合宿主（Rossi 漫画阅读器 / Ptilo 插画发现 / 共享气泡工作区）已具备 Material 3 Expressive 基础主题与超椭圆圆角能力，但在四个高频交互面上仍有明显演进空间：

1. **后台活动任务与气泡底栏**：手机端缺乏轻盈、免文字干扰的触感任务控制簇；平板与桌面端需要严格收拢进侧栏而不遮挡内容。
2. **桌面端键鼠手感**：当前仍混用移动端 Ripple 与 BottomSheet 习惯，缺少零延迟绘制态层、零悬停弹跳、常驻胶囊滚动条与锚点浮层规范。
3. **阅读器与设置页离散调参**：Rossi 阅读器与设置页在画质/倍速/双页间距/AI 强度等离散档位切换时，缺乏直观的隐喻可视化反馈、粗分段 Detent 滑块以及不遮挡画面的非模态右侧抽屉。
4. **内容辨识度与榜单层次**：缺少跨模块统一的实体语义多边形语法与封面取色 Bento 卡片，榜单与信息流卡片的层次和互动区收束感不足。

基于对 `p2o51`（`com.gpo.*`）旗下 Yoin 与《霹雳paw》的系统研究（见 `docs/design/gpo-yoin-pilipaw-design-language.md`），本变更在 `venire_design_system` 中落地上述四套可复用设计系统原语，并同步增量扩展仓库根视觉契约 `venire.DESIGN`。

## What Changes

- **变更分类**：`FEATURE` | `BEHAVIOR` | `VISUAL` | `ARCHITECTURE`
- **增量扩展 `venire.DESIGN`（`0.1.0` → `0.2.0`）**：在不触碰任何 `locked` 路径的前提下，新增 `tokens.desktop_feel`、`tokens.surface_tint`、`tokens.entity_shapes`、`components.tactile_dock_cluster`、`components.desktop_interaction_layer`、`components.metaphor_segmented_slider`、`components.non_modal_side_drawer`、`components.cover_tinted_bento_card` 与对应 `patterns.*`。
- **新增共享设计系统能力 `venire-design-system-tactile-expressive`**，注册 4 个框架无关稳定 ID（见 `openspec/ids.yaml`）：
  - `component.design_system.tactile_dock_cluster`：独立触感浮空积木底栏与跨端收拢
  - `component.design_system.desktop_feel`：桌面端原生交互手感与锚点浮层
  - `component.design_system.metaphor_slider_and_side_drawer`：隐喻可视化粗分段滑块与非模态侧边抽屉
  - `component.design_system.entity_shapes_and_tinted_bento`：实体语义形状体系与封面取色 Bento 卡片

## Capabilities

### New Capabilities
- `venire-design-system-tactile-expressive`：Venire 共享设计系统的触感积木底栏、桌面端原生手感、隐喻分段滑块与非模态侧边抽屉、以及实体语义形状与封面取色 Bento 卡片契约。

### Modified Capabilities
- None（严格遵守 `design-integration` 单一真源规则，仅对 `venire.DESIGN` 做非 `locked` 增量扩展，不修改既有 capability 行为）。

## Impact

- **受影响范围**：`venire.DESIGN`、`openspec/ids.yaml`、`flutter/packages/venire_design_system`、`flutter/packages/venire_workspace_bubbles`（后续接线），以及后续可选消费方（Rossi 阅读器/设置、Ptilo 榜单与卡片）。
- **Out of Scope**：
  - 不修改 `venire.DESIGN` 的任何 `locked` 路径（`tokens.color.seed`、`tokens.radius.*`、`tokens.motion.spring.*`、`tokens.motion.duration.*`、`tokens.motion.roles.*`、`tokens.type.*`）；
  - 不在本变更中批量生成其他模块的业务页面规格或迁移账本；
  - 不在本变更中强行改造全部既有 Ptilo / Rossi 业务页面（仅先在 `venire_design_system` 落地共享原语与演示/测试契约，业务接入按各自后续变更推进）；
  - 不引入弹簧过冲（继续遵守 `venire.DESIGN` 的临界阻尼零过冲红线）或 Apple Liquid Glass 效果。
