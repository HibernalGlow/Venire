# V29-R181-HEL-PORT-BENTO-MEDIA 回执

- 源码真源（均已 `view_file` 精读）：
  - `flutter/packages/venire_bento_detail/lib/src/centered_media_carousel.dart`
  - `flutter/packages/venire_bento_detail/lib/src/danmaku_overlay.dart`
  - `flutter/packages/venire_bento_detail/lib/src/detail_edge_drag_scroll_controller.dart`
- 产出文件：`nsh/packages/venire-ui/src/components/detail/bento_detail_media_parity.tsx`

## 已 1:1 复刻导出符号

- `MediaCarouselLayout`：`centered` / `leading` 布局模式枚举常量与类型
- `CenteredMediaCarousel`：含 `CenteredMediaCarousel.leading` 静态工厂；实现 `[1, 8, 1]` / `[8, 1]` / `[1, 8]` / `[8, 2]` 权重计算（`computeCarouselWeights` / `buildCarouselSlots`）、`mediaKey`/`pageCount`/`layout`/`activePage` 同步、`focusBeforeOpen`、滚轮横向翻页及缩略图条交互
- `DanmakuSource`：`comments`（评论）、`tags`（标签）、`artistWorks`（画师）、`recommendations`（推荐）
- `DanmakuRegion`：`topHalf` / `full` / `bottomStrip`
- `DanmakuEntry`：含 `text`、`source`、`isSpam`
- `isDanmakuSpamText`：同步镜像 Rust `ptilo_domain::is_danmaku_spam` 过滤规则
- `DanmakuOverlay`：含 `layoutDanmakuTracks` 真实多轨道贪心排布、空文本与垃圾弹幕过滤、区域对齐与 `pointerEvents: "none"` 非阻塞叠加层
- `DetailEdgeDragScrollController`：完整边缘下拉交接状态机（`canPull`、`directionDecided`、`onPull` 接管、`end` 取消滚动惯性防止 fling 穿透、`cancel` 双端清理及速度/偏移计算）

## 约束自检

- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 未将 `style`/`accessibilityLabel`/`accessibilityState` 写成箭头函数，未使用 `numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`
- 所有 `role="button"` 均带中文 `accessibilityLabel`
- 宿主机 AGY 兜底：请执行类型检查/编译与回归测试
