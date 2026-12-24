# Tasks

## 1. 视觉契约与规格注册

- [x] 1.1 完成 `venire.DESIGN` 非 `locked` 增量扩展（`0.1.0` → `0.2.0`），新增 5 个组件契约、4 个交互模式与 3 组非锁定 token，并在 `openspec/ids.yaml` 注册 4 个稳定 ID（`status: unknown`）
  - 验证：`git diff venire.DESIGN openspec/ids.yaml` 人工核对无 `locked` 路径改动、无 `ops/proposed_changes/history` 字段，且 `requirement` 与 `spec.md` 逐字一致

## 2. 桌面端原生手感套件（`component.design_system.desktop_feel`）

- [x] 2.1 在 `flutter/packages/venire_design_system` 实现 `VenireDesktopStateLayer`（支持外扩不裁剪文字）、零 Ripple 作用域、8dp 常驻胶囊滚动条样式与桌面端动态种子单帧直切策略
  - 验证：`dart analyze lib/src/desktop/ test/desktop_feel_test.dart`（0 error/warning）与 `flutter test --no-pub test/desktop_feel_test.dart`（全部通过）
  - 状态：已实现并通过组件测试与 Paseo CLI 深浅双主题截图验收
- [x] 2.2 提供 `VenireAnchoredPopover` 与紧凑右键菜单适配层，确保桌面端不触发 BottomSheet 且支持边缘自动翻转
  - 验证：`dart analyze lib/src/desktop/ test/anchored_popover_test.dart`（0 error/warning）与 `flutter test --no-pub test/anchored_popover_test.dart`（全部通过）
  - 状态：已实现并通过组件测试与 Paseo CLI 深浅双主题截图验收

## 3. 独立触感浮空积木底栏（`component.design_system.tactile_dock_cluster`）

- [x] 3.1 在 `flutter/packages/venire_design_system` 实现 `VenireTactileDockCluster`，支持手机 Compact 端 3–4 枚独立几何零件与平板/桌面端侧栏收拢槽位
  - 验证：`dart analyze lib/src/ui/venire_tactile_dock_cluster.dart test/tactile_dock_cluster_test.dart` 与 `flutter test --no-pub test/tactile_dock_cluster_test.dart test/tactile_dock_cluster_visual_verify_test.dart`（4/4 单测 + 2/2 双主题截图全部通过）
  - 状态：已实现并通过跨断点组件测试与 Paseo CLI 深浅双主题截图验收

## 4. 隐喻可视化粗分段滑块与非模态侧边抽屉（`component.design_system.metaphor_slider_and_side_drawer`）

- [x] 4.1 实现 `VenireMetaphorSegmentedSlider`（大字号数值 + 隐喻可视化插槽 + 粗分段 Detent 滑块 + 底部带 Glyph 图标 Connected Group）
  - 验证：`dart analyze lib/src/ui/venire_metaphor_segmented_slider.dart test/metaphor_segmented_slider_test.dart` 与 `flutter test --no-pub test/metaphor_segmented_slider_test.dart`（3/3 通过，覆盖点阵/形变残影、键盘方向键与无障碍语义）
  - 状态：已实现并通过组件测试与 Paseo CLI 深浅双主题截图验收
- [x] 4.2 实现 `VenireNonModalSideDrawer`（右侧抽屉滑入 + 左侧主画面温和退让，无全屏黑幕）
  - 验证：`dart analyze lib/src/ui/venire_non_modal_side_drawer.dart test/non_modal_side_drawer_test.dart` 与 `flutter test --no-pub test/non_modal_side_drawer_test.dart test/metaphor_slider_and_side_drawer_visual_verify_test.dart`（2/2 单测 + 2/2 双主题截图全部通过）
  - 状态：已实现并通过横屏/桌面布局测试与 Paseo CLI 深浅双主题截图验收

## 5. 实体语义形状与封面取色 Bento 卡片（`component.design_system.entity_shapes_and_tinted_bento`）

- [x] 5.1 在 `expressive_shapes.dart` 补齐 `VenireEntityShape` 语义映射（`Bun` / `Circle` / `Triangle` / `Ghostish` / `Cookie12` / `Cookie9`）并在 `venire_surface_tint.dart` 落地 `tokens.surface_tint` 染色与暗色冷静容器护栏
  - 验证：`dart analyze lib/src/expressive_shapes.dart lib/src/ui/venire_surface_tint.dart test/entity_shapes_and_surface_tint_test.dart` 与 `flutter test --no-pub test/entity_shapes_and_surface_tint_test.dart`（3/3 通过，含深浅双模式 WCAG AA 4.5 / 3.0 对比度与 T45→T26 冷静容器护栏断言）
  - 状态：已实现并通过对比度与护栏单元测试
- [x] 5.2 实现 `VenireCoverTintedBentoCard`（封面取色底板 + `Cookie12` 荣誉/名次印章 + 底部带 Glyph 图标 Connected 互动条）
  - 验证：`dart analyze lib/src/ui/venire_cover_tinted_bento_card.dart test/cover_tinted_bento_card_test.dart` 与 `flutter test --no-pub test/cover_tinted_bento_card_test.dart test/entity_shapes_and_tinted_bento_visual_verify_test.dart`（2/2 单测 + 2/2 双主题截图全部通过）
  - 状态：已实现并通过组件测试与 Paseo CLI 深浅双主题截图验收

## 6. 视觉门禁与证据回填

- [x] 6.1 产出桌面端与移动端成对真实渲染截图（4 组 8 张深/浅双色 PNG，全部经目视像素验收），按 `AGENTS.md 8.6` 核对 `venire.DESIGN` 并更新 `openspec/ids.yaml` 全部 4 个稳定 ID 为 `verified` 与证据路径
  - 验证：4 组 8 张成对截图非空且全部目视通过，27/27 全量组件回归测试通过
  - 状态：已完成验收与证据回填
