# R147 只读审计：VenireGlobalCarousel

- 目标：`nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`（只读审计，未改源码/热点/vendor/`done_queue.jsonl`）
- 关联：`App.tsx` 未改动；无共享热点修改；测试/构建/提交交由宿主机 AGY。

## 1. 硬编码色值与主题 token 建议

- 无 hex/rgb/rgba 字面量硬编码，均经 `useVenireExpressiveTheme()` 的 `theme().colors.*` 或 `Card` `containerColor` 取色。
- **配对与对比度问题（建议修）**：
  - Error 态 `<Card containerColor="errorContainer">` 内文本用了 `theme().colors.onError`，应改为 `theme().colors.onErrorContainer`。
  - 底部信息层与右上角页码胶囊把 `opacity: 0.82` / `0.78` 设在父 `View`，会连带淡化子 `Text`/`Chip`；应拆独立背景层或改用带 alpha 的 scrim token。
  - Scrim 上标题/页码使用 `theme().colors.surface`、副标题使用 `theme().colors.onSurfaceVariant`，深色主题下对比度有下降风险；建议改用恒定高对比覆层前景 token（或 `inverseOnSurface`）。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **已复用**：`nsh-m3` 的 `Button`（tonal/outlined）、`Card`（outlined/filled）、`Chip`、`IconButton`、`LinearProgressIndicator`，以及 `VenireGlyph`（`back`/`chevronRight`）。
- **未闭环 / 死代码**：
  - `resolveCarouselTransitionSpec` / `resolveCarouselProgress` / `resolveCarouselSlideStyle` 已实现，但渲染主 slide 时**未绑定** `resolveCarouselSlideStyle`，切页无 spring 位移/缩放过渡（仅指示点绑定 `resolveCarouselDotTransitionStyle`）。
  - `dragStartX`、`handleDragStart`、`handleDragEnd`、`swipeThreshold` 未挂载到 JSX 指针/手势事件，横滑切页不可用。
- **圆角与控件收敛**：
  - 圆角字面量分散：`radius={18}`（状态卡）、`radius={20}`（主卡）、`rounded-[999px]`（页码胶囊）、`rounded-[10px]`（缩略图）、`borderRadius: 4`（指示点），建议收敛至统一 M3 shape token。
  - 指示点与缩略图为手写 `<View role="button">`，可按需补焦点/按压状态层或复用 `nsh-m3` 交互容器。

## 3. 硬编码文案与 `nsh-i18n` key 建议

| 默认文案 | 建议 `nsh-i18n` key | 参数 |
| --- | --- | --- |
| `全局轮播图` | `carousel.a11y.label` | — |
| `轮播图加载中` / `正在加载图片...` | `carousel.loading.a11y` / `carousel.loading.label` | — |
| `轮播图加载失败` / `加载失败` / `重试` | `carousel.error.a11y` / `carousel.error.label` / `carousel.error.retry` | — |
| `暂无可展示的内容` / `暂无图片或推荐内容` / `刷新` | `carousel.empty.a11y` / `carousel.empty.label` / `carousel.empty.action` | — |
| ``第 ${idx+1} 张，共 ${count} 张`` | `carousel.slide.a11y` | `{index, count}` |
| ``第 ${idx+1} 页`` | `carousel.slide.fallbackTitle` | `{index}` |
| `上一张` / `下一张` | `carousel.nav.prev` / `carousel.nav.next` | — |
| ``当前页码 ${text}`` | `carousel.counter.a11y` | `{counter}` |
| ``切换到第 ${idx+1} 张：${label}`` | `carousel.dot.a11y` | `{index, label}` |
| ``缩略图 ${idx+1}：${label}`` | `carousel.thumbnail.a11y` | `{index, label}` |

## 4. 最小单测缺口

- **索引与键盘纯函数**：
  - `clampCarouselIndex`：`count<=0`、`NaN`/`Infinity`、负数、小数截断、超上限。
  - `stepCarouselIndex`：`loop=true` 跨首尾（含 `|delta| > count`）与 `loop=false` 钳制。
  - `getPreloadNeighborIndices`：`radius<=0`/`count<=0`、`radius>count` 去重、排除 `current`、循环/非循环顺序。
  - `resolveCarouselIndicatorText`（含 `count=0` → `"0 / 0"`）与 `resolveCarouselKeyAction`（含未知键返回 `null`）。
- **动效纯函数**：
  - `resolveCarouselTransitionSpec`：任一 reducedMotion 为真时 `isInstant=true`。
  - `resolveCarouselProgress` / `resolveCarouselSlideStyle` / `resolveCarouselDotTransitionStyle`：instant 态、`enableSpatialTransform=false`、`direction=-1/0/1` 符号。
- **组件状态与交互**：`loading`/`error`/`empty` 互斥及无回调分支；受控 `activeIndex` vs 非受控 `initialIndex`；键盘 `preventDefault` 与 `onItemPress`；`count<=1` 不触发 `onPreloadIndices`；`showArrows`/`showThumbnails`/`indicatorMode` 切换。
