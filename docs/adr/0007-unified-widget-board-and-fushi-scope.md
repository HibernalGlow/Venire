# ADR-0007：统一小组件体系（`venire_widget_board`）与 Fushi 复用边界修订

- **状态**：已采纳（2026-12-03）
- **修订说明**：补充统一小组件网格体系决策，并明确修订 `ADR-0004` 中 Fushi 的集成边界。

## 决策

### 1. 统一小组件体系（`flutter/packages/venire_widget_board`）
- **不采用 Fushi 首页仪表板**（其为耦合在 `AppModel` 上的固定页面，非通用可编排网格），也不从零重造第三套体系。
- **底座复用 Rossi**：直接抽离 Rossi 已验证的纯 Dart `WorkspaceBoardLayout`（面板/卡片增删改查、跨面板搬运、显隐、折叠、跨度缩放与容错 JSON 持久化）与 `WorkspaceGridBand`（4/8/12 列 MD3 栅格、`minimumWidth` 自动升列、二维贪心打包）。
- **契约融合 Ptilo**：将 Ptilo `PtiloWidgetContract.kt` 与 `PtiloWidgetPacking.kt` 的核心表达并入统一契约：
  - `WidgetSizeClass`（`compact` / `wide` / `medium` / `expanded`）四档内容响应式密度；
  - `supportedSpans` 合法尺寸白名单 + `availableSpansForColumns`（手机 2 列 / 平板桌面 4 列自动过滤）；
  - `WidgetAccentRole`（`primary` / `secondary` / `tertiary` / `neutral`）映射 `venire_design_system`；
  - 单调阅读序派生排布（`packWidgetSlots`）与拖拽落点计算（`resolveWidgetDragTargetIndex`）。
- **跨模块混排与独立分发**：聚合版支持在同一面板/泳道中混排 Rossi 与 Ptilo 的小组件；独立分发版（`rossi_standalone` / `ptilo_standalone`）仅注册各自模块的小组件。

### 2. Fushi 当前复用边界修订（覆盖 ADR-0004 第 2 条）
- **只复用、暂不改动**：当前阶段直接复用 Fushi 的独立底层能力包（小说/EPUB、音视频、P2P 同步）以及 MD3E 主题/颜色/形状参考，**不对 Fushi 自身源码做侵入式改造**。
- **不设独立 UI 与主入口**：`flutter/apps/unified` 不为 Fushi 开设独立的顶级导航入口或专属 UI 页面，顶级入口保持聚焦于 **Rossi** 与 **Ptilo**。
