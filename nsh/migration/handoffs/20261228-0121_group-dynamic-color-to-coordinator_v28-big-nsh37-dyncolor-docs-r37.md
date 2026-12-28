# `[V28-BIG-NSH37-DYNCOLOR-DOCS-R37]` — `NSH-37` 动态色与 Energy 主题收口总表

- **时间**：2026-12-28T01:21:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：静态代码收口、对比度核验与测试覆盖矩阵全部完成；待宿主机 / Zeron 执行 `nsh check --offline`、`nsh test --offline` 及真机基线对比验收（未擅自标记 `Done` / `VERIFIED`）。

## 1. 四大核心目录实时状态总表（排除 `*_tokens.ts` 与 `*.gen.*` 的非注释扫描）

| 目录 | 实现文件数 | 直接 `import ... from "nsh-m3"` | 复用率 | 非生成硬编码 hex 残留 | 苔青绿 `#5D7A44` 等泄漏 |
| --- | ---: | ---: | ---: | --- | --- |
| `settings/` | 90 | 6 | 6.7% | `PtiloCardsSettingControls.tsx`（8：遮罩 `withAlpha` + 透明轨道 `#00000000`）、`PtiloSettingsDynamicStages.tsx`（1：描述文案 `"#000000"`） | **0** |
| `detail/` | 75 | 3 | 4.0% | **0** | **0** |
| `chrome/` | 7 | 2 | 28.6% | `VenireEnergyOverlapBadge.tsx`（1）、`VenireSegmentedBar.tsx`（1） | **0** |
| `expressive/` | 21 | 15 | 71.4% | `expressive_theme.tsx`（18：预设真源）、`VenireEnergyDecorators.tsx`（78：光学装饰色盘）、`VenireShapedWidgets.tsx`（6）、`VenireCoverTintedBentoCard.tsx`（1）、`VenireSurfaceTint.tsx`（1） | 仅 `expressive_theme.tsx`（2：`ptiloSage` / `system` 默认回退真源） |

> 注：`R36` 已将 `settings/` 两个 A 类手写热点（`PtiloCardsSettingControls.tsx`、`PtiloSettingsLeafInputs.tsx`）升级至 `nsh-m3@0.3.3` `Badge` / `Switch`，`settings/` 直接引用文件数从 **4 → 6（4.4% → 6.7%）**。

## 2. R20–R37 关键改造清单

- **R20 / R21**：`PtiloFoundationSettingsPanel.tsx` 清零 16 处硬编码 hex；`PtiloImageDetailPage.tsx` 移除写死 `preset="emeraldMist"` 并改为按 `themeMode` 动态推导；`DetailLaneBPrimitives.tsx` 清零 `rgba(0,0,0,0.18)`。
- **R23 / R30**：`chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` 三处 `energy` 表面/前景色全面收敛至 `VENIRE_ENERGY_SURFACES`；`energy` `error` token 统一为暗色 `VENIRE_ENERGY_HUE_PAIRS.red.core`（`#FF443B`）与亮色 `#BA1A1A`；`detail_tokens.ts` 显式注释保留蓝青强调色（`#89CEEB` / `#006781`）服务标签/芯片/链接语义。
- **R24 / R26**：审计确认 Settings 20/20 动态舞台零硬编码绿色与 `numberOfLines`；清零 `PtiloSettingsLeafSections.tsx` / `PtiloSettingsLeafInputs.tsx` / `PtiloDirectTestLeaves.tsx` 残留 hex；新增 `PtiloSettingsMobileAuthCard.tsx`（复用 `nsh-m3@0.3.3` `Card`/`Button`/`Chip`，区分未初始化/未登录/已失效/已登录四态）。
- **R32 / R33 / R34**：新建 `DynamicColorMatrix.test.tsx` 并清零全部 9 处 `TS2554` 双参数 `expect()`；在 `SettingsStagePreviewShowcase.test.tsx` 补齐 WCAG 2.1 对比度、R30 `error` 统一值、6 种非法种子回退与 `AMOLED` 覆写断言。
- **R35 / R36**：完成 **34/34 WCAG 2.1 对比度验收（最低 6.14:1）** 与 8/8 预设核查；按 `nsh36-m3e-usage-r35` 热点清单完成 `settings/` 2 个 A 类手写控件向 `nsh-m3@0.3.3` 的最小安全升级。

## 3. WCAG 2.1 对比度矩阵汇总（R35 实测，34/34 PASS）

| 模式 | 范围 | 对比度范围 | 核心指标 |
| --- | --- | --- | --- |
| `energy` Dark | `chrome` / `settings` / `detail` | `6.14:1 – 18.91:1` | `onSurface/#000000 = 18.91:1`，`onPrimary/primary = 17.39:1`（`detail` `7.59:1`），`error/#000000 = 6.14:1` |
| `energy` Light | `chrome` / `settings` / `detail` | `6.31:1 – 17.41:1` | `onSurface/#FFFFFF = 17.41:1`，`onPrimary/primary = 17.41:1`（`detail` `6.45:1`），`error/#FFFFFF = 6.46:1` |
| `calm_m3e` / `ptiloSage` Dark | `chrome` / `settings` / `detail` | `7.24:1 – 14.34:1` | `onSurface/#11140E = 14.34:1`，`onPrimary/primary = 7.74:1`，`error/#11140E = 10.94:1` |
| `calm_m3e` / `ptiloSage` Light | `chrome` / `settings` / `detail` | `6.14:1 – 16.24:1` | `onSurface/#F9FAEF = 16.24:1`，`onPrimary/primary = 6.47:1`，`error/#F9FAEF = 6.14:1` |
| `AMOLED` Dark | `expressive` | `11.49:1 – 16.21:1` | `onSurface/#000000 = 16.21:1`，`onSurfaceVariant/#0A0C0E = 11.49:1` |

*信息性边框观察*：`energy_dark outline/surface = 2.56:1`，`energy_light outline/surface = 3.81:1`；`outlineVariant` 发丝边框保持预期低对比（暗 `1.44:1` / 亮 `1.30:1`）。

## 4. 自动化测试覆盖总表

| 测试文件 | 行数 | `test()` 数 | `expect()` 数 | 核心覆盖 |
| --- | ---: | ---: | ---: | --- |
| `nsh/workbench/DynamicColorMatrix.test.tsx` | 311 | 7 | 48 | 三模块合法 `#RRGGBB`、WCAG 对比度、`energy` 零苔青绿泄漏与 R30 `error`、8 预设种子优先级与非法兜底、`AMOLED` 纯黑覆写、主题桥对比度 |
| `nsh/workbench/SettingsStagePreviewShowcase.test.tsx` | 354 | 7 | 82 | 3 舞台模式与 20/20 注册表、动态预设 UI 切换、Energy 深/浅与 `calm_m3e` 解耦、移动端 Freya 登录态四态、WCAG 对比度、6 种非法种子回退、`AMOLED` 覆写 |
| `nsh/workbench/Nsh35IntegrationContracts.test.tsx` | 235 | 5 | 93 | 跨模块 `calm_m3e`/`energy` 对齐、双主题矩阵、Detail Bento 圆角矩阵、Masonry 2/5 列断点 |

## 5. 上线前待宿主机 / Zeron 复跑核验项

1. `nsh check --offline`（核验 R36 `PtiloCardsSettingControls.tsx` / `PtiloSettingsLeafInputs.tsx` 类型与编译）。
2. `nsh test --offline DynamicColorMatrix.test.tsx SettingsStagePreviewShowcase.test.tsx Nsh35IntegrationContracts.test.tsx`。
3. macOS / Android 真机双外观截图（`ptiloSage`、`energy` 深/浅、`AMOLED`、非绿系统强调色）。
4. 热点文件隔离确认：全链路未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
