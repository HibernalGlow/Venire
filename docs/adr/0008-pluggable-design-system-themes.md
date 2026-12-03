# ADR-0008：可插拔高级主题体系（`VenireThemePack`）

- **状态**：已采纳（2026-12-03）
- **决策背景**：参考 Fushi 的做法，Material 3 Expressive 不仅是一组颜色，而是深入覆盖形状系统、分段圆角、动效曲线与表面层级的「高级主题」；同时 Venire 必须为未来接入其他风格主题预留扩展空间，避免组件层写死 MD3E 专属参数。

## 决策

1. **主题包抽象（`VenireThemePack`）**：
   - 在 `flutter/packages/venire_design_system` 中定义 `VenireThemePack` 接口与 `VenireDesignTokens`（`ThemeExtension<VenireDesignTokens>`），统一承载：
     - **形状系统**：`islandRadius`、`cardRadius`、`stackCardRadius`、`segmentedListItemShape`、`connectedTabShape`；
     - **动效系统**：`defaultSpatial`、`fastSpatial`、`effectsDuration`、`sidebarDuration`、`enableHoverBounce`（默认 `false`）；
     - **表面与层级**：悬浮岛透明度、卡片底色策略、阴影与描边权重；
     - **色板预设**：支持按主题包声明可选色板（默认首档为 Ptilo 白面鸮「抚云间」）。
2. **默认内置 `ExpressiveThemePack`**：
   - 完整承载 Material 3 Expressive 形状、分段圆角、连接胶囊与弹簧物理动效；
   - 严禁在组件代码里写死 `Liquid Glass` 或 `Cupertino` 样式。
3. **扩展机制**：
   - 所有公共 UI 包（`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_widget_board`、`venire_swimlane`）均通过 `context.venireTokens` 读取当前主题包令牌；
   - 后续新增任意风格主题（如极简高密度、墨水屏高对比或自定义皮肤），只需实现一个新的 `VenireThemePack` 并注册到 `VenireThemeRegistry`，业务页面零改动即可切换。
