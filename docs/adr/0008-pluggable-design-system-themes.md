# ADR-0008：可插拔高级主题体系（`VenireThemePack`）

- **状态**：已采纳（2026-12-03）
- **决策背景**：参考 Fushi 的做法，Material 3 Expressive 不仅是一组颜色，而是深入覆盖形状系统、分段圆角、动效曲线与表面层级的「高级主题」；同时 Venire 必须为未来接入其他风格主题预留扩展空间，避免组件层写死 MD3E 专属参数。

## 决策

1. **主题包抽象（`VenireThemePack`）**：
   - 在 `flutter/packages/venire_design_system` 中定义 `VenireThemePack` 接口与 `VenireDesignTokens`（`ThemeExtension<VenireDesignTokens>`），统一承载：
     - **形状系统**：`islandRadius`、`cardRadius`、`stackCardRadius`、`segmentedListItemShape`、`connectedTabShape`；
     - **动效系统**：`defaultSpatial`、`fastSpatial`、`effectsDuration`、`sidebarDuration`、`enableHoverBounce`（默认 `false`）；
     - **表面与层级**：悬浮岛透明度、卡片底色策略、阴影与描边权重；
     - **色板预设**：支持按主题包声明可选色板（统一宿主默认跟随系统配色）。
2. **默认内置 `ExpressiveThemePack`**：
   - 完整承载 Material 3 Expressive 形状、分段圆角、连接胶囊与弹簧物理动效；
   - 严禁在组件代码里写死 `Liquid Glass` 或 `Cupertino` 样式。
3. **扩展机制**：
   - 所有公共 UI 包（`venire_workspace_bubbles`、`venire_bento_detail`、`venire_quick_review`、`venire_widget_board`、`venire_swimlane`）均通过 `context.venireTokens` 读取当前主题包令牌；
   - 后续新增任意风格主题（如极简高密度、墨水屏高对比或自定义皮肤），只需实现一个新的 `VenireThemePack` 并注册到 `VenireThemeRegistry`，业务页面零改动即可切换。

## 系统动态色（2026-12-05）

- 统一分发、Ptilo 独立分发和单引擎桌面多窗口通过 `VenireSystemColorsBuilder` 使用 `dynamic_color` 读取平台配色。桌面各窗口共享同一对明暗色板，不逐窗口或逐页面查询。
- 解析优先级：宿主显式自定义种子 → 手动选定的预设；选择「跟随系统配色」时使用平台明暗色板，不从 `primary` 重新生成。平台没有返回色板时回退「苔青绿」。AMOLED 在解析完成后才覆盖深色底层表面，非深色及其他色阶不受影响。
- Flutter 组件读取 `Theme.of(context)`。上游 Expressive 组件和 Rossi 的 `material_ui` 采用角色映射，不读取新的平台颜色。Rossi 嵌入模式继承宿主已解析色板与明暗选择；独立运行沿用自己的持久化动态色开关、自定义种子和样式设置，平台取色入口共用同一个组件。
- 当前系统取色在应用根初始化时读取。统一壳的预设切换沿用宿主运行时设置，不新增跨分发持久化、运行中系统取色刷新或以 Ptilo 的 Kotlin 预设字段冒充全局色源。

## Yoin 主题包与共享主题包基底（2027-01-02）

- 在 NSH 侧现有 `nsh/packages/venire-ui/src/components/theme/` 共享主题包基底上新增与 `material_3_expressive`（M3E）、`venire_energy`（EnergyUI）同级的 **`yoin_expressive`（Yoin 余韵）** 主题包（`YoinThemePack`）。
- 下沉共享能力与令牌：
  - Rust 纯领域真源：`core/venire_state_core/src/domain/theme_pack.rs` 统一维护 `ThemePackId` 别名解析、能力位、房间/分组/导航圆角令牌、`resolve_seed` 优先级及可序列化 `ThemePackSnapshot`。
  - 零依赖纯 TS 契约：`nsh/packages/venire-ui/src/tokens/theme_packs.ts` 与 Rust 1:1 镜像，提供 `parseVenireThemePackId`、`isExpressiveThemeMode`、`resolveShellRooms`、`resolveThemePackSeed` 等纯函数，支持原生 Node 测试。
  - `components/theme/theme_base.ts` 扩展 `usesTintedRooms`、`supportsEntityBackdrops`、`usesExpressiveScheme` 能力位与 `roomGap` / `roomRadius` / `listGroup*` / `navItemRadius` / `chipRadius` 令牌；`VenireThemeProvider` 将 `scheme` 透传给各主题包默认选择（Yoin 默认 `"expressive"`，M3E/Energy 默认 `"tonalSpot"`）。
- 桌面端着色房间（tinted rooms）经 `nsh/workbench/src/appShellRooms.ts` 仅在 Yoin 且桌面模式启用；M3E 与 Energy 保持既有窗口与内容背景 hex 不变。
- Yoin 默认种子色回退为 `#6750A4`（`source: "packDefault"`），`customSeedColor > explicit preset > systemAccent > packDefault` 优先级不变。
