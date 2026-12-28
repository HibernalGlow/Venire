---
id: NSH-36
title: '[M3E 基础能力补齐] 主题桥梁、临界阻尼动效、全局形状作用域与高价值表现力适配（Batch 1）'
status: In Progress
assignee: []
created_date: '2026-12-28T12:15:00Z'
labels:
  - design-system
  - m3e
  - foundation
priority: high
ordinal: 36000
dependencies: []
references:
  - backlog/decisions/nsh-m3-vanilla-design-system.md
  - nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md
  - nsh/migration/handoffs/20261228-1215_orchestrator-neon-to-coordinator_m3e-audit-and-expressive-batch1.md
---

## Description

围绕已锁定的 `nsh-m3 0.3.3`（运行时 `nsh 0.11.1 (9b9260c)`）与 Flutter `venire_design_system` / `venire_shapes` 源码做真实 API 审计，聚焦补齐 Venire 特有且 `nsh-m3 0.3.3` 缺失的 Material 3 Expressive（M3E）能力；禁止平行手搓通用 M3 控件（`Button`/`Chip`/`Dialog`/`Switch`/`Checkbox`/`List`/`Tabs`/`TextField`/`Badge`/`Avatar`/`Toolbar`/`Shape`/`ButtonGroup` 一律复用库组件）。

## Batch 1 已落地范围（`PARTIAL`）

- 独立目录 `nsh/packages/venire-ui/src/components/expressive/`（8 文件，均 < 500 行）：
  - `expressive_theme.tsx`：8 套 `VenirePalettePreset`、种子优先级（`custom > preset > systemAccent > ptiloSage`）、AMOLED 纯黑与 EnergyUI 中性灰度 `ColorOverrides`、桌面 `ripple: false` 默认配置、`M3.theme()` 反应式语义色读取与 `VenireExpressiveThemeProvider`（包裹 `nsh-m3` `ThemeProvider`）。
  - `expressive_motion.tsx`：四级 `VenireMotionTier`（`off`/`reduced`/`standard`/`rich`）、7 条临界阻尼零过冲弹簧（`damping >= 2*sqrt(k*m)`，显式记录与 `nsh-m3` `FastSpatial ζ=0.6` / `DefaultSpatial ζ=0.8` 的物理差异）、12 个 `VenireMotionRole`、`buildVenireLayoutSpring` / `configureVenireLayoutSpring` 与 `VenireMotionScope`（联合系统 `reduceMotion()`）。
  - `expressive_shapes.tsx`：完整 35 种 `MaterialShape` 注册表（31 种 `widgetFriendly` 随机池）、6 种 `VenireEntityShape`、确定性随机哈希与不重复分配、`VenireShapeConfig`（兼容 `appearance.shape*` 键值）、`VenireShapeScope`（`PERIODIC` 定时器在 `off` 时自动停表）。
  - `VenireShapedWidgets.tsx`：`VenireShapedBox`、`VenireShapedButton`、`VenirePageBadge`（Expressive 双层 `Shape` / Energy 强调徽标）、`VenireTonalIconBadge`（36×36，11↔14dp）。
  - `VenireExpressiveAvatar.tsx`：5 类 `VenireAvatarKind`、首字母提取、Pingogram HSL 占位色计算函数、`checked` 切换 `softBurst`+`CHECK`、`online` 绿点；几何与圆形头像分别复用 `nsh-m3` `<Shape>` 与 `<Avatar>`。
  - `VenireSettingsToggleList.tsx`：补齐 `nsh-m3` `List variant="segmented"` 缺失的按压行及紧邻行（`pressed±1`）圆角联动（16/4/12dp）；尾部开关复用 `nsh-m3` `<Switch>`。
  - `VenireFloatingDock.tsx`：复用 `nsh-m3` `<Toolbar variant="floating" color="vibrant">`，补齐 `labelMode`（`selectedOnly`/`always`/`iconOnly`）、激活态全圆角药丸与 `hub` 插槽。
  - `index.ts`：局部 barrel（未改共享 `nsh/packages/venire-ui/src/index.ts`）。
- 独立 Harness 与单测：`nsh/workbench/ExpressiveShowcase.tsx`（519 行）、`nsh/workbench/ExpressiveShowcase.test.tsx`（263 行）。

## 实测验证结果

- `cd nsh/workbench && nsh test --offline ExpressiveShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（26.4s，无警告）。
- `cd nsh/workbench && nsh check --offline --format json` → **exit 1**（仅存仓库原有 4 处无关错误：`App.tsx:1310`、`GlyphShowcase.test.tsx:5`×2、`GlyphShowcase.tsx:56`；全部 10 个新增文件 **0 errors / 0 warnings**）。
- `cd nsh/workbench && nsh test --offline --target macos --headless ExpressiveShowcase.test.tsx` → **exit 0**，`8 passed, 0 failed`（1m 20s，无警告）。
- 实机 macOS 截图（`nsh/migration/screenshots/group_m3e_expressive/`）：
  - `expressive_desktop_dark.png`（960×720）
  - `expressive_desktop_light.png`（960×720）
  - `expressive_desktop_energy_dark.png`（960×1040）
  - `expressive_mobile_dark.png`（390×844，`reducedMotion: true`）
  - `expressive_mobile_light.png`（390×844，`reducedMotion: true`）

## Acceptance Criteria

- [x] 完成 `nsh-m3 0.3.3` Rust 源码、`.d.ts` 与 Flutter Design System 对照审计及 `ButtonGroup` 源码核实。
- [x] 新增 Batch 1 Expressive 独立模块与局部 barrel，复用 `nsh-m3 0.3.3` 基础控件，所有文件 < 1000 行。
- [x] 独立 showcase harness 与单测通过 headless 与 macOS headless，生成并人工检查双主题 + Energy/AMOLED + reducedMotion 截图。
- [x] 新增只追加 handoff（含完整能力矩阵、差距清单、命令/退出码与后续批次规划），未提交、未改受保护共享文件。
- [ ] 与同尺寸 Flutter golden 基线完成 4-Panel 像素与交互对账（`>=95%` Match(<=12)），并由 coordinator 统一接入 `venire-ui/src/index.ts` 与 `nsh/workbench/App.tsx`。（**保持 `PARTIAL`**）

## 后续批次规划（未在本轮实现，不得宣称全量补齐）

- **Batch 2**：`RoundedSuperellipseBorder` 最小轮廓渲染适配 + `VenireSurfaceTint` + `VenireCoverTintedBentoCard`。
- **Batch 3**：`VenireSwipeToggleCapsule`、`VenireMetaphorSegmentedSlider`、`VenireControlDial`、`VenireTactileDockCluster`、`VenireNonModalSideDrawer`、`CalmTriCheckbox`（三态 `none/include/exclude`）。
- **Batch 4**：`VenireActionGlowLayer`（径向光晕与点阵波纹）、Energy Shader 效果、完整 `VenireAutoMotion` / `SharedOrigin` 跨栏飞行、`MorphingGlyph` 产品自绘矢量桥接。
- **Batch 5**：coordinator 统一在 `nsh/packages/venire-ui/src/index.ts` 导出并接入 `nsh/workbench/App.tsx` 根部，补齐同尺寸 Flutter golden 4-Panel 对账。

## R21 全目录审计记录（2026-12-28 00:05｜`[V28-CORE-NSH36-M3E-R21]`）

- 审计范围：`nsh/packages/venire-ui/src/components/expressive/` 全部 **20** 个文件（只读 Python 扫描）。
- 指标汇总：
  - 内联 `<svg>` / `data:image/svg+xml`：**0**
  - `numberOfLines`：**0**
  - 硬编码绿色 `#5D7A44`/`#ACD28B`/`#6B8E42`：**3**（仅 `expressive_theme.tsx` L50/L92 种子源定义与 L137 文档注释，刻意保留）
  - `nsh-m3` 导入：**19** 处 / **15** 个文件
  - `accessibilityLabel`：**33** 处 / **13** 个文件
  - 阻尼/刚度引用：**61** 处（集中于 `expressive_motion.tsx` 54 处；`VenireAutoMotion.tsx` 复用 `VENIRE_CRITICAL_SPRINGS.sharedFlight`，`VenireNonModalSideDrawer.tsx` 与 `VenireSwipeToggleCapsule.tsx` 复用临界阻尼动效）
  - 非注释 `#hex` 分布：`VenireEnergyDecorators.tsx` 85（Energy 调色板/光谱）、`expressive_theme.tsx` 21（8 预设种子 + AMOLED/Energy 黑白）、`VenireShapedWidgets.tsx` 7、`VenireExpressiveAvatar.tsx` 2、`VenireSurfaceTint.tsx` 2、`VenireCoverTintedBentoCard.tsx` 1。
- 测试加固：`nsh/workbench/ExpressiveShowcase.test.tsx` 新增 `R21 audit` 用例，覆盖全部 `VENIRE_PALETTE_PRESETS` seed hex 合法性、`ptiloSage === "#5D7A44"` 及 `VENIRE_CRITICAL_SPRINGS.sharedFlight` 临界阻尼零过冲校验。
- 已新增只追加 handoff：`nsh/migration/handoffs/20261228-0005_group-m3e-to-coordinator_nsh36-m3e-r21.md`。
- 保持 `status: In Progress` / `PARTIAL`（AC #5 待 Flutter golden 4-Panel 对账与统一接入）。

## R29 动效深化与无障碍加固记录（2026-12-28 00:50｜`[V28-BIG-NSH36-MOTION-R29]`）

- 见 handoff `nsh/migration/handoffs/20261228-0050_group-m3e-to-coordinator_nsh36-motion-r29.md`。
- 全目录（20 文件）静态扫描确认：`numberOfLines=0`、内联 `<svg>=0`；`VenireActionGlowLayer.tsx` 为 `1214` 行（后续可拆分）。
- **改动**：
  - `VenireExpressiveAvatar.tsx`（268 行）：在线圆点颜色从硬编码 `#4ADE80`/`#15803D` 改为动态语义色 `theme().colors.tertiary`，并补齐 `accessibilityLabel={`${props.label} 在线`}`。
  - `VenireActionGlowLayer.tsx`（1214 行）：为 `VenireActionGlowTriggerProps` 新增可选 `accessibilityLabel?: string` 并透传至触发 `<View>`。
  - `ExpressiveShowcase.test.tsx`：新增 3 组断言——`R29 keyframes`（`0/40/80/120/160/200/240ms` 临界阻尼零过冲与光晕时长常量）、`R29 themes`（Dark / Light / Energy 三主题光晕透明度上限与表面覆写）、`R29 touch feedback`（`resolveVenireTactileDockMode` 三断点与 `VenireActionGlowController` 生命周期）。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），未执行 `nsh test --offline ExpressiveShowcase.test.tsx`；`status: In Progress` / `PARTIAL` 不变。

## R30 主题桥梁与动态色预设全矩阵（2026-12-28 00:52｜`[V28-BIG-NSH36-TOKENS-R30]`）

- 见 handoff `nsh/migration/handoffs/20261228-0052_group-dynamic-color-to-coordinator_nsh36-tokens-r30.md`。
- 完成 8 套 `VENIRE_PALETTE_PRESETS`、种子优先级、`amoledBlack`、`energy` 表面/边框语义及 `VenireSurfaceTint` WCAG 对比度审计。
- 实测对比度：`VENIRE_ENERGY_SURFACES` 主前景 `13.66–18.91:1`，`VENIRE_EXPRESSIVE_SURFACES` 全组合 `6.47–16.24:1`（均远超 AA `4.5:1`）。
- `nsh/workbench/ExpressiveShowcase.test.tsx`（544 行，`balance=(0, 0, 0)`）新增 2 组 R30 全矩阵测试：全部 8 预设 hex/排序/AMOLED 覆写校验 + Energy 表面/边框与全部预设封面染色对比度护栏。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），待宿主机运行 `nsh test --offline ExpressiveShowcase.test.tsx`；维持 `In Progress` / `PARTIAL`。

## R32 Reduced-Motion 与焦点环强化（2026-12-28 00:57｜`[V28-BIG-NSH36-EXPRESSIVE-R32]`）

- 见 handoff `nsh/migration/handoffs/20261228-0057_group-m3e-to-coordinator_nsh36-expressive-r32.md`。
- 全目录 20 文件动画/定时器/焦点审计：全部 3 个含定时器文件（`VenireActionGlowLayer.tsx`、`VenireAutoMotion.tsx`、`expressive_shapes.tsx`）均已接入 `useVenireMotion` / `isInstant` 门控停表；全部 10 个交互控件均具备 `accessibilityLabel`。
- `nsh/workbench/ExpressiveShowcase.test.tsx`（596 行，`balance=(0, 0, 0)`）新增 2 组 R32 测试：`R32 reducedMotion`（全部 12 角色在 `systemReducedMotion=true` 下强制降级为 `off` / `durationMs=0` / `isInstant=true` / `layoutSpring=null`）与 `R32 focus & three-theme boundary`（`reducedMotion: true` 下暗/亮/Energy 切换与 Dock 焦点激活验证）。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），维持 `In Progress` / `PARTIAL`。

## R33 导出与 API 清单收口（2026-12-28 01:02｜`[V28-BIG-NSH36-DOC-AUDIT-R33]`）

- 见 handoff `nsh/migration/handoffs/20261228-0102_group-m3e-to-coordinator_nsh36-doc-audit-r33.md`。
- 完成 `expressive/` 全目录 19 个实现文件导出提取：共 **`250`** 个导出符号，内部同名冲突 **`0`**，与 `venire-ui/src/index.ts`（含 1 层 `export *`）同名冲突 **`0`**。
- 已产出可直接由 coordinator 合入 `venire-ui/src/index.ts` 的零冲突导出语句及完整 `nsh-m3@0.3.3` 复用/无障碍矩阵；本轮未修改 `venire-ui/src/index.ts`、未执行 `git commit`。

- **R34 (2026-12-28 01:06)**: `expressive/` 全目录 22 文件（21 实现 + `index.ts`）终审通过：全部行数 `<= 1000`（`VenireActionGlowLayer.tsx` 已拆为 465/482/329 行；最大文件为 `VenireEnergyDecorators.tsx` 933 行），`#6B8E42=0`、`numberOfLines=0`、`<svg=0`、括号平衡全部通过（`VenireActionGlowPalette.ts:261` 为既有正则转义误报）；271 个导出符号内部 0 冲突、对照根 `venire-ui/src/index.ts` 0 冲突，2 个拆分模块经 `VenireActionGlowLayer.tsx` `export *` 透传；`ExpressiveShowcase.test.tsx` 扩至 653 行（`naive_bal=(0, 0, 0)`）。新增 handoff `nsh/migration/handoffs/20261228-0106_group-m3e-to-coordinator_nsh36-m3e-clean-r34.md`。未改热点文件、未 `git commit`。
- **R35 (2026-12-28 01:12)**: 完成 `components/` 全仓 28 子目录 / 508 实现文件的 `nsh-m3@0.3.3` 直接引用盘点：50/508（9.8%）；目标组件文件数 `Button=19 / ButtonGroup=15 / Chip=13 / Card=12 / Badge=12 / IconButton=8 / Shape=8 / Divider=4 / Switch=3`；高复用目录 `expressive` (71.4%)、`widget_board` (62.5%)、`local_ranking` (50.0%)、`chrome` (42.9%)；大体积 0% 目录 `discover` (0/36)、`library` (0/24)、`downloads` (0/22)、`dialogs` (0/21)。新增 handoff `nsh/migration/handoffs/20261228-0112_group-m3e-to-coordinator_nsh36-m3e-usage-r35.md`。未改热点文件、未 `git commit`。
- **R36 (2026-12-28 01:17)**: 完成 `expressive/`（9 文件复用 `nsh-m3` 图标 `Icon/ADD_CIRCLE/CHECK/CLOSE/REMOVE`）与 `cards/`（5 文件，`0` 直接 `nsh-m3` 图标、`0` `<svg>`/`numberOfLines`/`#6B8E42`）的图标与 WCAG 对比度核查；记录 `#81D4C2` 仅限深色 scrim（对白 1.73:1）、`#FF5E99` 对白 2.87:1、`#7C5CFF` 对白 4.35:1 三项待留意边界；扩充 `ExpressiveShowcase.test.tsx`（至 671 行）与 `FeedCardsShowcase.test.tsx`（至 286 行）。新增 handoff `nsh/migration/handoffs/20261228-0117_group-m3e-to-coordinator_nsh36-icon-swap-r36.md`。未改热点文件、未 `git commit`。
- **R37 (2026-12-28 01:22)**: 完成 `expressive/` + `cards/` 最终质量门禁：`expressive/` **READY**（22 文件、max=933 行、271 符号内部/根 0 冲突、a11y=37、rm=34、sem=31、`#6B8E42`/`nol`/`<svg`=0）；`cards/` **CONDITIONAL**（6 文件、max=564 行、21 符号、a11y=7、rm=0、sem=0，检出交叉冲突 `VenireSpringSpec` 及与根 `index.ts` 的 2 个重叠符号 `PtiloOverlayArtworkCard`/`PtiloTrendingTagCard`）。新增 handoff `nsh/migration/handoffs/20261228-0122_group-m3e-to-coordinator_nsh36-export-pack-r37.md`。未改热点文件、未 `git commit`。
- **R38 (2026-12-28 01:25)**: 对照 `backlog/decisions/nsh-m3-vanilla-design-system.md`（`nsh-m3 0.3.3` / `nsh 0.11.1`）完成 `expressive/` 复用 vs 自建差距清单与升级影响评估：15/21 实现文件直接复用 28 个 `nsh-m3` 符号（13 控件/容器、3 图标 `AUTO_AWESOME`/`CHECK`/`CLOSE`、10 主题类型、2 形状原语）；6 个纯自建文件全部对应文档记录的真实缺口（临界阻尼动效、超椭圆轮廓、Action Glow/Energy 效果）；高风险升级面收敛于主题类型与 `MaterialShape`/`Shape`。新增 handoff `nsh/migration/handoffs/20261228-0125_group-m3e-to-coordinator_nsh36-m3e-diff-r38.md`。未改热点文件、未 `git commit`。
- **R39 (2026-12-28 01:32)**: 实作无破坏替换：对照 `.nsh/types/nsh-m3.d.ts` 将 `VenireEnergyDecorators.tsx` `VenireEnergyOverlapLab` 内手搓 `<View role="button">`（含 4 处硬编码 hex）替换为 `nsh-m3@0.3.3` `<Button variant="tonal" size="extraSmall" shape="round" />`，行数降至 920 行、公开导出不变；扩充 `ExpressiveShowcase.test.tsx` 至 683 行。新增 handoff `nsh/migration/handoffs/20261228-0132_group-m3e-to-coordinator_nsh36-reuse-fix-r39.md`。未改热点文件、未 `git commit`。
- **R40 (2026-12-28 01:36)**: 全量核查 `expressive/` 全部 9 处 `<Button>`/`<IconButton>`（`accessibilityLabel` 9/9 通过），加固 5 个文件（`VenireEnergyDecorators`、`VenireControlDial`、`VenireCoverTintedBentoCard`、`VenireTactileDockCluster`、`VenireNonModalSideDrawer`）的 `disabled` 与防重入守卫；`ExpressiveShowcase.test.tsx` 追加 R40 连续点击与选中断言。新增 handoff `nsh/migration/handoffs/20261228-0136_group-m3e-to-coordinator_nsh36-button-check-r40.md`。未改热点文件、未 `git commit`。
- **R41 (2026-12-28 01:42)**: 深化 `ExpressiveShowcase.tsx`（增至 748 行，`bal=(0, 0, 0)`）：为 3 处 `VenireSuperellipseSurface` 补充语义 `accessibilityLabel` 包装，并新增第 8 节接入 `VenireSwipeToggleCapsule` 与 `VenireControlDial` 及 `r41-status-summary`；`ExpressiveShowcase.test.tsx`（增至 732 行，`bal=(0, 0, 0)`）追加 R41 无障碍与 `reducedMotion=true` 断言。新增 handoff `nsh/migration/handoffs/20261228-0142_group-m3e-to-coordinator_nsh36-showcase-a11y-r41.md`。未改热点文件、未 `git commit`。
- **R42 (2026-12-28 01:45)**: 加固 `VenireControlDial.tsx`（775L，`bal=(0, 0, 0)`，20 导出）与 `VenireSwipeToggleCapsule.tsx`（379L，`bal=(0, 0, 0)`，7 导出）：补齐 `NaN`/`Infinity` 与 min/max 边界钳制（扇叶计数、thumb 尺寸 `40..96`、`height`/`minWidth`/`paddingHorizontal`、`travel` 除零保护与 `bounds.size.height` 校验），并补充状态读数无障碍标签（`（已选中）`/`（已禁用）`/`（已开启）`/`（已关闭）`）；`ExpressiveShowcase.test.tsx` 扩至 758 行。新增 handoff `nsh/migration/handoffs/20261228-0145_group-m3e-to-coordinator_nsh36-dial-r42.md`。未改热点文件、未 `git commit`。
- **R43 (2026-12-28 01:52)**: 核查并加固 `VenireAutoMotion.tsx`（710L，`bal=(0, 0, 0)`，`24` 导出不变）的 `clamp01` 与 `durationMs` 防 `NaN`/`±Infinity` 钳制；复核 `VenireActionGlowLayer.tsx`（465L）在 `off`/`reduced` 档下零 `<Canvas>` 与零 `setTimeout` 门控；`ExpressiveShowcase.test.tsx` 扩至 795 行（`bal=(0, 0, 0)`）并新增直接调用 `resolveSharedFlightFrame` 的 R43 边界测试。新增 handoff `nsh/migration/handoffs/20261228-0152_group-m3e-to-coordinator_nsh36-motion-clamp-r43.md`。未改热点文件、未 `git commit`。
