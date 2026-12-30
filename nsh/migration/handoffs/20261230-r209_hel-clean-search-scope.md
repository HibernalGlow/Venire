# R209 / V29-R210-HEL-CLEAN-SEARCH-SCOPE 回执

- **日期**：2026-12-30
- **任务**：P0 API 清零 · `search_workspace` `<Each>` / `<If>` / `errorContainer`
- **范围**：仅修改 `nsh/packages/venire-ui/src/components/search_workspace/` 下 4 个文件

## 修改文件与统计
| 文件 | 行数 | 主要变更 |
| --- | ---: | --- |
| `PtiloSearchPresetAdapters.tsx` | 690 | 14 处 `<If>` → 三元渲染；2 处 `<Each>` → `.map(...)`（直接传入值而非 getter） |
| `PtiloSearchHistoryAdapters.tsx` | 755 | 12 处 `<If>` → 三元渲染；1 处 `<Each>` → `.map(...)`；2 处 `props.scheme().errorContainer` → `detailHexAlpha(props.scheme().error, 0.16)` |
| `PtiloSearchBar.tsx` | 602 | 10 处 `<If>` → 三元渲染；3 处 `<Each>` → `.map(...)` |
| `PtiloSearchSourceScopeStrip.tsx` | 624 | 10 处 `<If>` → 三元渲染；1 处 `<Each>` → `.map(...)` |

- `git diff --stat`: `4 files changed, 281 insertions(+), 309 deletions(-)`

## 约束与防回退核对
- **8f17c5d4 保护**：`git show 8f17c5d4` 改动位于 `nsh/workbench/` 与 `group_search_shell_real/`，本次未触碰；搜索筛选、空态、Overlay、回调与 testID 逻辑 100% 保留。
- **禁忌文件**：未碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。
- **构建约束**：未跑 `cargo`，未碰 `nsh/workbench/target`。

## 静态自检结果
- `git grep -n -E '(<If\b|<Each\b|</If>|</Each>|Pressable|ScrollView|onCleanup|numberOfLines|accessibilityRole|errorContainer|\bfit=|\boutline\b|\bkey=)'`：**CLEAN: 0 hits**
- 单文件行数上限（<=1000 行）：4 个文件均达标（最高 755 行）。
- 仅按任务要求执行静态自检，未运行运行时截图测试。
