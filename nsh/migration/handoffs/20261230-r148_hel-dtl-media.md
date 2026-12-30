# V29-R148-HEL-DTL-MEDIA 只读审计

- **目标文件**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`（共 274 行，已全量读取）
- **参考文件**: `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`（前 120 行+）
- **合规**: 未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`

## 1. 硬编码色值与主题 token 建议

- **无直接 `#hex` / `rgb()` 硬编码色值**：所有颜色均经 `p.scheme()`（`VenireDetailScheme`）读取。
- **唯一字符串色值**: L250 `"transparent"`（未选中 Tab 底边框），属正常透明值。
- **硬编码透明度（`detailHexAlpha` 散落）**：
  - L54 `outlineVariant, 0.22`（缩略图条边框）
  - L123 `primary, 0.25`（指示器边框）
  - L161-164 `outlineVariant, 0.26 / 0.14`（图片卡片激活/非激活边框）
  - L168-169 `surfaceContainer, 0.78` / `surfaceContainerHigh, 0.56`（图片容器背景）
  - L234 `surfaceContainerHigh, 0.86`（宽屏悬浮 Tab 条背景）
  - 建议：将上述 alpha 常量收拢到 `detail_tokens.ts`（或 Expressive surface alpha token），避免魔术值分散。
- **非色值设计常量硬编码**：L159 `borderRadius: 24`、L82 `size(i) * 0.3`、L96 `fontSize: 11`、L128 `Math.floor(BASE_THUMB_SIZE * 0.28)`、L144 断点 `640`、L6 `detailPageLimit = 200`。建议对齐 M3E shape/type scale token（如 `shape.large` / `labelSmall`）。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用率**: **0%**（仅引入 `nsh` 基础原语及 `nsh/base` 的 `Carousel`/`CarouselContent`/`CarouselItem`，L3-4）。
- **可复用替换点**：
  - L190-200 错误重试胶囊按钮：手写 `View role="button" class="absolute px-3 py-2 rounded-full"` → 建议复用 `nsh-m3` `Button`（tonal / elevated）。
  - L229-263 宽屏顶部水平 Tab 条：手写 `Scroll` + `View role="button"` + `borderBottomWidth: 2` → 建议评估复用 `nsh-m3` `Tabs`。
  - L44-137 `VenireDetailThumbnailStrip`：手写 `View role="button"` + 圆形/圆角矩形切换及页码徽标 → 可评估复用 `nsh-m3` `Badge` / press 交互态与 Expressive shape token。
  - L208-228 `Carousel`：保留 `nsh/base` 或核对 `nsh-m3@0.3.3` 是否有 Expressive `Carousel` 封装后迁移。

## 3. 硬编码文案与 `nsh-i18n` key 建议

文件内全部可见文案与 `accessibilityLabel` 均为硬编码简体中文，未接入 `nsh-i18n`：

| 行号 | 当前文案 | 用途 | 建议 `nsh-i18n` key |
| --- | --- | --- | --- |
| L25-27 | `` `第 ${i + 1} 页` `` | 页码文本/无障碍（复用 L74/155/187/245/258） | `detail.media.pageLabel` (`{ page }`) |
| L115 | `` `共 ${count} 页，点击打开网格总览` `` | 缩略图指示器 `accessibilityLabel` | `detail.media.openGridOverview` (`{ count }`) |
| L193 | `` `重试加载${pageLabel(i)}` `` | 重试按钮 `accessibilityLabel` | `detail.media.retryPageA11y` (`{ page }`) |
| L198 | `"图片加载失败，重试"` | 重试按钮可见文本 | `detail.media.loadFailedRetry` |
| L214 | `"作品图片"` | `Carousel` `accessibilityLabel` | `detail.media.artworkImages` |

## 4. 最小单测缺口

受限于只读工具铁律，未扫描现有测试目录；以下为 `PtiloDetailMedia.tsx` 需覆盖的最小单测矩阵：

1. **数量边界钳制**：`count <= 0` 缩略图条不渲染（L43）；`PtiloDetailMedia` 钳制到 `[1, 200]`（L145）；`select(i)` 越界钳制与重复索引不触发 `p.select`（L148-151）。
2. **单图 / 多图分支**：`count === 1` 仅渲染 `ptilo_detail_image_0`（无 `ptilo_detail_media_pager`）；`count > 1` 渲染 `Carousel`。
3. **响应式与 reader 模式**：`onLayout` 宽度 `< 640` 显示 `venire_side_detail_thumbnail_strip`；`>= 640` 且 `!reader` 显示 `venire_side_detail_tabs` 并隐藏缩略图条；`reader=true` 时圆角与横向 padding 为 `0` 且不显示 tabs。
4. **核心交互回调**：点击当前激活页触发 `p.open()`，点击其他页触发 `p.select(i)`（L156）；点击 `venire_side_detail_strip_indicator` 触发 `p.showGrid()`（L116）；`failed(i)` 且有 `retry` 时渲染 `detail_retry_${i}` 并触发 `p.retry(i)`（L184-196）。
5. **无图降级显示**：`image(i)` 为空时缩略图显示页码数字（L91-106），主槽位显示 `pageLabel(i)`（L186-188）。

## 5. 交接备注

- 宿主机 AGY 兜底：后续若实施重构，按 i18n key 抽离 → `nsh-m3` 按钮/Tabs 评估 → 补充单测并跑测试/构建/提交。
