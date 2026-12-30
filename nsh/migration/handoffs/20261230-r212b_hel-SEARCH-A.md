# V29-R212B-HEL-SEARCH-A — NSH 禁用 API 清零（SEARCH-A 分片，16 文件）

- **时间**：2026-12-30T05:08:03-08:00
- **范围**：严格限定以下 16 个文件（均位于 `nsh/packages/venire-ui/src/components/search_workspace/`）
- **状态**：`STATIC_CLEAN`（静态扫描零命中；按指令未跑 `cargo`、未跑全仓测试、未做截图对比，故不标为 `VERIFIED`）
- **禁止目录确认**：未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` 或提交。

## 改动前后禁用/过时 API 计数

| 文件 | 改动前（标签/属性命中） | 改动后 | 主要改动 |
| --- | --- | --- | --- |
| `PtiloSearchArtistScopeBar.tsx` | `Each`: 2, `If`: 4, JSX `key`: 1 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `PtiloSearchBoardAdapters.tsx` | `Each`: 2, `If`: 6, JSX `key`: 1 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `PtiloSearchCategoryGroupedWrap.tsx` | `Each`: 4, `If`: 2, JSX `key`: 2 | 0 | `<If>` 改为三元条件，嵌套 `<Each>` 改为 `.map()` |
| `PtiloSearchControlsAdapters.tsx` | `Each`: 2, `If`: 4, JSX `key`: 1 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `PtiloSearchFavoriteTagsCardAdapter.tsx` | `Each`: 2, `If`: 8, JSX `key`: 1 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `PtiloSearchHistoryAdapters.tsx` | `onErrorContainer`: 3 | 0 | 3 处 `props.scheme().onErrorContainer` 改为活跃主题语义色 `props.scheme().error` |
| `PtiloSearchSourceScopeSheetAdapter.tsx` | `Each`: 4, `If`: 6, JSX `key`: 2 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `PtiloSearchTimelineView.tsx` | `Each`: 2, JSX `key`: 1 | 0 | `<Each>` 改为 `.map()` |
| `PtiloSearchTypeSwitcher.tsx` | `If`: 6 | 0 | 3 组 `<If>` 改为三元条件 |
| `_TimelineBucketSection.tsx` | `Each`: 2, `If`: 2, JSX `key`: 1 | 0 | `<If>` 改为三元条件，`<Each>` 改为 `.map()` |
| `ptilo_collection_filter_bar.tsx` | `Each` 导入 + 标签: 4, JSX `key`: 2 | 0 | 移除 `Each` 导入，2 处 `<Each>` 改为 `.map()` |
| `ptilo_local_ranking_preset_gallery.tsx` | `Each` 导入 + 标签: 4, JSX `key`: 2 | 0 | 移除 `Each` 导入，2 处 `<Each>` 改为 `.map()` |
| `ptilo_local_ranking_preset_selector.tsx` | `Each` 导入 + 标签: 4, JSX `key`: 2 | 0 | 移除 `Each` 导入，2 处 `<Each>` 改为 `.map()` |
| `ptilo_pawchive_favorite_works_sliver.tsx` | `Each` 导入 + 标签: 2, JSX `key`: 1 | 0 | 移除 `Each` 导入，`<Each>` 改为 `.map()` |
| `ptilo_search_bar_and_controls.tsx` | `Each` 导入 + 标签: 2, JSX `key`: 1 | 0 | 移除 `Each` 导入，`<Each>` 改为 `.map()` |
| `ptilo_search_board_widgets.tsx` | `Each` 导入 + 标签: 8, JSX `key`: 4 | 0 | 移除 `Each` 导入，4 处 `<Each>` 改为 `.map()` |
| **合计** | `Each` 标签 44（22 对）+ 导入 6、`If` 标签 38（19 对）、JSX `key` 22、`onErrorContainer` 3 | **0** | 16 文件 `348 insertions(+), 427 deletions(-)` |

## 静态自检结果

- 复扫规则覆盖：`</?Each\b`、`Each` 导入、`</?If\b`、`If` 导入、`</?Pressable\b`、`</?ScrollView\b`、`onCleanup`、`numberOfLines=`、`fit=`、`errorContainer`、`onErrorContainer`、`outline`、`accessibilityRole=`、JSX `id=`、JSX `key=`、裸写颜色 token 字符串（`tertiaryContainer`/`onTertiaryContainer`/`errorContainer`/`onErrorContainer` 等）。
- 复扫结果：16 个文件全部 `{}`，`POST-EDIT TOTALS: {}`。
- `accessibilityLabel` 逐行核查：共 48 处，全部为字符串字面量、模板字符串或 string 字段表达式。
- 误报甄别：
  - `PtiloSearchHistoryAdapters.tsx` 第 152–162 行的 `key = "unknown"` 等为 `ptiloGroupSearchItemsByTimeline` 内部局部变量赋值，非 JSX `key=` 属性，已保留。
  - `PtiloSearchTypeSwitcher.tsx` 第 41 行的 `t.id === props.selectedType()` 为数组查找比较表达式，非 JSX `id=` 属性，已保留。
- `git diff --stat -- nsh/packages/venire-ui/src/components/search_workspace/` 确认仅上述 16 个文件有改动（`16 files changed, 348 insertions(+), 427 deletions(-)`）。

## 剩余风险与后续验证

1. 本轮按任务要求仅做静态扫描自检，未运行 TypeScript 类型检查、`cargo` 编译、单元测试或桌面/移动端 Flutter vs NSH 四联图对比。
2. `PtiloSearchCategoryGroupedWrap.tsx` 与 `_TimelineBucketSection.tsx` 中原本传给 `<Each key={(it) => props.itemKey(...)}>` 的回调在改为 `.map()` 后不再传 JSX `key=`；外层 `itemKey` prop 签名保持不变以兼容调用方，无破坏性 API 变更。
3. `PtiloSearchHistoryAdapters.tsx` 中 3 处 `props.scheme().onErrorContainer` 位于 `detailHexAlpha(props.scheme().error, 0.16)` 背景上，已替换为 `props.scheme().error`，后续需在亮/暗双主题下用截图确认文本对比度。
