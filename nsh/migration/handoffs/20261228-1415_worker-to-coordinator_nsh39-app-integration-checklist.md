# Coordinator 单次原子合入清单：NSH-39 全局自定义系统 + Expressive/DynamicColor

- **Date**: 2026-12-28 14:15
- **Round**: `V28-NSH39-CHECKLIST-R15`
- **From**: worker (`group-customization-systems`)
- **To**: coordinator（唯一集成 owner）
- **Mode**: **只读文档**（未修改 `App.tsx`、`venire-ui/src/index.ts`、`theme.json`、`ledger/`、`vendor/`、`flutter/`）

## 0. 各独立沙盒最新已验证状态（实测口径）

| 模块 | 独立沙盒 / 测试 | 结果 |
| --- | --- | --- |
| **TopBar** | `nsh/workbench/TopBarMultiStateShowcase.{tsx,test.tsx}` | **`2/2` 全绿（exit 0）** |
| **Dock 与导航** | `nsh/workbench/DockCustomizerShowcase.{tsx,test.tsx}` | **`2/2` 全绿（exit 0）** |
| **卡片密度与瀑布流列数** | `nsh/workbench/CardDensityCustomizerShowcase.{tsx,test.tsx}` | **`2/2` 全绿（exit 0）** |
| **设置动态舞台预览** | `nsh/workbench/SettingsStagePreviewShowcase.{tsx,test.tsx}` | **`3/3` 全绿（exit 0）** |
| **形状系统（35 M3E 形状）** | `nsh/workbench/ShapeCustomizerShowcase.{tsx,test.tsx}` | R13 已落盘，待本机补跑确认（不阻断合入） |
| **详情页自定义（SideDrawer + ControlDial）** | `nsh/workbench/DetailCustomizerPreviewShowcase.{tsx,test.tsx}` | 已落盘，建议合入前由原 owner 确认 `emeraldMist` / `teal` 类型无报错 |
| **Widget Board（NSH-37）** | `nsh/workbench/WidgetBoardShowcase.{tsx,test.tsx}` | `8/8` passed（exit 0），macOS headless `8/8` passed（来源 `20261228-1305` handoff） |

---

## 1. `nsh/packages/venire-ui/src/index.ts` 最小 re-export diff

当前 `index.ts` 仅导出至 `MeTinyBadge`（34 行），**未**导出 `expressive/`、`widget_board/`、`detail/detail_customizer_contract` 与 `discover/PtiloMasonryGrid`。建议 `coordinator` 在文件末尾一次性追加：

```ts
// === NSH-39 / NSH-37 原子合入 ===
export * from "./components/expressive";
export * from "./components/widget_board";
export * from "./components/detail/detail_customizer_contract";
export {
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  PtiloMasonryGrid,
  computeAdaptiveColumnCount,
  computePtiloAspectRatio,
  distributePtiloMasonryColumns,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
  type PtiloMasonryCellGeometry,
  type PtiloMasonryGridProps,
} from "./components/discover/PtiloMasonryGrid";
```

> 说明：`components/expressive/index.ts` 已包含 `expressive_theme`、`expressive_motion`、`expressive_shapes`、`VenireFloatingDock`、`VenireSettingsToggleList`、`VenireControlDial`、`VenireNonModalSideDrawer` 等全量导出，无需重复逐项列举。

---

## 2. `nsh/workbench/App.tsx` 精确导入路径与最小 diff 建议

### 2.1 顶部导入追加（接现有 `import` 块后）

```ts
// 1) Expressive Theme / DynamicColor / Motion / Shape Scope
import {
  VenireExpressiveThemeProvider,
  VenireMotionScope,
  VenireShapeScope,
  VenireFloatingDock,
  VenireSettingsToggleList,
  VenireControlDial,
  VenireNonModalSideDrawer,
  createVenireShapeConfigFromKeyValues,
  type VenirePalettePreset,
  type VenireDockDestination,
} from "../packages/venire-ui/src/components/expressive";

// 2) Dock 自定义持久化契约（复用 Showcase 导出，或抽至 shared store）
import {
  K_DOCK_COLLAPSED_KEY,
  K_DOCK_LABEL_MODE_KEY,
  K_DOCK_SHOW_HUB_KEY,
  type DockCustomizationConfig,
  readDockCustomizationFromStore,
  saveDockCustomizationToStore,
} from "./DockCustomizerShowcase";

// 3) 形状系统持久化契约
import {
  readShapeConfigFromStore,
  saveShapeConfigToStore,
} from "./ShapeCustomizerShowcase";

// 4) 卡片密度与瀑布流列数持久化契约
import {
  readCardDensityFromStore,
  saveCardDensityToStore,
} from "./CardDensityCustomizerShowcase";

// 5) 详情页自定义契约（Sidebar Inspector + ControlDial）
import {
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_FREYA_KEYS,
  type PtiloDetailCustomizerConfig,
} from "../packages/venire-ui/src/components/detail/detail_customizer_contract";

// 6) Settings 动态舞台（可选：按需在 PtiloSettingsPage 或调试入口挂接）
// 复用 SettingsStagePreviewShowcase.tsx 内 StageShowcaseInner / VenireSettingsToggleList + nsh-m3 ButtonGroup
```

### 2.2 根 Shell 包裹（`App()` `return (...)` 最外层）

当前 `App.tsx` 最外层直接返回 `<View class="flex-1 relative" style={{ backgroundColor: bg() }}>`。建议外层依次包裹三层全局 Scope（均已对接 `sharedStore`）：

```tsx
const themeSeed = () => sharedStore.resolveThemeSeedConfig();
const shapeConfig = () => readShapeConfigFromStore(sharedStore);

return (
  <VenireExpressiveThemeProvider
    preset={themeSeed().preset as VenirePalettePreset}
    customSeedColor={themeSeed().customSeedColor}
    amoledBlack={themeSeed().amoledBlack}
    appearanceOverride={isDark() ? "dark" : "light"}
  >
    <VenireMotionScope>
      <VenireShapeScope config={shapeConfig()}>
        {/* 保持现有 <View class="flex-1 relative" style={{ backgroundColor: bg() }} onLayout={...}> 不变 */}
      </VenireShapeScope>
    </VenireMotionScope>
  </VenireExpressiveThemeProvider>
);
```

> **DynamicColor 接线要点**：`freyaSharedStore.ts` 已内置 `resolveThemeSeedConfig(systemAccent?)`（优先级：`customSeedColor > preset > systemAccent > ptiloSage`），`App.tsx` 只需传入 `preset`、`customSeedColor`、`amoledBlack`、`appearanceOverride` 即可自动联动 `appearance.useDynamicColor` / `appearance.customSeedColor` / `appearance.blackTheme` / `appearance.activeThemePresetId`。

### 2.3 TopBar 接线（最小改动）

当前 `App.tsx` **已**引入 `PtiloTopBar`、`PtiloTopBarCustomizerPanel`、`K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY` 与 `saveTopBarCustomizationToStore`：
- 将 `topCustomizerOpen()` 弹层保留现状；
- **待补项**：`PtiloVirtualTopBarSettingsPanel` 目前仅渲染 `PTILO_TOP_BAR_PAGE_IDS.slice(0, 8)`（8/19），建议后续在 `ptilo_top_bar_editor.tsx` 移除 `.slice(0, 8)` 或提供搜索筛选以覆盖全部 19 页。

### 2.4 Mobile Floating Dock 接线（替换 `<VenireEnergyFloatingDock />` 或并行开关）

在 `App.tsx` 移动端分支（`isCompact()`，`~L674`）：

```tsx
const dockConfig = () => readDockCustomizationFromStore(sharedStore);

<VenireFloatingDock
  destinations={mobileDockTabs().map((d) => ({
    id: d.id,
    label: d.label,
    // iconSource 按需从 nsh-m3/icons/rounded 映射
  }))}
  selectedId={selectedNav()}
  onSelect={handleSelectNav}
  labelMode={dockConfig().labelMode}
  collapsed={dockConfig().collapsed}
/>
```

> 注：若仍需保留 `VenireEnergyFloatingDock` 的 Glyph/Energy 视觉皮肤，可在 `sharedStore` 旁保留 feature flag（默认切到配置驱动的 `labelMode`/`collapsed`），待真机 4-Panel 像素对账通过后移除旧组件。

### 2.5 CardDensity / Waterfall 列数透传

在 `renderDiscoverWorkspace` / `renderRecommendWorkspace` / `renderFollowingWorkspace` / `renderLibraryWorkspace` 中：
- 从 `const cardDensity = () => readCardDensityFromStore(sharedStore);` 读取 `layoutMode` / `aspectMode` / `infoStyle` / `densityOffset` / `gridSpacingDp` / `cornerRadiusDp` / `cardMinWidthDp`；
- 透传至各页内部的 `<PtiloMasonryGrid>`（当前 `freyaSharedStore.ts` 已暴露 `cardCornerRadiusDp()` 与 `cardGridSpacingDp()`，其余 5 键均走 `stringValue` / `numberValue`）。

### 2.6 DetailCustomizer（桌面侧抽屉 + 移动转盘）

在 `App.tsx` 详情页分支（`currentDetailData() && activeDetailArtwork()`，`~L607`）：
- 桌面态（`!isCompact()`）外包 `<VenireNonModalSideDrawer>` 承载自定义面板 / 完整评论侧栏；
- 移动态（`isCompact()`）叠加 `<VenireControlDial>` 绑定 `PTILO_DETAIL_FREYA_KEYS.controlDialBindings`；
- **建议**：先保持 `PtiloImageDetailPage` 主体不动，通过右上角「自定义」入口打开 `DetailCustomizer` 抽屉并写回 `~/.freya/`。

### 2.7 SettingsDynamicStage

在 `renderSettingsWorkspace`（`PtiloSettingsPage`）内：
- 复用 `SettingsStagePreviewShowcase.tsx` 的三态切换（`引线 / 画布 / 列表`）与 `VenireSettingsToggleList`；
- 直接绑定 `sharedStore.setSettingValue(...)`（无须再建临时状态 store）。

---

## 3. `~/.freya/` 持久化键总表（单源校验）

| 作用域 | Key | 来源 |
| --- | --- | --- |
| **DynamicColor / 主题** | `appearance.themeMode` / `appearance.brightness` / `appearance.themePackId` / `appearance.activeThemePresetId` / `appearance.useDynamicColor` / `appearance.customSeedColor` / `appearance.blackTheme` | `freyaSharedStore.ts` |
| **TopBar** | `navigation.topBarCustomization` / `navigation.mobileBubblePlacement` | `ptilo_top_bar_config.ts` |
| **Dock** | `navigation.mobileDockTabOrder` / `navigation.mobileDockHiddenTabs` / `navigation.mobileDockLabelMode` / `navigation.mobileDockCollapsed` / `navigation.mobileDockShowHub` | `freyaSharedStore.ts` + `DockCustomizerShowcase.tsx` |
| **Shape（35 形状）** | `appearance.shapeMorphEnabled` / `appearance.shapeRandomTrigger` / `appearance.shapeRandomIntervalSeconds` / `appearance.shapeFixedHeroPreset` / `appearance.shapeApply{Avatars,Hero,EmptyStates,Badges,MediaAccents}` | `expressive_shapes.tsx` |
| **CardDensity** | `cards.feedLayoutMode` / `cards.aspectMode` / `cards.infoStyle` / `cards.densityOffset` / `cards.cardCornerRadiusDp` / `cards.cardGridSpacingDp` / `cards.cardMinWidthDp` | `freyaSharedStore.ts` + `CardDensityCustomizerShowcase.tsx` |
| **DetailCustomizer** | `PTILO_DETAIL_FREYA_KEYS.{toolbarCustomization,controlDialBindings,sideDrawerConfig}` | `detail_customizer_contract.ts` |

---

## 4. `coordinator` 合入后唯一验证序列

```bash
cd nsh/workbench
nsh check --offline
nsh test --offline TopBarMultiStateShowcase.test.tsx
nsh test --offline DockCustomizerShowcase.test.tsx
nsh test --offline CardDensityCustomizerShowcase.test.tsx
nsh test --offline ShapeCustomizerShowcase.test.tsx
nsh test --offline SettingsStagePreviewShowcase.test.tsx
```

---

## 5. 约束遵守确认

- 本轮仅新增本 handoff 文件（只追加）。
- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
