# 【V29-R215-HEL-CLEAN-SEARCH】搜索工作区禁用 NSH API 清零 回执

- **日期**：2026-12-30
- **任务**：`V29-R215-HEL-CLEAN-SEARCH`（搜索工作区禁用 NSH API 清零）
- **状态**：静态复核零残留，**未标记 VERIFIED**（未跑 `nsh test`、未跑 Flutter/NSH 截图四联图对比、未执行 git commit）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（Engine running `pid 695`，IPC `not listening on 127.0.0.1:27654`）

## 路径核对与扫描范围

1. **原指令路径核对**：`nsh/workbench/pages/` 下**不存在**任何 `ptilo_search*` 文件（该目录下仅 `rossi/RossiSearchPage.tsx` 文件名含 `search`）。
2. **实际搜索工作区全量复核范围**（含全部 `ptilo_search_*.tsx`、`PtiloSearch*.tsx` 及工作台入口）：
   - `nsh/packages/venire-ui/src/components/search_workspace/`（58 个已跟踪文件）
   - `nsh/workbench/search/`
   - `nsh/workbench/PtiloSearchBoardView.tsx`
   - `nsh/workbench/src/PtiloSearchBoardSections.tsx`
   - `nsh/workbench/SearchWorkspaceShowcase.tsx`
   - `nsh/workbench/pages/rossi/RossiSearchPage.tsx`

## 静态复核结果

检查项：`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`errorContainer`、`onErrorContainer`、`outline`、JSX `id=`、非 `string`（函数形式）`accessibilityLabel`。

| 检查方式 | 退出码 | 结果 |
| --- | ---: | --- |
| `git grep -n -E '(<If\b\|<Each\b\|</If>\|</Each>\|Pressable\|ScrollView\|onCleanup\|numberOfLines\|accessibilityRole\|errorContainer\|onErrorContainer\|\boutline\b\|\bid=\|\bkey=)'` | `1` | **0 命中**（搜索工作区全部目录与入口文件） |
| Python 正则扫描 `accessibilityLabel=\{\s*\(\)\s*=>` | `0` | **0 命中**（无函数形式 `accessibilityLabel`） |
| Python 全量 `id=` 复核（含非 JSX） | `0` | 2 处非违规匹配：`PtiloSearchSmartRouter.ts:44`（Pixiv 小说 URL 正则 `id=(\d+)`）、`PtiloSearchBoardSections.tsx:497`（自定义组件 prop `<SearchTags id={scope.id} ... />`） |

### 说明

- 先前同日回执 `nsh/migration/handoffs/20261230-r209_hel-clean-search-scope.md` 已完成 `search_workspace/` 4 个适配器（`PtiloSearchPresetAdapters.tsx`、`PtiloSearchHistoryAdapters.tsx`、`PtiloSearchBar.tsx`、`PtiloSearchSourceScopeStrip.tsx`）的 `<If>` / `<Each>` / `errorContainer` 清零。
- 全部搜索工作区文件当前对禁用 NSH API 已为零残留，故本轮未修改任何 `.ts` / `.tsx` 源码文件。
- **跨范围顺带发现（未触碰）**：扫描 `nsh/workbench/pages/` 全量文件时发现 `nsh/workbench/pages/ptilo_me_page_parts.tsx` 存在 `errorContainer`（1 处）和 `onErrorContainer`（1 处），不在搜索工作区范围内，已按边界要求保持未改，供调度者后续排期。

## 已执行验证与阻塞

1. `/Users/glow/.local/zeron-cli/zeron status`：退出码 `0`；`Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`。
2. `which nsh`：退出码 `0`，无输出（当前 shell PATH 中无 `nsh` 命令，`/Users/glow/.nsh/bin/` 亦未在默认 PATH 返回结果）。
3. 未能执行 NSH 运行时单测及真实 Flutter/NSH 四联图（`compare_parity.py`）对比，按要求不标为 `VERIFIED`。

## 边界核查

- 仅新增本回执文件 `nsh/migration/handoffs/20261230-r215_hel-clean-search.md`
- 未修改任何源码、未触碰并行任务文件、未执行 `git commit`

## 剩余步骤

- 在具备 NSH 运行时（`nsh` CLI / Zeron IPC）的环境中补跑搜索工作区契约测试与 Flutter/NSH 桌面/移动端四联图对比（`nsh/migration/tools/compare_parity.py`），达标后再更新为 `VERIFIED`。
- 建议另派清理卡处理 `nsh/workbench/pages/ptilo_me_page_parts.tsx` 中的 `errorContainer` / `onErrorContainer`。
