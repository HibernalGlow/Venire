# ADR-0009：三形态可切换侧栏（融合 Fushi Expressive 侧栏）与物理弹簧动效引擎

- **状态**：已采纳
- **日期**：2026-12-03
- **关联决策**：[ADR-0005](./0005-shared-ui-packages-and-fushi-md3e.md)、[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0008](./0008-pluggable-design-system-themes.md)

## 背景与动机
1. 仅还原静态布局与配色远不足以达到与原版 Ptilo 一致的交互质感，必须将物理弹簧动效（空间位移、圆角形变、按压反馈、手势速度承接）完整迁移并进一步优化。
2. [Fushi](https://github.com/hajisensai/Fushi) 的 Material 3 Expressive（`material_ui`）桌面侧栏与移动端底栏在视觉分组、呼吸感与手势反馈上表现优秀。用户明确希望参考 Fushi 的侧栏与底栏设计，并与原版 Ptilo 已有的两种侧栏形态并存为**三种可热切换形态**（而非强行二选一）。

## 决策内容
### 1. 桌面/平板侧栏三形态热切换（`PtiloSidebarStyle`）
- **`fushiExpressiveRail`（新增第 3 形态，参考 Fushi MD3E 侧栏）**：
  - 采用 Fushi 风格的通透表面分层 + 清晰语义分组标题（主浏览 / 个人库 / 工具与气泡）+ 独立圆角药丸激活指示器（弹簧滑移 + 形状圆角形变）+ 折叠/展开物理弹簧宽度过渡，底部原生嵌入 `SidebarWorkspaceBubbles`。
- **`floatingIslands`（原版 Ptilo 双独立悬浮岛）**：保留上下两座 `24dp` 悬浮岛与中间透明悬浮感。
- **`classicRail`（原版 Ptilo 经典通栏左侧轨）**：保留传统通栏左侧导航轨。
- 支持一键点击顶栏样式切换按钮或长按/右键折叠按钮在三形态间无缝热切换，且切换时保持所有 Tab 与气泡工作区内存保活不丢失状态。

### 2. 移动端底栏融合 Fushi MD3E 风格
- 采用温和鼠尾草绿悬浮药丸底栏，选中项带物理弹簧展开胶囊 + 图标平滑切换，保护顶部状态栏并严守底栏高度占比 `< 12%`。

### 3. 完整物理弹簧动效引擎（`venire_design_system`）
- 基于 Flutter `SpringDescription` + `SpringSimulation` 落地统一 `VenireSpringCurve` 与预设规格：
  - `standardSpatial`（`stiffness: 380, dampingRatio: 0.85`）：侧栏展开/收起、便当分栏与常规空间位移动效；
  - `fastSpatial`（`stiffness: 620, dampingRatio: 0.82`）：导航选中胶囊形变、底栏药丸展开与气泡切换；
  - `snappyPress`（`stiffness: 780, dampingRatio: 0.88`）：卡片按压微缩回弹（`VenireExpressiveTap`）；
  - `sheetSettle`（`stiffness: 420, dampingRatio: 0.86`）：`StackReviewEngine` 快速回顾松手由真实 `SpringSimulation` 承接手势初速度定格。
- 严格遵守零悬停弹跳原则：鼠标悬停只做柔和 tonal 态过渡，不触发任何缩放弹跳。
- 主视图采用 `IndexedStack` 保持已打开 Tab 与工作区内存保活，切页叠加轻量淡入位移动效。

## 验收标准
- `module_ptilo` 自动化测试覆盖三形态侧栏热切换、展开/收起零溢出、Tab 保活状态不丢失、`StackReviewEngine` 真实弹簧松手回弹与三形态 Golden 截图回归。
