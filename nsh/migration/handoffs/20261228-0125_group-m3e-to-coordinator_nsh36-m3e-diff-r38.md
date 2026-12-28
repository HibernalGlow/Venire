# Handoff: 【V28-BIG-NSH36-M3E-DIFF-R38】`nsh-m3@0.3.3` 缺失 Expressive 原语差距清单与升级影响评估

- **Date**: 2026-12-28 01:25 -08:00
- **Task**: `NSH-36`（对照 `backlog/decisions/nsh-m3-vanilla-design-system.md` 与 `components/expressive/` 整理复用 vs 自建补齐清单及上游升级影响）
- **Branch / Commit**: 只读审计，未改动任何业务源码或热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

## 1. 基线锚点（来自 `backlog/decisions/nsh-m3-vanilla-design-system.md`）

- **设计系统包**：`nsh-m3 0.3.3`（lock checksum：`sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c`）
- **运行时**：`nsh 0.11.1 (9b9260c)`，包元数据要求 `nsh >=0.11.1`，依赖 `nsh-core 0.11.1` 与 `nsh-base 0.11.1`
- **决策原则**：「库组件 → 最薄 Venire 适配 → 领域行为」，不平行手搓已有通用 M3 控件；差异仅限有证据的轮廓、弹簧参数、宿主动态色生命周期与 Venire 专属业务/Energy 语义。

## 2. 已直接复用的 `nsh-m3@0.3.3` 符号清单（15/21 实现文件，共 28 个独立符号）

| 类别 | 已复用符号（直接 `from "nsh-m3"`） | 覆盖文件 |
| --- | --- | --- |
| **通用控件与容器（13）** | `Avatar`, `AvatarTone`, `Badge`, `ButtonGroup`, `ButtonGroupItem`, `Checkbox`, `Divider`, `Icon` (9 文件), `IconButton` (3 文件), `Slider`, `Switch`, `Toolbar`, `Tooltip` (2 文件) | `VenireControlDial`, `VenireCoverTintedBentoCard`, `VenireEnergyDecorators`, `VenireExpressiveAvatar`, `VenireFloatingDock`, `VenireMetaphorSegmentedSlider`, `VenireNonModalSideDrawer`, `VenireSettingsToggleList`, `VenireShapedWidgets`, `VenireSwipeToggleCapsule`, `VenireTactileDockCluster`, `VenireTriCheckbox` |
| **图标常量（3）** | `AUTO_AWESOME`, `CHECK`, `CLOSE` | `VenireControlDial`, `VenireExpressiveAvatar`, `VenireNonModalSideDrawer`, `VenireTriCheckbox` |
| **主题与 Token（10）** | `ColorOverrides`, `ColorRole` (4 文件), `ComponentDefaults`, `M3`, `M3Theme`, `SchemeVariant`, `Shapes`, `ThemeOptions`, `ThemeProvider`, `Typography` | `expressive_theme.tsx`, `VenireSurfaceTint.tsx`, `VenireExpressiveAvatar`, `VenireMetaphorSegmentedSlider`, `VenireShapedWidgets` |
| **形状原语（2）** | `MaterialShape` (5 文件), `Shape` (6 文件) | `expressive_shapes.tsx`, `VenireEnergyDecorators`, `VenireExpressiveAvatar`, `VenireMetaphorSegmentedSlider`, `VenireShapedWidgets`, `VenireControlDial`, `VenireCoverTintedBentoCard` |

## 3. 自建补齐模块清单（严格对应决策文档已记录缺口）

### A. 零 `nsh-m3` 直接依赖的 6 个纯自建补齐文件
| 文件 | 行数 | 缺失的 `nsh-m3@0.3.3` 能力 / 自建原因 | 与决策文档对应关系 |
| --- | ---: | --- | --- |
| `expressive_motion.tsx` | 445 | 临界阻尼弹簧（`dampingRatio = 1.0`）、零过冲评估、4 档 motion tier 与 12 语义角色 | 决策文档：`nsh-m3` 默认空间弹簧阻尼比为 `0.8`，不能只按 token 名替换 |
| `VenireAutoMotion.tsx` | 707 | 自动动效编排与 `reducedMotion` 统一降级协调 | 延伸自临界阻尼动效基线 |
| `VenireSuperellipse.tsx` | 344 | 连续曲率超椭圆轮廓路径与相邻圆角钳制 | 决策文档：`RoundedSuperellipseBorder` 无 1:1 `nsh-m3` 等价 API |
| `VenireActionGlowLayer.tsx` | 465 | 交互光晕/粒子动画层（支持 `reducedMotion` 门控） | 决策文档：Energy 专属效果由 Venire 持有 |
| `VenireActionGlowPainter.ts` | 482 | Action Glow 绘制几何与帧渲染器 | 同上 |
| `VenireActionGlowPalette.ts` | 329 | 由主题主/辅/第三色派生 Glow 色板与 alpha cap | 同上 |

### B. 复用 `nsh-m3` 之上保留的薄适配缺口（代表项）
- **`VenireTriCheckbox.tsx`（144L）**：基于 `Checkbox` + `CHECK`/`CLOSE` 补齐三态（checked/indeterminate/unchecked）领域语义。
- **`expressive_theme.tsx`（473L）**：基于 `M3.theme`/`ThemeProvider` 封装 8 套预设种子、AMOLED 纯黑、EnergyUI 灰阶反转及桌面去 ripple 配置（宿主动态色生命周期仍待真机验证）。
- **`expressive_shapes.tsx`（341L）**：基于 `MaterialShape` 补齐 35 种官方形状注册表、31 项随机容器池与全局开关作用域。
- **`VenireEnergyDecorators.tsx`（933L）**：基于 `Badge`/`Icon`/`MaterialShape`/`Shape` 叠加 EnergyUI 装饰语义。
- **`VenireSurfaceTint.tsx`（303L）**：基于 `M3` 实现封面取色染色、深色 calm container 钳制与 WCAG 对比度守卫。

## 4. 上游 `nsh-m3` 升级影响评估（`0.3.3` → 后续版本）

| 风险等级 | 影响面 | 触发条件与迁移策略 |
| --- | --- | --- |
| **高** | 主题与 Token 契约（`expressive_theme.tsx`） | 涉及 `ThemeOptions`、`ColorOverrides`、`ColorRole`、`SchemeVariant`、`ComponentDefaults` 10 个核心类型；升级时必须先核对 `.nsh/types/nsh-m3.d.ts` 与 lockfile checksum，再验证 8 套预设/AMOLED/Energy 对比度。 |
| **高** | 形状 API（`expressive_shapes.tsx` + 5 个组件） | `MaterialShape` 与 `Shape` 覆盖 6 个组件；若上游新增原生 `RoundedSuperellipseBorder` 等价轮廓，可评估逐步收敛 `VenireSuperellipse.tsx`（保留路径兜底）。 |
| **中** | 通用控件 props 变更（`ButtonGroup`/`Slider`/`Switch`/`Toolbar`/`Tooltip`/`Checkbox`/`Avatar`） | 影响面严格收敛在 `expressive/` 内部薄适配层，业务页面不直接感知 Breaking Change，只需在升级时同步单测。 |
| **中** | 空间弹簧参数变化 | 若上游支持可配置临界阻尼（`dampingRatio = 1.0`）或官方 tier，可对比替代 `expressive_motion.tsx` 部分底层计算，但需保持 0/40/80/120/160/200/240ms 关键帧零过冲验收。 |
| **低** | 图标常量（`AUTO_AWESOME`/`CHECK`/`CLOSE`） | 仅 4 个文件直接引用，升级前 grep 替换即可，零架构风险。 |
| **无** | `VenireActionGlow*` / EnergyUI 专属效果 | 属 Venire 产品领域能力，与 `nsh-m3` 解耦，上游升级不受影响。 |

## 5. 结论
`components/expressive/` 当前严格遵循了 `nsh-m3-vanilla-design-system.md` 的「库优先 + 薄适配」边界：所有已有通用控件均已直接复用 `nsh-m3@0.3.3`（28 符号 / 15 文件），6 个零 `nsh-m3` 文件均准确落在文档记录的 3 类真实缺口（临界阻尼动效、超椭圆轮廓、Energy/Action Glow 特效）内。
