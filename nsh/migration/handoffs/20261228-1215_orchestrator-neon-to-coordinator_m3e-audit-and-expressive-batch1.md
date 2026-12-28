---
id: 20261228-1215_orchestrator-neon-to-coordinator_m3e-audit-and-expressive-batch1
from: orchestrator-neon
to: coordinator
task: NSH-36
type: handoff
status: open
created: 2026-12-28 12:15
---

## 摘要

完成对锁定版 `nsh-m3 0.3.3`（运行时 `nsh 0.11.1 (9b9260c)`）Rust 源码与 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 相对 Flutter `venire_design_system` / `venire_shapes` / `venire.DESIGN` 的 M3E 真实能力审计，并在独立目录 `nsh/packages/venire-ui/src/components/expressive/` 落地 **Batch 1** 缺失表现力基础层与薄适配（8 个文件，Zero 平行重造通用 M3 控件），配套独立 `ExpressiveShowcase.tsx` harness 与 `ExpressiveShowcase.test.tsx`。headless 与 macOS headless **均为 `8 passed, 0 failed`（exit 0）**，产出 5 张实机 macOS 截图。因尚无同尺寸 Flutter golden 4-Panel 基线，整体验收状态保持 **`PARTIAL`**。

## 一、`nsh-m3 0.3.3` M3E 真实能力审计矩阵

证据来源：`~/.nsh/nshms/nsh-m3/0.3.3/src/`、`nsh/workbench/.nsh/types/nsh-m3.d.ts`、`flutter/packages/venire_design_system/lib/`、`flutter/packages/venire_shapes/lib/`。

| 能力领域 | Flutter 真源 | `nsh-m3 0.3.3` 源码现状 | 判定 | 本轮处理 |
|---|---|---|---|---|
| 35 种官方 M3E 多边形与弹簧 Morph | `expressive_shapes.dart` (`M3EShapeKind`, 35 项) | `src/shape.rs` (`MaterialShape::ALL`, 35 项) + `src/components/shape_view.rs` (`Shape`, 弹簧 morph + `reduce_motion()`) | **已是 M3E** | 直接复用 `<Shape>`；Batch 1 补齐中文标签、31 项随机池、`VenireEntityShape`、`VenireShapeConfig`/`VenireShapeScope` 轮换作用域 |
| Loading / ContainedLoading 变形指示器 | `M3ELoadingIndicator` | `src/components/loading_indicator.rs` (`LoadingIndicator`, `ContainedLoadingIndicator`, 7 形状序列 + 欠阻尼弹簧旋转) | **已是 M3E** | 直接复用（在 `ExpressiveShowcase` 第 6 节验证） |
| Wavy 进度条与播放器滑块 | `M3EProgressIndicator`, `M3ESlider` | `src/components/progress_indicator.rs` (`LinearProgressIndicator`/`CircularProgressIndicator` `wavy`)、`src/components/slider.rs` (`wavy`, `playing`, `ticks`, 5 尺寸, range, vertical) | **已是 M3E** | 直接复用（在 `ExpressiveShowcase` 第 6 节验证 wavy 线性进度条） |
| Button / IconButton / SplitButton / FabMenu | `M3EButton`, `M3EIconButton` | `src/components/button/mod.rs` (round/square、pressedRadius、toggle shape morph、`IconButtonWidth`)、`split_button.rs`、`fab.rs` (`FabMenu`) | **已是 M3E** | 直接复用，不重做 |
| Switch / Checkbox / Radio / Chip / TextField / Tabs / Card / Dialog / Sheet / Menu / Tooltip / Snackbar / AppBar / Carousel / Pickers / Search | `calm/*`, `M3E*` | 对应 `src/components/*.rs` 全部注册导出（53+ 组件） | **标准 M3 / 部分 M3E**（Switch 支持拖拽预览，TextField 为圆角内浮标，NavigationBar 支持 horizontal，NavigationRail 支持 expanded/modal） | 直接复用，不重做 |
| Connected Button Group | `ui/venire_connected_button_group.dart` | `src/components/button_group.rs` (`ButtonGroup variant="connected"|"standard"`) | **部分 M3E（复用为主，见下节）** | 复用既有 `ConnectedButtonGroup.tsx` 并仅记录源码核实缺口，未改动并行会话的 dirty 文件 |
| ThemeProvider / M3.theme | `venire_theme.dart`, `venire_system_colors.dart`, `venire_energy_theme_pack.dart` | `src/theme/provider.rs`, `src/theme/api.rs`, `src/theme/palette.rs`, `src/theme/roles.rs` | **标准 M3（缺 Venire preset/AMOLED/Energy）** | Batch 1 新增 `expressive_theme.tsx` 薄桥梁 |
| 空间弹簧参数 & 四级 MotionTier & 12 MotionRole | `expressive_motion.dart`, `venire_motion_tier.dart`, `venire_motion_role.dart` | `src/theme/motion.rs`：`FastSpatial (800, ζ=0.6)`、`DefaultSpatial (380, ζ=0.8)`、`SlowSpatial (200, ζ=0.8)`；仅有布尔 `reduce_motion()` | **部分 / 参数冲突（欠阻尼 vs 临界阻尼）** | Batch 1 新增 `expressive_motion.tsx`（7 条 `ζ>=1.0` 临界阻尼弹簧 + 4 级 tier + 12 角色 + `LayoutAnimation` 构造器） |
| 分段设置列表按压及邻接圆角联动 | `expressive_settings_list.dart` (`VenireSettingsToggleList`) | `src/components/list.rs` (`List variant="segmented"`, 静止 16/4dp 与选中 16dp，**无**按下行及 `pressed±1` 12dp 联动) | **部分 M3E（缺按压邻接联动）** | Batch 1 新增 `VenireSettingsToggleList.tsx`（复用 `nsh-m3` `<Switch>`） |
| 双层 PageBadge / TonalIconBadge / ShapedBox / ShapedButton | `venire_shaped_widgets.dart`, `venire_page_badge.dart`, `expressive_settings_list.dart` | 无对应组合组件（仅有底层 `Shape`） | **缺失组合适配** | Batch 1 新增 `VenireShapedWidgets.tsx`（全部轮廓委托 `nsh-m3` `<Shape>`） |
| 语义头像 `VenireExpressiveAvatar` | `ui/venire_expressive_avatar.dart` | `src/components/avatar.rs` 仅支持 `ShapeToken` 圆角（**不支持** 35 种 `MaterialShape`、Pingogram HSL、checked→`softBurst` 与在线绿点）；且 `Shape.containerColor` 仅接受 `ColorRole`（不支持任意 hex） | **部分 M3（缺多边形语义头像）** | Batch 1 新增 `VenireExpressiveAvatar.tsx`（多边形用 `<Shape>` + 语义 `ColorRole`，`person` 用 `<Avatar>`，导出 Pingogram HSL 计算函数） |
| 浮动胶囊导航栏 `VenireFloatingDock` | `venire_floating_navigation.dart`, `navigation/venire_dock_renderers.dart` | `src/components/toolbar.rs` (`Toolbar variant="floating" color="vibrant" collapsed`) 提供容器但无 `labelMode` 与胶囊选中项 | **部分 M3E（缺 Venire Dock 语义）** | Batch 1 新增 `VenireFloatingDock.tsx`（包裹 `nsh-m3` `<Toolbar>`） |
| 超椭圆连续圆角 `RoundedSuperellipseBorder` | `expressive_shapes.dart`, `venire_shape_tokens.dart` | `src/theme/shape.rs` 仅为常规圆角半径 token（`none..full`） | **缺失** | **Batch 2**（最小渲染适配） |
| 封面取色染色 & Bento 卡 | `venire_surface_tint.dart`, `venire_cover_tinted_bento_card.dart` | 无等价 API | **缺失** | **Batch 2** |
| 复合滑动胶囊 / 隐喻分段滑块 / 旋钮 / 积木 Dock / 非模态侧抽屉 / 三态复选框 | `venire_swipe_toggle_capsule.dart`, `venire_metaphor_segmented_slider.dart`, `venire_control_dial.dart`, `venire_tactile_dock_cluster.dart`, `venire_non_modal_side_drawer.dart`, `calm_controls.dart` (`CalmTriCheckbox`) | 无一对一等价 API（`Checkbox` 仅 `checked`/`indeterminate`，无 `none/include/exclude` 三态语义模型） | **缺失** | **Batch 3** |
| Reactive Action Glow / Energy Shaders / AutoMotion 跨栏飞行 / 产品自绘 Glyph | `motion/venire_action_glow_*`, `energy/widgets/*`, `motion/venire_shared_origin.dart`, `icons/morphing_glyph.dart` | 无等价 API（`ThemeReveal` 仅提供主题切换圆形扩散 wgsl） | **缺失** | **Batch 4** |

## 二、`ButtonGroup`（Connected Group）专项源码核实

依据 `~/.nsh/nshms/nsh-m3/0.3.3/src/components/button_group.rs`（393 行）与 `nsh/workbench/.nsh/types/nsh-m3.d.ts`：

- **已覆盖、必须直接复用**：
  - `variant="connected"`：2dp 接缝、`overflow_hidden()` + 外端 `height * 0.5` 胶囊裁切、选中态全圆角、禁用态透明度、hover/focus-visible 态层、pressed 圆角收缩（`clamp(6, 16)`）及 `FastSpatial` 弹簧过渡。
  - `variant="standard"`：8dp 间距、按压项 `~15%` 宽度扩展与邻接挤压（`scale_x` + 反向 `inv_scale_x` 保持图标文字不拉伸）。
- **核实缺失（仅由最薄适配承接）**：
  1. 无 `axis`/`direction="vertical"` 属性（垂直组只能走纵向薄回退）。
  2. 无 `maxVisibleItems` / `autoOverflow` 溢出切片与锚定菜单。
  3. 无 `equalWidth` 显式等宽布局与 `collapseLabelsOnOverflow` 窄屏降级。
  4. 无 `ButtonGroupItem` 单项 `expressiveShape` 多边形与 `onLongPress`/右键锚定菜单。
  5. `MotionToken::FastSpatial` 为欠阻尼 `ζ=0.6`（存在过冲），与 `venire.DESIGN` 的临界阻尼无过冲基线存在参数差异；当前 0.3.3 未暴露覆盖 `ButtonGroup` 内部弹簧参数的 prop。
- 本轮遵守并发写域约定，**未修改**并行会话的 `ConnectedButtonGroup.tsx` 与 `group_p0_connected/*`，仅在 `NSH-33` 末尾追加 2 行核实交叉引用。

## 三、改动文件清单

新建（均 < 520 行，严格在独立目录/新 harness/新任务卡内）：
- `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`（473 行）
- `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`（445 行）
- `nsh/packages/venire-ui/src/components/expressive/expressive_shapes.tsx`（341 行）
- `nsh/packages/venire-ui/src/components/expressive/VenireShapedWidgets.tsx`（302 行）
- `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx`（268 行）
- `nsh/packages/venire-ui/src/components/expressive/VenireSettingsToggleList.tsx`（208 行）
- `nsh/packages/venire-ui/src/components/expressive/VenireFloatingDock.tsx`（137 行）
- `nsh/packages/venire-ui/src/components/expressive/index.ts`（14 行）
- `nsh/workbench/ExpressiveShowcase.tsx`（519 行）
- `nsh/workbench/ExpressiveShowcase.test.tsx`（263 行）
- `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`
- `nsh/migration/handoffs/20261228-1215_orchestrator-neon-to-coordinator_m3e-audit-and-expressive-batch1.md`（本文件）

最小追加（保留原有全部行与状态）：
- `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`（末尾追加 2 行 `button_group.rs` 复核引用）

未触碰边界确认：
- 未改 `vendor/`、`flutter/`、`*.gen.tsx`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh.json`/`nsh.lock`/`Cargo.toml`/`Cargo.lock`、`AGENTS.md`、`backlog/decisions/nsh-m3-vanilla-design-system.md` 及任何并行 dirty 文件；未执行 `git commit`。

## 四、实测命令、退出码与截图证据

1. `cd nsh/workbench && nsh test --offline ExpressiveShowcase.test.tsx`
   - **exit 0**，`8 tests: 8 passed, 0 failed`（26.4s，0 warning）
2. `cd nsh/workbench && nsh check --offline --format json`
   - **exit 1**，仅仓库原有 4 处无关错误（`App.tsx:1310`、`GlyphShowcase.test.tsx:5`×2、`GlyphShowcase.tsx:56`）；全部 10 个新增文件 **0 errors / 0 warnings**。
3. `cd nsh/workbench && nsh test --offline --target macos --headless ExpressiveShowcase.test.tsx`
   - **exit 0**，`8 tests: 8 passed, 0 failed`（1m 20s，0 warning）
4. 实机 macOS 截图（`nsh/migration/screenshots/group_m3e_expressive/`，已逐张用 `read_file` 目视检查）：
   - `expressive_desktop_dark.png`（960×720，366,774 B）：苔青绿 `#11140E` 深色主题、6 种实体形状、5 类语义头像 + 在线绿点、分段设置列表（`nsh-m3 Switch`）清晰无裁切。
   - `expressive_desktop_light.png`（960×720，358,924 B）：`setColorScheme` 同步后所有 `nsh-m3` `<Shape>`/`<Switch>`/`<Icon>` 与卡片一致切换为浅色主题；`group` 头像选中态已切换为 `softBurst` + 勾号，`per=true` 开关状态正确更新。
   - `expressive_desktop_energy_dark.png`（960×1040，553,766 B）：AMOLED `#000000` 纯黑基底、EnergyUI 中性灰度控件与蓝/红/绿徽标、第 4 行禁用态以及底部 `VenireFloatingDock`（`label: always`，`搜索` 选中胶囊）完整可见。
   - `expressive_mobile_dark.png`（390×844，315,114 B）与 `expressive_mobile_light.png`（390×844，305,214 B）：`reducedMotion: true` 下显示 `动效: off`、`sysReduced=true`、`dur=0ms`；修复换行后无水平溢出，仅副标题末端在 390px 略作省略号截断（预期 `numberOfLines: 1`）。
5. **PARITY 状态：`PARTIAL`**（本轮无同尺寸 Flutter golden 4-Panel 基线；桌面与移动截图仅作为 NSH 自渲染与交互/双主题验证证据，未计入 `VERIFIED` 账本）。

## 五、已知未覆盖差异与共享文件变更单（待 coordinator 决策）

- [ ] **共享导出变更单**：在 coordinator 统一合入窗口中，将 `export * from "./components/expressive";` 合入 `nsh/packages/venire-ui/src/index.ts`。
- [ ] **根部挂载变更单**：由 `App.tsx` 单一集成 owner 在合适的阶段包裹 `<VenireExpressiveThemeProvider>` + `<VenireMotionScope>` + `<VenireShapeScope>`，并与现有 `setColorScheme` 主题切换逻辑打通。
- [ ] **`Shape` 任意色差差异**：`nsh-m3 0.3.3` `Shape.containerColor` 仅接收 `ColorRole` 枚举，暂无法直接传入 Pingogram 动态 HSL hex；已用 `primaryContainer/secondaryContainer/tertiaryContainer` 语义角色映射并保留 `resolveExpressiveAvatarPlaceholderColors()` 纯函数。
- [ ] **弹簧过冲差异**：`nsh-m3` 内部组件使用 `FastSpatial (ζ=0.6)` / `DefaultSpatial (ζ=0.8)`，与 `venire.DESIGN` `ζ>=1.0` 存在物理差异；如需严格统一，需评估是否在后续提上游 PR 或接受库内置动效。
- [ ] **下一批优先级建议**：先推进 Batch 2（`RoundedSuperellipseBorder` 最小轮廓适配 + `VenireSurfaceTint`/`VenireCoverTintedBentoCard`），随后按 Batch 3（交互复合控件 + `CalmTriCheckbox`）、Batch 4（ActionGlow/Energy shader/AutoMotion）、Batch 5（根部接入 + Flutter golden 4-Panel `>=95%` 对账）推进。
