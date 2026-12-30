# R147 只读审计：`PtiloOverlayArtworkCard.tsx`

- **日期**：2026-12-30（本地 2026-12-29）
- **目标**：`nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`（只读盘点，未改源码）
- **约束核对**：未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。

## 1. 硬编码色值与主题 Token 建议

已接入 token：`surfaceContainerLow`、`primary`、`primaryContainer`、`onPrimaryContainer`、`error`、`onError`、`secondaryContainer`、`onSecondaryContainer`、`onSurface`、`onSurfaceVariant`、`scrim`。

硬编码色值与收敛建议：

| 位置 | 当前硬编码 | 建议 Token / 处理 |
|---|---|---|
| `hexWithAlpha` 解析失败兜底 | `rgba(0, 0, 0, α)` | 兜底读取 `colors().scrim` |
| 悬停 `boxShadow`（深色） | `rgba(0, 0, 0, 0.38*p)` | `hexWithAlpha(colors().shadow, 0.38*p)` |
| 悬停 `boxShadow`（浅色） | `rgba(15, 23, 42, 0.16*p)` | `hexWithAlpha(colors().shadow, 0.16*p)`（消除 slate 色） |
| Overlay 标题文字 | `rgba(255, 255, 255, 1)` | 新增 `onScrim` / 复用 `overlayTextPrimary` |
| Overlay 普通标签文字 | `rgba(255, 255, 255, 0.72)` | `hexWithAlpha(onScrim, 0.72)` |
| Overlay `+N` 角标背景 | `rgba(255, 255, 255, 0.14)` | `hexWithAlpha(onScrim, 0.14)` |
| Overlay `+N` 角标文字 | `rgba(255, 255, 255, 0.72)` | `hexWithAlpha(onScrim, 0.72)` |
| 未关注画师头像描边 | `rgba(255, 255, 255, 0.35)` | `hexWithAlpha(onScrim, 0.35)` 或 `outlineVariant` |
| Overlay 未关注画师名 | `rgba(255, 255, 255, 0.78)` | `hexWithAlpha(onScrim, 0.78)` |

另注：局部变量 `errorContainer` / `onErrorContainer` 实际读取的是 `colors().error`（0.85α）与 `colors().onError`，命名与语义 token 略有偏差，建议核对屏蔽标签配色规范。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **动效（复用高，有交互缺口）**：
  - 已复用 `useVenireMotion()`、`configureVenireLayoutSpring("microEffect", ...)`、`PTILO_CARD_NSH_SPRINGS.fastSpatial` 及 `resolvePtiloCard*` 系列 helper，支持 `motionTier` 与 `reducedMotion` 降级。
  - **缺口 1**：`internalPressed` 仅在 `onMouseLeave` 置 `false`，未绑定按压事件置 `true`，`pressScale: 0.985` 实际不可达。
  - **缺口 2**：`transitionProperty` 仅包含 `transform/opacity/border-color`，`boxShadow` 变化无过渡。
- **圆角（部分硬编码且注释漂移）**：
  - 卡片外框：`props.cornerRadius ?? 8` + `borderCurve: "continuous"`，但文件头注释仍写 `16px (VenireShapes.cardRadius)`，文档与代码不一致。
  - 轮播主图与 peek 切片：`borderRadius: 14` 硬编码，大于默认外框 `8px`，建议随 `cardRadius` 或 shape token 联动收敛。
  - Tag chip `5`、`+N` chip `999`、画师 pill `14/12`、头像 `999` 均内联写死，建议统一映射到 `VenireShapes`。
- **控件（局部复用，原子层仍手写）**：
  - 已复用 `PtiloArtworkBadgeRow`、`PtiloBookmarkHeartButton`。
  - 未直接复用 `nsh-m3@0.3.3` 控件：卡片本体、画师 pill、peek 切片均为 `<View role="button">`，标签与 `+N` 为手写 `<View><Text>`，`MiniFilledHeart` 为 `<Canvas>` 手绘贝塞尔路径，建议按需替换为统一图标/Chip/Ripple 原语。

## 3. 硬编码文案与 `nsh-i18n` key

| 位置 | 硬编码内容 | 建议 `nsh-i18n` key / 处理 |
|---|---|---|
| peek 切片 `accessibilityLabel` | `"切换下一页预览"` | `ptilo.card.artwork.nextPagePreview` |
| `formatBookmarkCount` 单位 | `${(n/10000).toFixed(1)}w` / `k` | `ptilo.card.count.wan` / `thousand` 或 `Intl.NumberFormat` compact（避免英文 locale 出现 `w`） |
| 画师名空值 fallback | `"?"` | 保留通用符号或收敛至公共占位符常量 |
| 标签前缀 / 溢出 | `#${name}` / `+${extraTags}` | 通用符号，低风险 |

## 4. 最小单测缺口

1. **`infoStyle` 分支**：`overlay` / `classic` / `below` / `pure` / `minimal` 的渲染显隐与 scrim 跳过逻辑。
2. **标签策略与紧凑模式**：`showTags={false}`、`FAVORITES_ONLY` vs `ALL`、`isTight`（`height < 168` 或 `w/h > 1.02`）强制 `maxVisibleTags = 1` 及 `+N` 计算。
3. **多图 peek 轮播**：`pagePreviewUrls` vs `carouselCovers` 回退、`width < 112` 禁用、`peekWidth` 钳制（`max(12, width * 0.4)`）、非受控 `cyclePage` 循环与受控 `activePage` 禁用按钮语义。
4. **收藏数格式化与显隐**：`999`/`1000`/`9999`/`10000` 边界、`compactBookmarkCount={false}`、`identityRowWidth < 96` 自动隐藏。
5. **动效降级**：`reducedMotion={() => true}` 时 `transitionProperty` 退化为 `"opacity, border-color"` 且无空间 transform；`hoverProgress`/`enterProgress` 确定性映射。
6. **回调与兜底**：`onOpenDetail`/`onOpenArtist`/`onToggleBookmark` 触发、`artistName=""` 回退 `"?"`、`hexWithAlpha` 非法 hex 不抛错。

## 5. 宿主机 AGY 兜底项

- 本次为纯只读审计，未执行测试/构建/提交；后续如需修复上述缺口，建议优先处理 `internalPressed` 绑定、`cardRadius` 与轮播内圆角联动、以及 `nextPagePreview` i18n key。
