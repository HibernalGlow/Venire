# Design

## Context

Venire 聚合宿主通过 `flutter/packages/venire_design_system` 为 Rossi、Ptilo 与共享壳层提供统一 UI 原语，并由仓库根 `venire.DESIGN` 作为唯一视觉真源。本变更将 `docs/design/gpo-yoin-pilipaw-design-language.md` 中提炼的四套高价值交互与视觉原语沉淀为设计系统级契约与组件方案，避免各业务模块重复造轮子或产生平行设计系统。

## Goals / Non-Goals

**Goals:**
- 以非破坏性、不触碰 `venire.DESIGN` `locked` 路径的方式，将四套原语纳入根视觉契约（`0.1.0` → `0.2.0`）与 `openspec/ids.yaml`。
- 明确手机触控态与平板/桌面键鼠态的分轨行为，确保浮空底栏与 BottomSheet 不污染桌面端体验。
- 为后续在 `venire_design_system`、`venire_workspace_bubbles`、Rossi 与 Ptilo 中的分阶段编码落地提供可验证的契约边界。

**Non-Goals:**
- 不修改 `venire.DESIGN` 中任何 `locked` 路径（基础圆角表、临界阻尼弹簧参数、既有动效角色时长、基础字体尺度与主 seed）。
- 不在本变更中重写现有业务页面或替换 `venire_floating_navigation` 主导航壳。
- 不引入任何带过冲的弹性曲线或 Liquid Glass 材质。

## Decisions

1. **独立触感积木底栏（`component.design_system.tactile_dock_cluster`）**  
   - 视觉与状态绑定 `components.tactile_dock_cluster` 与 `patterns.unboxed_tactile_cluster`。
   - 手机 Compact 端由独立形状控件直接贴邻成组，不包统一外框胶囊；平板横屏与桌面端自动切入左侧 Rail/Sidebar 底部槽位，避免遮挡阅读或画廊内容。

2. **桌面端原生手感套件（`component.design_system.desktop_feel`）**  
   - 视觉与状态绑定 `components.desktop_interaction_layer`、`tokens.desktop_feel` 与 `patterns.desktop_instant_feel`。
   - 通过独立 `DesktopStateLayer` / `ShapedStateLayer` 替代 Material Ripple，保持零悬停回弹；弹出层全部走锚点浮层或紧凑右键菜单；动态主题种子在桌面端单帧直切以消除整窗插值重绘抖动。

3. **隐喻可视化粗分段滑块 + 非模态侧边抽屉（`component.design_system.metaphor_slider_and_side_drawer`）**  
   - 视觉与状态绑定 `components.metaphor_segmented_slider`、`components.non_modal_side_drawer` 与 `patterns.non_modal_in_place_adjustment`。
   - 隐喻可视化区做成可插槽扩展（点阵图、残影多边形、页框示意等），底部 Connected Group 强制保留 Glyph 图标以满足 Venire 一致性规范；横屏/桌面抽屉采用视口左移退让而非全屏暗幕。

4. **实体语义形状与封面取色 Bento 卡片（`component.design_system.entity_shapes_and_tinted_bento`）**  
   - 视觉与状态绑定 `tokens.entity_shapes`、`tokens.surface_tint`、`components.cover_tinted_bento_card` 与 `patterns.entity_semantic_shapes`。
   - 统一在 `expressive_shapes.dart` 与 `venire_color_scheme_adapter.dart` 层提供语义映射与对比度护栏，业务模块只消费语义角色而不手算色值或裸路径。

## Risks / Trade-offs

- **形状插值与零过冲红线冲突** → 所有形态切换继续强制使用 `venire.DESIGN` 既有临界阻尼弹簧（`overshoot: false`），并在组件测试中覆盖极端进度边界。
- **桌面端动态取色对比度漂移** → 在 `tokens.surface_tint` 明确暗色冷静容器降档规则与 WCAG 对比度下限，并补足深浅双主题单测。
- **跨包边界污染** → 所有新原语先落在 `flutter/packages/venire_design_system`（气泡适配落在 `venire_workspace_bubbles`），严禁 `modules/*` 横向 import。
