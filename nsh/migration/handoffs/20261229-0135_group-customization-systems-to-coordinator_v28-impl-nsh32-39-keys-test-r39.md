# V28-IMPL-NSH32-39-KEYS-TEST-R39 Handoff（默认值对齐修复与补测）

- **时间**: 2026-12-29 01:35
- **任务包**: `V28-IMPL-NSH32-39-KEYS-TEST-R39`（`NSH-32` / `NSH-39` 实作）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；严格保留 `resolveMobileDockTabs(..., includeWulfperl = false)` 与 100% 导出兼容。

## 1. 修复的默认值与枚举不一致（`nsh/workbench/src/freyaSharedStore.ts`）

对照 R38 映射总表与 `PtiloMasonryGrid.tsx` 核查：
- `PTILO_WATERFALL_MIN_WIDTH_DEFAULT` 已确认等于 `210`，与 `FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp` 一致（无需修改）。
- 新增纯函数 `parseBubblePlacement(raw)` 与 `parseCardAspectMode(raw)` 并修复 3 处不一致：
  1. **`navigation.mobileBubblePlacement`**: `exportCustomizersSnapshot()` 默认改为读取 `FREYA_PTILO_DEFAULTS.navigation.mobileBubblePlacement`（`"IN_TOP_BAR"`）并经 `parseBubblePlacement` 归一化为 `"inTopBar"`；`importCustomizersSnapshot()` 同步兼容 `"IN_TOP_BAR"` / `"IN_BOTTOM_DOCK"` / `"FLOATING_ABOVE_DOCK"` 与 camelCase 值，非法值回退 `"floatingAboveDock"`。
  2. **`cards.aspectMode` / `cards.cardAspectMode`**: `cardAspectMode()` 在 `cards.aspectMode` 缺失时回退 `cards.cardAspectMode` 与 `FREYA_PTILO_DEFAULTS.cards.cardAspectMode`（`"MASONRY"`），并大小写不敏感归一化为 `"square" | "portrait" | "landscape" | "masonry"`；`setCardAspectMode()` 与 `importCustomizersSnapshot()` 均复用 `parseCardAspectMode` 并兼容 `cardAspectMode` 别名。
  3. **`appearance.shapeFixedHeroPreset` / `fixedHeroShape`**: `importCustomizersSnapshot()` 新增 `fixedHeroShape` 别名回退支持。

## 2. 补齐的测试（`nsh/workbench/FreyaSharedStore.test.tsx`）

新增用例 `R39 freya_defaults alignment: IN_TOP_BAR bubble, cardAspectMode, fixedHeroShape, dockProfiles, following moduleOrder & cross-site pruning`（文件现 949 行）：
- `cards.cardAspectMode: "PORTRAIT"` 大小写兼容与 `cardMinWidthDp() === 210`。
- `navigation.mobileBubblePlacement: "IN_TOP_BAR"` 导出归一化为 `"inTopBar"`。
- `detail.toolbarCustomization.contexts.following.moduleOrder` 优先于 `detail.moduleOrder`。
- `ptiloExtensions.desktopDockProfile` 与 `ptiloExtensions.mobileDockProfile` 在缺失 `navigation.*DockTabOrder` 时的二级回退（移动端默认 `includeWulfperl = false` 过滤 `wulfperl`）。
- 受限工作区 `minimalWs`（`visibleTabNames: ["SEARCH", "DISCOVER"]`）的跨站点裁剪：桌面端允许 `["search", "discover", "wulfperl"]`；移动端严格裁剪为 `["search", "discover"]` 且不包含 `wulfperl`。
- `importCustomizersSnapshot` 兼容 `"IN_BOTTOM_DOCK"` / `"FLOATING_ABOVE_DOCK"`、`fixedHeroShape: "CLOVER_4_LEAF"` 及 `cardAspectMode: "LANDSCAPE" | "MASONRY"`。

## 3. 待宿主机 / Zeron 执行命令

```bash
nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx
```
