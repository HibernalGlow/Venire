# V28-BIG-NSH32-39-CUSTOM-FINAL-R37 Handoff（合入清单总审）

- **时间**: 2026-12-29 01:25
- **任务包**: `V28-BIG-NSH32-39-CUSTOM-FINAL-R37`（`NSH-32` / `NSH-39`）
- **定位**: 汇总 `top_bar`、`dock`、`shape`、`card_density` 四套自定义系统与 `freyaSharedStore.ts` 的全部导出、42 个持久化键、以及 `App.tsx` 接线 Checklist，供协调者/主干合入执行。
- **约束遵守**: 未执行 `git commit`；**未修改 `App.tsx`**（仅只读检索确认接线现状），也未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. `freyaSharedStore.ts` 完整导出清单

- **类型导出（6 个）**:
  - `PtiloNavTabId`、`TopBarHeaderItemRule`、`TopBarZoneConfig`、`TopBarCustomizationConfig`、`FreyaBackendAdapter`、`FreyaSharedStore`
- **工厂函数导出（1 个）**:
  - `createFreyaSharedStore(adapter?: FreyaBackendAdapter)`
- **返回对象成员（共 65 个）**:
  - **响应式状态信号（8）**: `hydrated`, `snapshot`, `kvCache`, `workspaces`, `orderedWorkspaces`, `activeWorkspaceId`, `activeWorkspace`, `sessions`
  - **通用读取（4）**: `stringValue`, `boolValue`, `numberValue`, `hasKey`
  - **主题与外观（7）**: `isDark`, `uiThemeStyle`, `useDynamicColor`, `themePreset`, `customSeedColor`, `amoledBlack`, `resolveThemeSeedConfig`
  - **导航与布局（1）**: `sidebarExpanded`
  - **Shape 系统（5）**: `shapeConfig`, `shapeMorphEnabled`, `shapeRandomTrigger`, `shapeRandomIntervalSeconds`, `shapeFixedHeroPreset`
  - **Card 密度与布局（8）**: `cardCornerRadiusDp`, `cardGridSpacingDp`, `cardLayoutMode`, `cardAspectMode`, `cardInfoStyle`, `cardDensityOffset`, `cardMinWidthDp`, `cardDensityConfig`
  - **详情与浏览（5）**: `detailSidebarWidthDp`, `detailModuleOrder`, `autoLoadMoreRecommendations`, `recommendedArtistsRefreshOnEnter`, `recommendRefreshOnEnter`
  - **解析器（8）**: `resolveDesktopDestinations`, `resolveMobileDockTabs`（默认 **`includeWulfperl = false`**，L678）, `resolveTopBarCustomization`, `resolveTopBarConfigForPage`, `resolveTopBarTabs`, `sidebarWorkspaces`, `popoverWorkspaces`, `resolveStartupTab`
  - **水合与通用写入（5）**: `applySnapshot`, `hydrate`, `setSettingValue`, `setDarkMode`, `setSidebarExpanded`
  - **Shape 写入（2）**: `setShapeConfig`, `resetShapeConfig`
  - **Card 写入（8）**: `setCardCornerRadiusDp`, `setCardGridSpacingDp`, `setCardLayoutMode`, `setCardAspectMode`, `setCardInfoStyle`, `setCardDensityOffset`, `setCardMinWidthDp`, `setCardDensityConfig`
  - **Schema v1 导出/导入（2）**: `exportCustomizersSnapshot`, `importCustomizersSnapshot`
  - **工作区与会话（2）**: `saveSession`, `switchActiveWorkspace`

## 2. 四套自定义系统与 `freyaSharedStore.ts` 持久化键总表（42 键）

| 领域 | 持久化键 | 说明 / 约束 |
| --- | --- | --- |
| **top_bar** (2) | `navigation.topBarCustomization`, `navigation.mobileBubblePlacement` | `version: 1`；非法枚举回退 `"compact"` / `"visible"` / `"floatingAboveDock"`；未知页面回退 `defaultConfig` |
| **dock** (7 + 2 profile + 1 site-scoped) | `navigation.mobileDockTabOrder`, `navigation.mobileDockHiddenTabs`, `navigation.mobileDockLabelMode`, `navigation.mobileDockCollapsed`, `navigation.mobileDockShowHub`, `navigation.dockTabOrder`, `navigation.dockHiddenTabs`, `navigation.siteDockLayouts`, `ptiloExtensions.desktopDockProfile`, `ptiloExtensions.mobileDockProfile` | 非 `ptilo` 工作区读 `siteDockLayouts[ws.id]`；移动端默认 `includeWulfperl = false` 过滤 `wulfperl`；最多 5 项 |
| **shape** (9) | `appearance.shapeMorphEnabled`, `appearance.shapeRandomTrigger`, `appearance.shapeRandomIntervalSeconds`, `appearance.shapeFixedHeroPreset`, `appearance.shapeApplyAvatars`, `appearance.shapeApplyHero`, `appearance.shapeApplyEmptyStates`, `appearance.shapeApplyBadges`, `appearance.shapeApplyMediaAccents` | `randomIntervalSeconds` 钳制 `[5, 300]`，非有限数忽略 |
| **card_density** (7) | `cards.feedLayoutMode`, `cards.aspectMode`, `cards.infoStyle`, `cards.densityOffset`, `cards.cardCornerRadiusDp`, `cards.cardGridSpacingDp`, `cards.cardMinWidthDp` | `"grid"` → `"masonry"`；`densityOffset [-1, 2]`、`cardCornerRadiusDp [0, 32]`、`cardGridSpacingDp [4, 24]`、`cardMinWidthDp [140, 320]`；导入兼容 `layoutMode`/`cornerRadiusDp`/`gridSpacingDp` 别名 |
| **主题 / 外观** (7) | `appearance.themeMode`, `appearance.brightness`, `appearance.themePackId`, `appearance.useDynamicColor`, `appearance.activeThemePresetId`, `appearance.customSeedColor`, `appearance.blackTheme` | 种子优先级：`customSeedColor > explicit preset > systemAccent > ptiloSage (#5D7A44)` |
| **详情 / 浏览 / 侧栏** (7) | `navigation.sidebarExpanded`, `detail.sidebarWidthDp`, `detail.moduleOrder`, `detail.toolbarCustomization.contexts.following.moduleOrder`, `browsing.autoLoadMoreRecommendations`, `browsing.recommendedArtistsRefreshOnEnter`, `browsing.recommendRefreshOnEnter` | `ptiloAccount` 在 `flattenKv`、`applySnapshot`、`importCustomizersSnapshot` 均强制剥离 |

## 3. `App.tsx` 合入接线 Checklist

> 只读核查结果：`nsh/workbench/src/App.tsx` 当前对 `createFreyaSharedStore`、`resolveMobileDockTabs`、`resolveDesktopDestinations`、`resolveTopBar*`、`shapeConfig`、`cardDensity*`、`exportCustomizersSnapshot`、`importCustomizersSnapshot` 均 **无引用（0 matches）**，需由主干合入协调者按下列顺序一次性接线：

- [ ] **实例化与启动水合**: 在 `App.tsx` 顶层创建单一 `store = createFreyaSharedStore()`，启动时调用 `await store.hydrate()`，并以返回值 `startupTab` 初始化路由。
- [ ] **主题与动态取色**: 用 `store.isDark()`、`store.uiThemeStyle()`、`store.resolveThemeSeedConfig(systemAccent)` 驱动全局主题 Token / AMOLED 切换，并在设置开关处绑定 `store.setDarkMode`。
- [ ] **桌面侧栏与工作区切换**: 使用 `store.resolveDesktopDestinations()`（桌面端默认 `includeWulfperl = true`）、`store.sidebarWorkspaces()`、`store.popoverWorkspaces()`、`store.sidebarExpanded()` / `store.setSidebarExpanded`，切换站点调用 `store.switchActiveWorkspace(id, currentPatch)`。
- [ ] **移动端 Dock（关键契约）**: 调用 `store.resolveMobileDockTabs()` **保持默认 `includeWulfperl = false`**，严禁在移动端硬编码传入 `true`；标签模式/折叠/Hub 开关绑定 `navigation.mobileDock*`。
- [ ] **TopBar 自定义区与气泡位置**: 使用 `store.resolveTopBarConfigForPage(pageId)` 与 `store.resolveTopBarTabs()` 渲染顶部栏，将编辑器保存动作写入 `navigation.topBarCustomization` 与 `navigation.mobileBubblePlacement`。
- [ ] **Shape 系统**: 将 `store.shapeConfig()` 注入 Expressive 容器，设置页绑定 `store.setShapeConfig` / `store.resetShapeConfig`。
- [ ] **Card 密度与布局**: 将 `store.cardDensityConfig()` 透传至瀑布流/网格组件，设置页绑定 `store.setCardDensityConfig`。
- [ ] **配置导入/导出入口**: 绑定 `store.exportCustomizersSnapshot()` 与 `store.importCustomizersSnapshot(raw)`（自动处理 v0 迁移、字段钳制与 `ptiloAccount` 剥离）。
- [ ] **后续可选减重**: 按 R36 方案将 `freyaSharedStore.ts`（1,358 行）拆出 `freyaStoreKv.ts` / `freyaStoreCustomizers.ts` / `freyaStoreNav.ts`，主文件可降至 ~798 行且导出签名不变。

## 4. R29–R37 交接链路

- R29: `20261229-0045_group-p0-topcustom-to-coordinator_v28-big-nsh34-topbar-full-r29.md`
- R31: `20261229-0055_group-customization-systems-to-coordinator_v28-big-nsh34-39-custom-r31.md`
- R32: `20261229-0100_group-customization-systems-to-coordinator_v28-big-nsh39-storekeys-r32.md`
- R33: `20261229-0105_group-customization-systems-to-coordinator_v28-fix-freyastore-ts-r33.md`
- R34: `20261229-0108_group-customization-systems-to-coordinator_v28-big-nsh32-39-roundtrip-r34.md`
- R35: `20261229-0115_group-customization-systems-to-coordinator_v28-big-nsh32-39-export-r35.md`
- R36: `20261229-0120_group-customization-systems-to-coordinator_v28-big-nsh32-39-store-clean-r36.md`
- R37: 本文件

## 5. 待宿主机 / Zeron 合入验证命令

```bash
nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx TopBarMultiStateShowcase.test.tsx
```
