# V29-R162-HEL-UI-PG-DISC-SHLF 回执

- **任务**: 优化 `nsh/workbench/pages/ptilo_discover_page_shelves.tsx` 发现页架列 UI 与无障碍属性
- **状态**: 代码已落地（未执行构建/测试/提交，交由宿主机 AGY 兜底）

## 改动摘要

1. **`DiscoverHotTagsShelf`**
   - “探索”查看更多按钮补齐 `testID="discover-hot-tags-open-all"`、`accessibilityLabel` 与 `accessibilityState={{ disabled: !props.onOpenAll }}`。
   - 热度标签卡片 `role="button"` 补齐 `accessibilityLabel`（含中/日文标签名）与 `accessibilityState={{ disabled: !props.onOpenTag }}`。
2. **`DiscoverPixivisionShelf`**
   - 编辑态标题由 `"特辑 Pixivision"` 统一为 `"精选特辑"`，消除中英文混杂标签。
   - 特辑卡片 `role="button"` 补齐 `accessibilityLabel`（含主推/特辑类型、标题、分类与日期）与 `accessibilityState={{ disabled: !props.onOpenArticle }}`。
3. **`DiscoverShaftRanksBento`**
   - 编辑态与主标题由 `"Shaft 精选榜单"` 统一为 `"精选榜单"` / `"精选榜单 · 画师 / 系列 / 专题"`，消除中英文混杂标签。
   - 各榜单入口卡片 `role="button"` 补齐 `accessibilityLabel`（含榜单名、副标题及画师榜单说明）与 `accessibilityState={{ disabled: false }}`。

## 核查结果

- **静态硬编码色值**: 文件内无十六进制/RGB 静态色值，全部经 `useDiscoverSemanticPalette()`、`deriveCoverTintedSurface()` 或 M3 `ColorRole` 驱动。
- **契约与导入**: 零新增导入，原有 props 与导出函数签名（`DiscoverHotTagsShelf`、`DiscoverPixivisionShelf`、`DiscoverShaftRanksBento`）保持不变。
- **禁区遵守**: 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`；未调用 `run_command` / `grep_search` / `list_dir`。
