# NSH-37 页面去硬编码苔青绿并接入动态色主题报告（A-R3）

- **轮次**: `[V28-NSH37-PAGES-A-R3]`
- **写域遵守**: 仅修改以下 3 个页面文件与本新增只追加 handoff md；**未修改** `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；**未执行** `git commit`。
- **结论状态**: `PARTIAL`（3 个页面均已移除硬编码 `#5D7A44` / `preset="ptiloSage"` / 静态 `buildSageM3Colors` 并接入 `freyaSharedStore.resolveThemeSeedConfig()` 与 `VenireExpressiveThemeProvider`；待宿主环境跑通 `nsh check` 与双主题截图验收后方可标 `VERIFIED`）。

---

## 1. 改动文件与明细

### 1.1 `nsh/workbench/pages/PtiloDiscoverPage.tsx`
- 新增可选动态主题 props（向后兼容）：`themePreset?: VenirePalettePreset`、`customSeedColor?: string | null`、`amoledBlack?: boolean`。
- 从 `props.sharedStore?.resolveThemeSeedConfig()` 动态解析 `preset` / `customSeedColor` / `amoledBlack`（缺省回退 `"system"`，跟随系统动态强调色），替换原 `preset="ptiloSage"`。
- 移除 `DISCOVER_CATEGORY_SEEDS` 中的 `hotPrimary: "#5D7A44"` 与 `shaftArtist: "#5D7A44"`；`DiscoverHottestHeroBento`、`DiscoverShaftRanksBento`、`DiscoverShaftRankBoardView` 改为消费响应式 `theme().colors.primary` / `theme().colors.secondary`。

### 1.2 `nsh/workbench/pages/PtiloFollowingPage.tsx`
- 新增导入 `useVenireExpressiveTheme`、`type VenirePalettePreset`，新增可选 props `themePreset` / `customSeedColor` / `amoledBlack`。
- 从 `props.sharedStore?.resolveThemeSeedConfig()` 动态解析并传入 `VenireExpressiveThemeProvider`，替换原 `preset="ptiloSage"`，同时移除覆盖动态调色板的 `extraColors={FOLLOWING_M3_COLORS}`。
- 抽出 `FollowingStreamBentoCard` 内部消费组件（确保 `useVenireExpressiveTheme()` 在 `VenireExpressiveThemeProvider` 作用域内读取响应式颜色），将原 `art.artistRelation === "followed" ? "#5D7A44" : "#4F6D7A"` 改为 `theme().colors.primary` / `theme().colors.secondary`。

### 1.3 `nsh/workbench/pages/PtiloRecommendPage.tsx`
- 将 `nsh-m3` 的 `<ThemeProvider colors={buildSageM3Colors(palette())}>` 替换为 `<VenireExpressiveThemeProvider>`（接入 `props.store?.resolveThemeSeedConfig()` 与可选 `themePreset` / `customSeedColor` / `amoledBlack` props，保留全部原有 props 兼容）。
- 移除 `buildSageM3Colors` 与不再使用的 `ThemeProvider` / `ColorOverrides` 导入。

---

## 2. 校验结果与退出码

| 命令 / 校验 | 退出码 | 结果 |
| --- | ---: | --- |
| Python 扫描 `freyaSharedStore.ts` 与 3 个页面 | `0` | 确认 `useDynamicColor` / `themePreset` / `customSeedColor` / `amoledBlack` / `resolveThemeSeedConfig` 完整签名与目标行号 |
| Python 精确替换 3 个页面 | `0` | 全部 `assert` 通过（`OK`） |
| Python 静态回查 3 个页面 | `0` | 三文件均为 `#5D7A44: False`、`preset="ptiloSage": False`、`buildSageM3Colors: False`、`resolveThemeSeedConfig: True`、`VenireExpressiveThemeProvider: True`、`useVenireExpressiveTheme: True`、`<svg: False`、`numberOfLines: False` |

---

## 3. 备注与剩余工作

- 宿主环境恢复后请在 `nsh/workbench` 运行 `nsh check` 与双主题/多 preset 切换测试，确认 `PtiloDiscoverPage`、`PtiloFollowingPage`、`PtiloRecommendPage` 在 `customSeedColor` / `system` / `energy` 下均实时跟随主题色；如发现 `PtiloRecommendPage` 内部局部 `getSagePalette()` 仍带静态绿色细节，可按需在下一轮将子卡片继续下沉消费 `useVenireExpressiveTheme()`。
- `PtiloFollowingPage.tsx` 内的 `FOLLOWING_M3_COLORS` 常量已不再传给 provider，可在后续清理死代码时一并删除。
