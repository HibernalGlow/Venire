# ADR-0005：独立公共 UI 包、复用 Fushi MD3E 主题形状系统与交互协同

- **状态**：已采纳（2026-12-03）

## 决策

1. **提取/直接复用 Fushi 的 Material 3 Expressive 主题、颜色与形状系统**：
   - 在 `flutter/packages/venire_design_system` 中直接提取或复用 `vendor/fushi` 的 **MD3E 主题、动态取色/色板与 Expressive 形状系统**（其在 Flutter 生态中完成度高），与 Rossi 的 `material_new_shapes` / `material_3_expressive` 统一收口。
   - **严格视觉禁令**：提取时必须剥离 Fushi 中的 `liquid_glass_widgets` 与 `cupertino_ui` 样式，全应用统一纯 Material 3 Expressive 视觉语言与弹簧物理动效，且禁止悬停弹跳位移。
2. **跨项目交互全部抽成 `flutter/packages/` 独立包**（严禁从具体 `modules/*` 内部路径反向调用）：
   - `venire_swimlane`：抽自 Rossi（已落地纯 Dart 几何/驻留与 `elasticLaneId` 泛化），后续补齐输入路由与容器 Widget。
   - `venire_workspace_bubbles`：抽自 Ptilo（圆形画师气泡 + 方形阅读进度气泡、逐级回退栈、`IndexedStack` 保活不重载），反哺 Rossi/Fushi/Prisma。
   - `venire_bento_detail`：抽自 Ptilo（零外层滚动多列 Bento、超长/超宽留白回收、居中轮播 + 缩略图条、多源评论弹幕）。
   - `venire_quick_review`：抽自 Ptilo（`StackReviewEngine` 三态空间动画、下拉隐藏/上滑显示顶栏），先服务 Ptilo/Prisma；**在 Rossi 内的具体入口暂搁置**。
   - `venire_gesture_engine`：Rust 侧 `core/venire_gesture_core`（`$1 Unistroke`）+ `core/operation_binding_core`（JSON v2）配合 Flutter 录制与手势捕获层。
3. **桌面端「全局气泡 × 多泳道」协同**：
   - 最左侧导航轨承载**跨模块全局常驻气泡**（桌面/平板嵌入左侧栏，支持悬浮/集成切换），右侧主视口为 `venire_swimlane` 多泳道条带，点击左侧任意气泡即切回对应保活上下文。
4. **键位与手势冲突裁决**：
   - 桌面端**右键短按透传右键菜单，拖动超阈值触发 `$1 Unistroke` 单笔手势**，作为一类标准触发器统一纳入 `operation_binding_core` JSON v2（区分全局与阅读器双上下文）。
