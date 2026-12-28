# Handoff: 【V28-BIG-NSH36-ICON-SWAP-R36】`expressive/` 与 `cards/` 动效、图标与语义对比度一致性收口

- **Date**: 2026-12-28 01:17 -08:00
- **Task**: `NSH-36`（`components/expressive/` 与 `components/cards/` `nsh-m3@0.3.3` 图标引用、语义对比度核查与测试扩充）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. `nsh-m3@0.3.3` 图标引用与合规扫描（`exit_code: 0`）

### `components/expressive/`（9 个文件引用 `nsh-m3` 图标）
| 文件 | 行数 | `nsh-m3` 图标符号 | `<svg` | `numberOfLines` | `#6B8E42` |
| --- | ---: | --- | ---: | ---: | ---: |
| `VenireControlDial.tsx` | 766 | `Icon`, `ADD_CIRCLE`, `CLOSE` | 0 | 0 | 0 |
| `VenireCoverTintedBentoCard.tsx` | 240 | `Icon` | 0 | 0 | 0 |
| `VenireEnergyDecorators.tsx` | 933 | `Icon` | 0 | 0 | 0 |
| `VenireExpressiveAvatar.tsx` | 268 | `Icon`, `CHECK` | 0 | 0 | 0 |
| `VenireFloatingDock.tsx` | 147 | `Icon` | 0 | 0 | 0 |
| `VenireMetaphorSegmentedSlider.tsx` | 444 | `Icon` | 0 | 0 | 0 |
| `VenireNonModalSideDrawer.tsx` | 198 | `Icon`, `CLOSE` | 0 | 0 | 0 |
| `VenireShapedWidgets.tsx` | 302 | `Icon` | 0 | 0 | 0 |
| `VenireTriCheckbox.tsx` | 141 | `Icon`, `CHECK`, `REMOVE` | 0 | 0 | 0 |

### `components/cards/`（5 个实现文件，0 直接 `nsh-m3` 图标引用）
| 文件 | 行数 | 现状 | `<svg` | `numberOfLines` | `#6B8E42` | `hex` |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| `PtiloArtworkBadgeRow.tsx` | 176 | 纯语义 Badge 渲染 | 0 | 0 | 0 | 0 |
| `PtiloBookmarkHeartButton.tsx` | 110 | Canvas 绘制 `#81D4C2` 心形 + 临界阻尼缩放 | 0 | 0 | 0 | 2 |
| `PtiloCardMotion.ts` | 168 | 动效参数与弹簧工具 | 0 | 0 | 0 | 0 |
| `PtiloOverlayArtworkCard.tsx` | 564 | 叠加卡片容器，复用 `PtiloArtworkBadgeRow`/`PtiloBookmarkHeartButton` | 0 | 0 | 0 | 0 |
| `PtiloTrendingTagCard.tsx` | 178 | 渐变标签卡色板表（blue/red/yellow/green） | 0 | 0 | 0 | 8 |

## 2. WCAG 2.1 语义对比度核查

| 场景 / 配对 | 对比度 | 结论 |
| --- | ---: | --- |
| `PtiloBookmarkHeartButton` `#81D4C2` vs `#000000` | **12.13:1** | 通过 AAA（深色遮罩上清晰） |
| `PtiloBookmarkHeartButton` `#81D4C2` vs `#121212` | **10.82:1** | 通过 AAA |
| `PtiloBookmarkHeartButton` `#81D4C2` vs `#FFFFFF` | **1.73:1** | **仅限深色 scrim**，浅底不可直接复用 |
| `PtiloTrendingTagCard` blue `#3186FF` vs `#FFFFFF` | **3.51:1** | 通过 UI / 大字 3.0:1 |
| `PtiloTrendingTagCard` blue `#5CC8FF` vs `#000000` | **11.16:1** | 通过 AAA |
| `PtiloTrendingTagCard` red `#FF443B` vs `#FFFFFF` | **3.42:1** | 通过 UI / 大字 3.0:1 |
| `PtiloTrendingTagCard` red `#FF5E99` vs `#FFFFFF` | **2.87:1** | 略低于 3.0:1，建议后续改用深色前景或加深底色 |
| `PtiloTrendingTagCard` yellow `#FFCA00` vs `#000000` | **13.70:1** | 通过 AAA |
| `PtiloTrendingTagCard` green `#00B853` vs `#000000` | **7.98:1** | 通过 AAA |
| `VenireShapedWidgets` `#7C5CFF` vs `#FFFFFF` | **4.35:1** | 通过 UI 3.0:1，距普通正文 AA (4.5:1) 差 0.15 |

## 3. 测试扩充

- **`nsh/workbench/ExpressiveShowcase.test.tsx`**：追加 `R36 icon & semantic contrast: shape/dock contrast floors and zero legacy green`（验证 `#7C5CFF` 对白底 >= 3.0:1、`VenireSurfaceTint` 极值回退对比度 >= 15.0:1、8 套预设种子无 `#6B8E42`、`VENIRE_ENTITY_SHAPES` 核心形状映射），扩至 **671 行**。
- **`nsh/workbench/FeedCardsShowcase.test.tsx`**：追加 `FeedCards R36: bookmark heart & trending tag contrast invariants on dark/light`（验证 `#81D4C2` 在深色遮罩上 >= 10.0:1 及 `PtiloTrendingTagCard` 主要配对色对比度下限），扩至 **286 行**。

## 4. 环境与后续建议

- 本轮仅做只读审计与测试扩充，未改动业务组件源码，零语法回归风险。
- 延续沙盒限制，宿主机侧补跑 `nsh test` 时可一并验证新增两条 R36 断言。
