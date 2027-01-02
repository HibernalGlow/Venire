# [V29-R243F-HEL-VERIFY-NSH8] NSH-8 只读静态盘点交接报告

- **From**: `hel-verify-nsh8`
- **To**: `coordinator`
- **Card**: `NSH-8` (`[Group C] PtiloTopBar + VenireEnergyHeaderHorizon + OverlapBadge`, `ordinal: 8000`, `milestone: m-0`, `dependencies: []`, `labels: [group-c, verified]`, 原卡片路径 `backlog/tasks/nsh-8 - Group-C-PtiloTopBar-VenireEnergyHeaderHorizon-OverlapBadge.md`)
- **Task Marker**: `[V29-R243F-HEL-VERIFY-NSH8]`
- **Status**: `READ_ONLY_AUDIT_COMPLETE (BUILD_AND_SHOTS_BLOCKED_LOW_DISK_4.9Gi)`
- **Date**: `2027-01-02 10:49`
- **Scope**: 只读静态盘点，未修改任何代码、未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`vendor/`、`flutter/`）、未执行 `git commit`。

## 1. 环境与构建/采样阻塞说明

实测 `df -h / /Users/glow/Base/Code/Freya/Venire`（exit `0`）：

- `/` (`disk3s1s1`): `460Gi` 总计，`13Gi` 已用，`4.9Gi` 可用（`73%`）
- `/System/Volumes/Data` (`disk3s5`): `460Gi` 总计，`427Gi` 已用，`4.9Gi` 可用（`99%`）

由于可用空间 `4.9Gi < 5Gi`，严格遵守本轮约束：**未执行任何 Cargo 构建、`nsh test` 或新截图采样**。下文引用的 MAE/Match 实测值仅来自既有历史交接文档（R216f/R219e/R187），不将本次盘点标注为 `VERIFIED`。

## 2. 三大组件逐项对照矩阵

| 组件 | Flutter 原版源码依据 | NSH 规范实现 | NSH 重复实现（漂移） | Live Workbench 接入现状 | OpenSpec / 关键缺口 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PtiloTopBar` | `vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart` (`PtiloHeaderActionSpec`, `PtiloHeaderTabOption<T>`, `PtiloAdaptiveSegmentedTabs<T>`, `PtiloCustomizableActionGroup`, `PtiloInlineSearchPill`, `PtiloMobileBrandTopBar`, `PtiloUnifiedControlRow<T>`)；`ptilo_top_bar_config.dart` (`PtiloTopBarPageIds` 19 个 Ptilo 作用域) | `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx` + `PtiloTopBarParts.tsx`（复用 `nsh-m3@0.3.3` `Divider`、`Button`、`ButtonGroup`/`ButtonGroupItem` `variant="connected"`、`Chip`、`Badge`、`Icon`、`IconButton`、`Menu`、`MenuItem`） | 实机页面改用 `nsh/workbench/src/topBarZoneAdapter.tsx`（`TopBarConfiguredActions`、`TopBarInlineSearchSlot`），与 `PtiloTopBarParts.tsx` 逻辑分叉 | **未挂载**：`App.tsx:39,667` 仅挂载 `PtiloTopBarCustomizerPanel`；`src/appNavHelpers.ts:2,233,238` 仅引入 `type PtiloTopBarActionItem` | 1. `PtiloInlineSearchPillView` 为只读 `Chip variant="assist"`，缺少原版 `SearchBar` 可编辑输入/`onSubmitSearch`/清除按钮；<br>2. `resolveConfiguredActions` 在 `rules` 为空时默认 `shaped: true`（偏离 Rust/Dart `false`），且 `bubble` 槽位固定排在 `PtiloConnectedActionGroup` 之前而非 `beforeVisible + bubble + afterVisible`；<br>3. `topBarZoneAdapter.tsx:66-86` 的 `partitionConfiguredActionRuns` 忽略 `entry.shaped`；<br>4. 缺少 `navigation.topBarHideOnScroll`（`> 10` logical px 折叠/展开）契约；<br>5. `onOpenCustomize` prop 未绑定任何长按/右键手势，缺少 `onLongPressAnchored` |
| `VenireEnergyHeaderHorizon` | `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`（约 L560–640，`VenireEnergyHeaderHorizon` + `_LuminousHorizonPainter`，`height = 3.0`、`MaskFilter.blur` dark `5.0` / light `4.0`、`alpha` dark `0.92` / light `0.72`、inner core `thickness * 0.55`、`VenireMotionTheme` 驱动 `AnimatedOpacity`） | `nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`（由 `components/chrome/VenireEnergyHeaderHorizon.tsx:1` 与 `components/chrome/index.ts:2` 转发；使用 `gaussianBoxAlpha` `0.5px` 扫描线模糊 + `createAnimatedValue` + `resolveVenireMotionSpec("contentState", ...)`） | `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecoratorsParts.tsx:148-206`（经 `index.ts:192` 导出为 `VenireExpressiveEnergyHeaderHorizon`）：扁平半透明带（`glowH = t + 4`、`alpha * 0.34`），无高斯模糊、无动效、静态 boolean props | **0 处引用**（`App.tsx`、`pages/`、`src/` 均未接入） | 重复导出且视觉与动效实现严重漂移；`expressive` 副本未接入 `useVenireMotion()` |
| `VenireEnergyOverlapBadge` (`OverlapBadge`) | `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart:168-420`（6 色族 `blue/red/yellow/green/violet/cyan`、4 层绘制、red `-12 - ignite*4` 度旋转、3-stop front 渐变 `[0, 0.58, 1.0]`、Back ∩ Front 径向点火核心、`0.9px` 玻璃边、`microIgnition` + `MouseRegion` hover） | `nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx`（`bleed = 8` 防止光晕裁切、6 色族几何与 `drawChromeGlyph`、`highContrast`、`focused` 环、`ignite?: () => number`） | `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx:335-420+`（经 `index.ts:193` 导出为 `VenireExpressiveEnergyOverlapBadge`）：无 bleed padding（光晕被 `w×h` 裁切）、用 `onPress` 替代 hover、增加 `Shape` 背景和 `nsh-m3` `Badge` 封装 | **已接入**：`nsh/workbench/pages/ptilo_recommend_page_sections.tsx:30,97` 渲染 `VenireEnergyOverlapBadge`（`icon="sparkle" family="green"`） | `chrome/VenireEnergyOverlapBadge.tsx:49` 声明了 `const hovered = signal(false)` 但**未绑定 `onPointerEnter`/`onPointerLeave` 也未接 `microIgnition` 弹簧/时序动画**，未外部传 `ignite` 时 hover 点火为死状态；且未通过 `useVenireMotion()` 门控 |

## 3. Rust Core / `nshm` 下沉边界盘点

- **Rust Core 已就绪**：`core/venire_state_core/src/domain/top_bar_config.rs` 已实现完整的框架无关 Crux 状态切片（`TopBarConfigEvent` → `TopBarConfigState` → `TopBarConfigEffect` → `TopBarConfigView`），包含单调递增 `revision: u64`、21 个作用域（`PTILO_TOP_BAR_PAGE_IDS`：19 个 Ptilo + `rossi:discover`、`rossi:bookshelf`）、`normalize_rules`、`partition_rules`、`move_rule`、`set_rule_placement`、`set_rule_shaped`、`set_all_shaped`、`MobileBubblePlacement`、宽容 JSON hydration 与单元测试。
- **`nshm` 桥接缺口**：在 `nsh/workbench/ext/venire-state-nshm/src/` 中检索 top-bar / horizon / overlap **0 个导出**（仅 `titlebar_gesture.rs:2` 有一处无关注释）。
- **TSX 越界现状**：`PtiloTopBarParts.tsx`、`src/topBarZoneAdapter.tsx` 与 `packages/site-shell/src/shell/ptilo_top_bar_config.ts` 仍在 TS/TSX 侧维护平行的规则归一化、分区与 `shaped` 连续分组逻辑，尚未切换为消费 Rust Core 通过 `nshm` 下发的不可变 `TopBarConfigView` 快照。

## 4. OpenSpec 对齐核查（`backlog/docs/specs/`）

- `navigation.md` (`doc-7`)：compact 布局需读取 `navigation.topBarHideOnScroll`，垂直滚动增量 `> 10` logical px 折叠顶栏，反向 `> 10` 或回顶展开，切换 workspace/tab 重置。`PtiloTopBar.tsx` **未接入**。
- `motion-tier-system.md` (`doc-6`)：`VenireMotionTier`（`off`/`reduced`/`standard`/`rich`）与 `respectSystemDisableAnimations`。`PtiloTopBar.tsx` 与 `energy/VenireEnergyHeaderHorizon.tsx` 已接入 `useVenireMotion()`；`expressive/VenireEnergyDecoratorsParts.tsx` Horizon 与 `chrome/VenireEnergyOverlapBadge.tsx` **未接入**。
- `reactive-action-glow.md` (`doc-11`)：主要作用域在媒体播放器；顶栏按钮当前未发出 glow scope（非阻塞信息项）。
- `venire-design-system-tactile-expressive.md` (`doc-13`)：桌面即时手感、无水波纹/hover 回弹、anchored popover 替代 BottomSheet。`PtiloTopBarParts.tsx` 已使用 `Menu presentation="popover"`，符合要求。

## 5. 现有截图与四联图清单（仅只读清点，未新采）

### `nsh/migration/screenshots/group_c_topbar_real/`
- `flutter/ptilo_real_topbar_recommend.png`（`10137 B`，R219e 记录 `1740x72`）
- `nsh/ptilo_real_topbar_recommend.png`（`17762 B`，R219e 记录 `1740x72`）
- `nsh/ptilo_real_topbar_framed.png`（`23419 B`，`1760x92`，尺寸不匹配排除）
- `nsh/real_topbar_mobile_585x1209.png`（`98261 B`，Jan 2 04:57）
- `nsh/real_topbar_shim_dark.png`（`247361 B`，Jan 2 04:57）
- `nsh/real_topbar_shim_light.png`（`312560 B`，Jan 2 04:57）
- `compare/ptilo_real_topbar_recommend_4panel.png`（`66583 B`，R216f/R219e 历史记录 `7020x128 RGB`、`MAE=2.60`、`Match(<=12)=96.3%`；**R187 备注警示**：`TopBarRealParity.tsx` 为硬编码调色板 harness，并非真实挂载 `PtiloTopBar`）
- `compare/r237_recommend_desktop_dark_4panel.png`（`8530118 B`，Dec 31 07:29）
- `compare/r237_recommend_mobile_dark_4panel.png`（`2545107 B`，Dec 31 07:29）
- `compare/r240g_topbar_mobile_4panel.png`（`1099923 B`，Jan 2 04:58）

### `flutter_latest/` 与 `nsh_latest/` 历史基线
- `flutter_latest/ptilo_topbar_energy_dark.png`（`114630 B`，`1920x440`）
- `flutter_latest/ptilo_topbar_energy_light.png`（`104669 B`，`1920x440`）
- `flutter_latest/ptilo_topbar_energy_dark_selected_ranking.png`（`112246 B`，`1920x440`）
- `flutter_latest/motion_topbar/t000..t300.png`（6 帧）
- `nsh_latest/ptilo_topbar_energy_dark.png`（`77058 B`，`960x220`，与 Flutter 存在 2× 倍率差）
- `nsh_latest/ptilo_topbar_energy_light.png`（`67882 B`，`960x220`）
- `nsh_latest/ptilo_topbar_energy_dark_selected_ranking.png`（`76702 B`）
- `nsh_latest/ptilo_topbar_expressive_dark.png`（`47562 B`）
- `nsh_latest/ptilo_topbar_expressive_light.png`（`44825 B`）
- `nsh_latest/motion_topbar/t000..t300.png`（6 帧）
- 现有 showcase/测试：`nsh/workbench/TopBarShowcase.{tsx,test.tsx}`、`nsh/workbench/TopBarMultiStateShowcase.{tsx,test.tsx}`

## 6. 可派发修复任务清单（按优先级，需待磁盘 >=5Gi 后执行构建与采样）

1. **P0 · `venire-state-nshm` 桥接 `top_bar_config.rs`（跨热点，需 coordinator 协调）**
   - 依据：`core/venire_state_core/src/domain/top_bar_config.rs` 已有完整 Crux 切片，但 `nsh/workbench/ext/venire-state-nshm/src/` 0 导出。
   - 目标：暴露 `TopBarConfigEvent` dispatch 与带单调 `revision` 的 `TopBarConfigView` 快照读取，消除 TSX 侧 `normalizeRules`/`partitionRules`/`shaped` 平行实现。
2. **P0 · 统一 `topBarZoneAdapter.tsx` 与 `PtiloTopBarParts.tsx` 的 `shaped` 与 `bubble` 逻辑**
   - 依据：`nsh/workbench/src/topBarZoneAdapter.tsx:66-86` 忽略 `entry.shaped`；`PtiloTopBarParts.tsx` `resolveConfiguredActions` 在空规则时误设 `shaped: true`，且未按 Flutter `beforeVisible + bubble + afterVisible` 拆分。
   - 目标：对齐 `vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart` 与 Rust Core `partition_rules`。
3. **P1 · 修复 `VenireEnergyOverlapBadge` hover 点火死状态与动效门控**
   - 依据：`nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx:49` 的 `hovered = signal(false)` 未绑定 pointer 事件，无 `microIgnition` 动画，无 `useVenireMotion()` 门控。
   - 目标：绑定 `onPointerEnter`/`onPointerLeave` 并通过 `useVenireMotion()` 驱动点火过渡。
4. **P1 · 补齐 `PtiloTopBar` 交互与 Spec 缺口**
   - 依据：`PtiloTopBar.tsx` 未绑定 `onOpenCustomize` 长按/右键手势与 `onLongPressAnchored`；`PtiloInlineSearchPillView` 为只读 Chip 而非可编辑 `SearchBar`；缺少 `navigation.topBarHideOnScroll`（`doc-7`，`> 10` logical px）折叠契约。
   - 目标：逐项对齐 `ptilo_top_bar.dart` 与 `backlog/docs/specs/navigation.md`。
5. **P2 · 收敛 Horizon 与 OverlapBadge 的 `expressive/` 重复导出（涉及 `index.ts` 热点，需 coordinator）**
   - 依据：`components/expressive/VenireEnergyDecoratorsParts.tsx:148-206` 与 `components/expressive/VenireEnergyDecorators.tsx:335-420+` 与规范版存在模糊、bleed 与动效漂移；`VenireEnergyHeaderHorizon` 在 workbench 当前 0 处引用。
   - 目标：评估废弃或改为转发规范实现，统一由 `energy/` 与 `chrome/` 提供单一来源。
6. **P2 · 释放磁盘后补跑真实组件测试与同倍率四联图**
   - 目标：用真实挂载 `PtiloTopBar`（非硬编码 `TopBarRealParity.tsx`）补采桌面/移动端、Dark/Light、`2×` 同尺寸原图与 `motion_topbar` filmstrip，重新用 `compare_parity.py` 实测 `MAE` / `Match(<=12)` 后再评估是否保留 `NSH-8` 的 `VERIFIED` 标记。

## 7. 未验证项（磁盘 `<5Gi` 阻塞）

- Cargo 编译与 `core/venire_state_core` 单元测试未执行
- `nsh test --target macos --offline TopBarShowcase.test.tsx` / `TopBarMultiStateShowcase.test.tsx` 未执行
- 本轮新截图采样与 `compare_parity.py` 四联图生成未执行
- `r237_*` / `r240g_*` / `real_topbar_*` 仅确认文件存在与字节大小，未重新读取像素尺寸或重算 MAE/Match
