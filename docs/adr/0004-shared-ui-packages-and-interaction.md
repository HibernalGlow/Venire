# ADR-0004：独立公共交互包与桌面/移动 UI 协同规范

> 所属合集：[Venire 架构决策记录（ADR）索引](README.md) · v1.0 定稿  
> 适用仓库：`/Users/glow/Base/Code/Freya/Venire`

- **状态**：已采纳（Q7-A、Q8-搁置、Q9-A）
- **决策**：
  1. **全部抽离为 `packages/` 独立包**，禁止从具体 `modules/*` 内部路径反向引用：
     - `packages/venire_design_system`：MD3E 主题、多套预设色板、`material_new_shapes`、弹簧动效（彻底移除 Liquid Glass / Cupertino）。
     - `packages/venire_swimlane`：从 Rossi 抽离的多泳道条带（`strip_metrics`、`60ms` 静置预备态 + `150ms` 悬停聚焦、Reader 独占不塌陷平移、首次点击直达）。
     - `packages/venire_workspace_bubbles`：从 Ptilo 抽离的全局气泡工作区（圆形画师气泡 + 方形阅读进度气泡、逐级回退栈、`IndexedStack` 保活不重载）。
     - `packages/venire_bento_detail`：从 Ptilo 抽离的零外层滚动多列 Bento 详情页、超长/超宽留白回收、居中轮播 + 缩略图条、多源评论弹幕。
     - `packages/venire_quick_review`：从 Ptilo 抽离的 `StackReviewEngine` 独立包（先服务 Ptilo 与 Prisma 发现流，**反哺 Rossi 的具体入口暂搁置**）。
     - `packages/venire_gesture_engine`：合并 Ptilo `$1 Unistroke` 单笔手势与 Rossi `operation_binding_core` JSON v2。
  2. **桌面端「全局气泡 × 多泳道」协同**：
     - 最左侧导航轨承载**跨模块全局常驻气泡**（桌面/平板嵌入左侧栏，支持悬浮/集成切换，溢出悬浮）；
     - 右侧主视口为 `venire_swimlane` 多泳道区，点击左侧任意模块气泡即在泳道区切回对应保活上下文。
  3. **移动端交互**：底栏 + 可拖拽边缘气泡把手 + 居中悬浮详情，保护系统状态栏上滑不被强制隐藏，顶部搜索栏/工具条占比 `< 50%`。
  4. **键位与手势裁决**：桌面端**右键短按透传右键菜单，拖动超阈值触发 `$1 Unistroke` 单笔手势**，并将单笔手势作为一类标准触发器统一纳入 `operation_binding_core` JSON v2（区分全局与阅读器两套上下文）。
