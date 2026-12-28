# V28-BIG-NSH32-39-SETTINGS-MAP-R38 Handoff（`~/.freya/` 键值与 `freyaSharedStore.ts` 完整映射总表）

- **时间**: 2026-12-29 01:30
- **任务包**: `V28-BIG-NSH32-39-SETTINGS-MAP-R38`（`NSH-32` / `NSH-39`）
- **对照源**:
  - `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`FREYA_PTILO_DEFAULTS`）
  - `nsh/workbench/src/freyaSharedStore.ts`（42 个持久化键）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. 完整映射总表（键名 · 默认值 · 作用域 · 移动端裁剪/回退规则）

### A. 主题与外观（`appearance.*`）

| 键名 | `freya_defaults.ts` 默认值 | `freyaSharedStore.ts` 读取/写入 | 作用域 | 移动端裁剪 / 回退规则 |
| --- | --- | --- | --- | --- |
| `appearance.themeMode` | `FREYA_PTILO_DEFAULTS.appearance.themeMode = "calm_m3e"`（Rossi 为 `"dark"`） | `isDark()` 优先读本键，回退 `appearance.brightness`；`setDarkMode()` 写 `"dark"\|"light"` | 全局 | `"light"` → `false`，其余一律视为 `true`（暗色） |
| `appearance.brightness` | `"dark"` | `isDark()` 二级回退 | 全局 | 同上 |
| `appearance.themePackId` | 未单独列（注释为 `"material_3_expressive"`，Rossi 为 `"venire_energy"`） | `uiThemeStyle()` | 全局 | `"venire_energy"\|"energy"` → `"energy"`；`"material_3_expressive"\|"calm_m3e"` → `"calm_m3e"`；否则回退 `FREYA_PTILO_DEFAULTS.appearance.themeMode` |
| `appearance.useDynamicColor` | `false` | `useDynamicColor()` | 全局 | 非布尔回退 `false`；`energy` 模式下被强制覆盖 |
| `appearance.activeThemePresetId` | `"system"` | `themePreset()` | 全局 | 未知预设回退 `"ptiloSage"`（`#5D7A44`） |
| `appearance.customSeedColor` | 无 | `customSeedColor()` | 全局 | 仅接受 6 位 `#RRGGBB`，否则 `null` 并回退 |
| `appearance.blackTheme` | `false` | `amoledBlack()` | 全局 | 字符串 `"true"/"false"` 可解析，其余回退 `false` |

### B. Shape 系统（`appearance.shape*`）

| 键名 | `freya_defaults.ts` | `freyaSharedStore.ts` | 作用域 | 移动端裁剪 / 回退规则 |
| --- | --- | --- | --- | --- |
| `appearance.shapeMorphEnabled` | `true` | `shapeConfig()` / `setShapeConfig()` | 全局 | 非布尔回退 `true` |
| `appearance.shapeRandomTrigger` | 无（`DEFAULT_VENIRE_SHAPE_CONFIG` 兜底） | `shapeConfig()` / `setShapeConfig()` | 全局 | 仅接受 `"ON_LAUNCH"\|"PERIODIC"\|"FIXED"`，否则回退 `"ON_LAUNCH"` |
| `appearance.shapeRandomIntervalSeconds` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 钳制 `[5, 300]`；导入遇 `NaN`/`Infinity` 忽略不写入 |
| `appearance.shapeFixedHeroPreset` | `fixedHeroShape: "CLOVER_4_LEAF"`（Rossi `"cookie12Sided"`） | `shapeConfig()` / `setShapeConfig()` | 全局 | ⚠️ 键名差异：defaults 为 `fixedHeroShape`，store 为 `shapeFixedHeroPreset`；空字符串忽略 |
| `appearance.shapeApplyAvatars` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 非布尔回退 `DEFAULT_VENIRE_SHAPE_CONFIG` |
| `appearance.shapeApplyHero` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 同上 |
| `appearance.shapeApplyEmptyStates` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 同上 |
| `appearance.shapeApplyBadges` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 同上 |
| `appearance.shapeApplyMediaAccents` | 无 | `shapeConfig()` / `setShapeConfig()` | 全局 | 同上 |

### C. 导航、Dock 与 TopBar（`navigation.*` & `ptiloExtensions.*`）

| 键名 | `freya_defaults.ts` | `freyaSharedStore.ts` | 作用域 | 移动端裁剪 / 回退规则 |
| --- | --- | --- | --- | --- |
| `navigation.sidebarExpanded` | `false` | `sidebarExpanded()` / `setSidebarExpanded()` | 全局 | 仅桌面侧栏使用 |
| `navigation.dockTabOrder` | `["recommend","discover","following","search","me","settings"]` | `resolveDesktopDestinations()` | 全局（`ptilo`） | 桌面端默认 `includeWulfperl = true`；空数组回退 `"recommend"` |
| `navigation.dockHiddenTabs` | `["ranking","library","keep","watchLater","quickReview","stats","downloads"]` | `resolveDesktopDestinations()` | 全局（`ptilo`） | `browser` 默认隐藏（除非显式在 `rawOrder` 中） |
| `navigation.mobileDockTabOrder` | `["recommend","discover","following","me"]` | `resolveMobileDockTabs()` | 全局（`ptilo`） | **核心规则**：默认 `includeWulfperl = false` 过滤 `wulfperl`；最多保留 **5 项**；`cyan` 映射为 `blue`；空结果回退 defaults |
| `navigation.mobileDockHiddenTabs` | `["ranking","search","library","keep","watchLater","quickReview","stats","downloads","settings"]` | `resolveMobileDockTabs()` | 全局（`ptilo`） | 同上 |
| `navigation.siteDockLayouts` | 无 | `siteDockLayoutFor(ws)` | **站点级**（非 `ptilo` 工作区） | 按 `ws.id` 读取 `{ dockTabOrder, dockHiddenTabs, mobileDockTabOrder, mobileDockHiddenTabs }`；移动端仍强约束 `includeWulfperl = false` |
| `ptiloExtensions.desktopDockProfile` | 无 | `resolveDockProfileIds` / `Hidden` | 全局 | 仅当 `navigation.dockTabOrder` 缺失时作为二级回退 |
| `ptiloExtensions.mobileDockProfile` | 无 | `resolveDockProfileIds` / `Hidden` | 全局 | 仅当 `navigation.mobileDockTabOrder` 缺失时作为二级回退 |
| `navigation.mobileDockLabelMode` | 无 | `export/importCustomizersSnapshot` | 全局 | 仅接受 `"always"\|"iconOnly"\|"selectedOnly"`，非法回退 `"selectedOnly"` |
| `navigation.mobileDockCollapsed` | 无 | `export/importCustomizersSnapshot` | 全局 | 默认 `false` |
| `navigation.mobileDockShowHub` | 无 | `export/importCustomizersSnapshot` | 全局 | 默认 `true` |
| `navigation.mobileBubblePlacement` | `"IN_TOP_BAR"` | `export/importCustomizersSnapshot` | 全局 | ⚠️ 枚举格式差异：defaults 为 `"IN_TOP_BAR"`，store 仅接受 `"inTopBar"\|"inBottomDock"\|"floatingAboveDock"`，非法回退 `"floatingAboveDock"` |
| `navigation.topBarCustomization` | `topBar.*`（`mergeHeaderRows: true`, `showSearchBox: true`, `tabDisplayMode: "compact"`） | `resolveTopBarCustomization()` / `resolveTopBarConfigForPage()` | 全局 + 按 `pageId` 覆写 | 非法 `tabDisplayMode` 回退 `"compact"`；非法 `placement` 回退 `"visible"`；空白 `id` 过滤并去重；未知 `pageId` 回退 `defaultConfig` |

### D. 卡片密度与布局（`cards.*`）

| 键名 | `freya_defaults.ts` | `freyaSharedStore.ts` | 作用域 | 移动端裁剪 / 回退规则 |
| --- | --- | --- | --- | --- |
| `cards.feedLayoutMode` | `"masonry"` | `cardLayoutMode()` / `setCardLayoutMode()` | 全局 | `"grid"` → `"masonry"`；导入兼容别名 `layoutMode` |
| `cards.aspectMode` | `cardAspectMode: "MASONRY"` | `cardAspectMode()` / `setCardAspectMode()` | 全局 | ⚠️ 键名与大小写差异：defaults 为 `cardAspectMode: "MASONRY"`，store 为 `aspectMode: "masonry"`；仅接受 `"square"\|"portrait"\|"landscape"\|"masonry"` |
| `cards.infoStyle` | `"overlay"` | `cardInfoStyle()` / `setCardInfoStyle()` | 全局 | 仅接受 `"overlay"\|"below"\|"minimal"`，非法回退 `"overlay"` |
| `cards.densityOffset` | 无 | `cardDensityOffset()` / `setCardDensityOffset()` | 全局 | 钳制 `[-1, 2]`，默认 `0` |
| `cards.cardCornerRadiusDp` | `8` | `cardCornerRadiusDp()` / `setCardCornerRadiusDp()` | 全局 | 钳制 `[0, 32]`；导入兼容别名 `cornerRadiusDp` |
| `cards.cardGridSpacingDp` | `12` | `cardGridSpacingDp()` / `setCardGridSpacingDp()` | 全局 | 经 `resolvePtiloGridSpacing` 归一（`[4, 24]`）；导入兼容别名 `gridSpacingDp` |
| `cards.cardMinWidthDp` | `210` | `cardMinWidthDp()` / `setCardMinWidthDp()` | 全局 | ⚠️ 回退源差异：store 回退 `PTILO_WATERFALL_MIN_WIDTH_DEFAULT` 而非 `FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp`；钳制 `[140, 320]` |

### E. 详情与浏览（`detail.*` & `browsing.*`）

| 键名 | `freya_defaults.ts` | `freyaSharedStore.ts` | 作用域 | 移动端裁剪 / 回退规则 |
| --- | --- | --- | --- | --- |
| `detail.sidebarWidthDp` | `444` | `detailSidebarWidthDp()` | 全局 | 非有限数回退 `444`（窄屏由 `autoAdaptNarrowWidth` 处理） |
| `detail.toolbarCustomization.contexts.following.moduleOrder` | 注释引用源 | `detailModuleOrder()` 优先读取 | 全局 | 解析为空则回退 `detail.moduleOrder` |
| `detail.moduleOrder` | `["identity","tags","comments","artistMore","related","stats"]` | `detailModuleOrder()` 二级回退 | 全局 | 支持 JSON 字符串/CSV，为空回退 defaults |
| `browsing.autoLoadMoreRecommendations` | 无 | `autoLoadMoreRecommendations()` | 全局 | 默认 `false` |
| `browsing.recommendedArtistsRefreshOnEnter` | 无 | `recommendedArtistsRefreshOnEnter()` | 全局 | 默认 `false` |
| `browsing.recommendRefreshOnEnter` | 无 | `recommendRefreshOnEnter()` | 全局 | 默认 `false` |

### F. 敏感字段与未接线 Defaults 备注

- **强制剥离字段**: `ptiloAccount` 在 `flattenKv`、`applySnapshot`、`importCustomizersSnapshot` 三处均被无条件剔除，绝不进入导出快照或前端缓存。
- **已发现待协调差异（3 处）**:
  1. `navigation.mobileBubblePlacement`：`freya_defaults.ts` 使用 `"IN_TOP_BAR"`，而 `freyaSharedStore.ts` 期望 `"inTopBar" | "inBottomDock" | "floatingAboveDock"`。
  2. `cards.cardAspectMode` vs `cards.aspectMode`：defaults 为大驼峰键 + 大写值 `"MASONRY"`，store 为 `cards.aspectMode` + 小写值 `"masonry"`。
  3. `appearance.fixedHeroShape` vs `appearance.shapeFixedHeroPreset`：defaults 与 store 命名不同，后续合入 `App.tsx` 或 Rust KV 映射时需统一。
- **`freya_defaults.ts` 中尚未进入 `freyaSharedStore.ts` 的分组**: `search.*`、`download.*`、`quickReview.*`、`comicReader.*`、`novelReader.*`、`localRanking.*`（按需由各业务模块直接读取或后续纳入 store）。
