# Handoff: group-polish-audit -> coordinator (`V28-BIG-NSH40-A11Y-SWEEP-R29`)

- **From**: `@group-polish-audit`
- **To**: `coordinator`
- **Task**: `NSH-40`（`backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`，ordinal `40000`）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（本轮范围硬编码 `#6B8E42`、`numberOfLines` 代码残留、内联 `<svg>`、超 1000 行大文件均已确认 **0**；已最小修复 1 处 `numberOfLines` 残留与 6 处手写 `role="button"` `accessibilityLabel`；剩余 153 处手写与 910 处 `.gen.tsx` 需按模块分批或通过 AST emit 规则补齐）

## 1. 扫描范围与写域合规
- **扫描范围**：`nsh/packages/venire-ui/src/components/`（排除 `detail/`、`settings/`、`expressive/`、`chrome/`），共 **326 个 `.ts/.tsx` 文件**，修复后总计 **59,103 行**（修复前 **59,091 行**）。
- **未触碰**：热点文件（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）及排除目录（`detail/`、`settings/`、`expressive/`、`chrome/`）。
- **未执行**：`git commit`。

## 2. 巡检清零统计（修复前 → 修复后）
| 指标 | 修复前 | 修复后 | 变化 | 说明 |
| --- | ---: | ---: | ---: | --- |
| 扫描文件数 | 326 | 326 | 0 | 排除 `detail/settings/expressive/chrome` |
| 总行数 | 59,091 | 59,103 | +12 | 仅新增 6 行 `accessibilityLabel` 与样式精简 |
| 超 1000 行大文件 | **0** | **0** | 0 | 最大文件为 `downloads/PtiloDownloadPathPlannerAdapter.tsx`（763 行） |
| 硬编码 `#6B8E42` | **0** | **0** | 0 | 已全量清零 |
| 内联 `<svg>` | **0** | **0** | 0 | 已全量清零 |
| `numberOfLines`（代码） | 1 | **0** | **-1** | 已移除 `me/MeTinyBadge.gen.tsx:15` 样式中的 `numberOfLines: 1` |
| `numberOfLines`（注释） | 1 | 1 | 0 | `telegram/telegram_formatters.ts:45` 说明注释 |
| `role="button"` 缺 `accessibilityLabel`（手写 `.tsx`） | 159 | **153** | **-6** | 已完成 5 个文件 6 处最小修复 |
| `role="button"` 缺 `accessibilityLabel`（`.gen.tsx`） | 910 | 910 | 0 | 建议在 `ptilo_ast/emit.dart` 规则层统一补齐 |

### 范围内 Top 10 最大文件（均 < 1000 行）
| 文件 | 行数 |
| --- | ---: |
| `downloads/PtiloDownloadPathPlannerAdapter.tsx` | 763 |
| `downloads/PtiloDownloadStorageAdapter.tsx` | 747 |
| `icons/app_glyphs_part1.ts` | 705 |
| `icons/app_glyphs.ts` | 701 |
| `library/PtiloLibraryAdapter.tsx` | 698 |
| `search_workspace/PtiloSearchHistoryAdapters.tsx` | 689 |
| `search_workspace/PtiloSearchPresetAdapters.tsx` | 689 |
| `icons/app_glyphs_part6.ts` | 689 |
| `downloads/PtiloDownloadProgressAndStatus.tsx` | 679 |
| `widget_board/VenireWidgetBoard.tsx` | 677 |

## 3. 本轮最小安全修复清单（6 文件 / 7 处）
1. `me/MeTinyBadge.gen.tsx:15` — 移除不兼容的 `numberOfLines: 1`，保留 `textOverflow: "ellipsis"`。
2. `me/PtiloDownloadActiveStrip.tsx:110` — 为任务行按钮补齐 `accessibilityLabel={task()?.title ?? "下载任务"}`。
3. `downloads/PtiloSaveWhileReadingAdapter.tsx:89` — 为站点开关补齐 `accessibilityLabel={site().id}`。
4. `shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx:35` — 为画师卡片按钮补齐 `accessibilityLabel={props.item.name}`。
5. `discover/PtiloShaftRankCardsAdapter.tsx:293` — 为作品预览按钮补齐 `accessibilityLabel={art().title || \`画师作品预览 ${art().id}\`}`。
6. `mobile/VenireEnergyFloatingDock.tsx:170` — 为底部导航项补齐 `accessibilityLabel={dest.label}`。
7. `mobile/VenireEnergyFloatingDock.tsx:200` — 为工作区切换球补齐 `accessibilityLabel="切换工作区"`。

## 4. 剩余待处理项（手写缺失 `accessibilityLabel` Top 目录）
- `downloads`: 51 处（`PtiloDownloadStorageAdapter.tsx` 14、`PtiloDownloadPathPlannerAdapter.tsx` 12、`PtiloDownloadsViewAdapter.tsx` 9 等）
- `detail_real`: 29 处（`PtiloRealDetailIdentityCard.tsx` 12、`PtiloRealDetailTopToolbar.tsx` 6 等）
- `quick_review`: 29 处（`PtiloQuickReviewStageAdapter.tsx` 10、`PtiloQuickReviewChromeAdapter.tsx` 7 等）
- `library`: 20 处（`PtiloLibraryAdapter.tsx` 20）
- `search_workspace`: 19 处（`PtiloSearchSourceScopeStrip.tsx` 8、`PtiloSearchPresetAdapters.tsx` 7、`PtiloSearchBar.tsx` 4）
- `web_media`: 5 处（`PtiloBrowserBubbleAdapter.tsx` 3、`PtiloWebMediaAdapter.tsx` 2）
- `.gen.tsx`: 910 处（`library` 144、`discover` 143、`dialogs` 123、`search_workspace` 120、`x` 102、`downloads` 92、`me` 87、`reactions` 46、`quick_review` 26、`telegram` 26、`web_media` 1）

## 5. 验证记录与环境说明
- 本地复扫 Python 脚本（`client:run_command`）：`exit 0`，上述全部数据均来自修复后实测。
- `nsh check --offline`：当前会话未挂载 `/Users/glow/.local/bin`（`exit 126: Operation not permitted`），需在宿主机终端或关联目录后复跑 `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline`。
