# V29-R154-HEL-DISC-GRID — `PtiloMasonryGrid.tsx` 只读审计

- 目标：`nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`（完整读取，无截断）
- 性质：只读审计，未修改源码、未触碰 `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`

## 1. 硬编码色值与主题 token 建议
- **硬编码色值**：**0 处**。文件内无 hex / rgb / rgba / 命名色值，仅使用 `nsh` 的 `View` 布局属性（`flexDirection`、`alignItems`、`columnGap`、`width`、`flexShrink`、`rowGap`）。
- **主题 token 建议**：
  - 无需新增颜色 token，背景保持透明由外层容器与 `renderItem` 卡片承接主题表面色。
  - 几何默认值 `PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210`、`PTILO_WATERFALL_SPACING_DEFAULT = 12`、`PTILO_MASONRY_MIN_CARD_HEIGHT = 144` 与 Flutter 端对齐；间距已通过 `props.spacing` 对接共享配置 `cards.cardGridSpacingDp`，保持现状即可。

## 2. `nsh-m3 0.3.3` Expressive 复用度
- **当前状态**：仅导入 `{ View, type JSX } from "nsh"`，**0 处** `nsh-m3` 引用。
- **评估**：作为纯几何分桶与列容器（`SliverMasonryGrid` / `MasonryGridView.count` 1:1 移植），`nsh-m3` 无等价瀑布流布局原语，不引入 `nsh-m3` 合理；Expressive 表面、圆角、动效与交互态应留在 `renderItem` 卡片组件层。
- **结构/规范小瑕疵**：
  - `columns.map((col) => <View ...>)` 缺少显式 `key={col.column}`，建议后续补齐。
  - `columnCount` 计算已与 Flutter `computeVenireAdaptiveColumnCount` 对齐，保留 `cardMinWidthDp` 分支上限 `8` 与默认分支上限 `7` 的差异注释，避免误合并。

## 3. 硬编码文案与 `nsh-i18n` key
- **硬编码文案**：**0 处**。无空态文案、标题或无障碍标签。
- **空态行为**：`props.items.length === 0` 时直接返回 `null`。
- **`nsh-i18n` key 建议**：本组件无需新增 key；空态占位与列表级 `accessibilityLabel` 应由上层 Discover Feed 包装组件通过 `nsh-i18n` 传入。

## 4. 最小单测缺口
建议围绕 6 个纯函数与 1 个渲染边界补齐最小单测：
1. `nextPtiloFeedLayoutMode` / `normalizePtiloFeedLayoutMode`：`"masonry" <-> "stream"` 切换；`"grid" -> "masonry"` 归一化。
2. `computePtiloAspectRatio` / `computePtiloAspectRatioOrNull`：
   - 固定模式 `square=1.0`、`portrait=0.75`、`landscape=1.33`；
   - `masonry` 下零/负宽高分别返回 `0.85` 与 `null`；
   - 竖图下限钳制 `0.60`，横图阻尼 `0.32` 与上限 `1.25`。
3. `computeAdaptiveColumnCount`：断点 `<520:2`、`<840:3`、`<1180:4`、`<1520:5`、`>=1520:6`；`stream` 固定 `1`；`densityOffset` 钳制 `[1, 7]`。
4. `resolvePtiloGridSpacing`：`[4, 24]` 钳制边界。
5. `resolvePtiloWaterfallColumns`：`stream => 1`；无 `cardMinWidthDp` 走断点逻辑；显式 `cardMinWidthDp` 钳制 `[140, 320]`、`width >= 300` 最小 2 列、最大 8 列。
6. `distributePtiloMasonryColumns`：最短列贪心分配顺序；`boundedHeight: false` 强制 `minHeight = 144` vs `true` 取原始高度；每列第 2 项起才累加 `spacing`；`columnCount <= 0` 退化为 1 列。
7. 渲染边界：`items = []` 返回 `null`、`testID` 透传、极窄视口下 `columnWidth >= 1`。

## 5. 结论
- **无需阻塞性重构**：`PtiloMasonryGrid.tsx` 干净无硬编码色值与文案，主题与 i18n 边界清晰；后续仅需按需补 `key={col.column}` 与上述纯函数最小单测。
- **验证/提交**：测试、构建与 git 提交由宿主机 AGY 兜底执行。
