# V29-R207-HEL-API-AUDIT 回执（只读）

- **范围**：`nsh/workbench/pages/`、`nsh/workbench/src/`、`nsh/packages/venire-ui/src/components/`（共 **765** 个 `.ts/.tsx/.js/.jsx/.mjs/.cjs`；排除 `flutter_parity/`、`venire_swimlane`、`.test.`）
- **源码改动**：无（纯只读扫描；未碰任何禁用文件及 `done_queue.jsonl`）

## 统计总览（排除单行注释）

| 严重度 | 禁用 API | 命中数（文件数） | 最小修复建议 |
| --- | --- | --- | --- |
| **P0 运行时崩溃/无导出** | `Each`（import / JSX） | import **150**（150） / JSX **338**（190） | 改用 `{() => items().map((item, i) => ...)}` |
| **P0 运行时崩溃/无导出** | `If`（import / JSX） | import **11**（11） / JSX **428**（76） | 改用 `{() => cond() ? <A /> : <B />}` |
| **P0 运行时崩溃/无导出** | `Pressable`（import / JSX） | import **52**（52） / JSX **174**（52） | 改用 `<View onClick={...} style={{ cursor: "pointer" }}>` |
| **P0 运行时崩溃/无导出** | `ScrollView`（import / JSX） | import **25**（25） / JSX **32**（24） | 改用 `from "nsh"` 的 `<Scroll>` |
| **P0 运行时崩溃/无导出** | `onCleanup` | **3**（1） | 改用 `from "nsh"` 的 `cleanup(...)` |
| **P0 运行时崩溃/无导出** | `onMount` | **0**（0） | 已清零 |
| **P1 缺失 Token / 无效属性** | `errorContainer` | **102**（63） | 改用 `colors.error`（带透明背景）或 `secondaryContainer` |
| **P1 缺失 Token / 无效属性** | `onErrorContainer` | **97**（54） | 改用 `colors.onError` / `colors.error` |
| **P1 缺失 Token / 无效属性** | `outline`（主题/属性） | **57**（17） | 改用 `colors.outlineVariant` |
| **P1 缺失 Token / 无效属性** | JSX `numberOfLines=` | **82**（21） | 改用 `style={{ maxLines, textOverflow: "ellipsis" }}` |
| **P1 缺失 Token / 无效属性** | `accessibilityLabel={() => ...}` | **28**（9） | 传静态/即时求值 `string`，勿传函数 |
| **P1/P2 需人工复核** | JSX `id=` | **19**（8） | 若为原生宿主元素改 `key`/业务 prop；自定义组件可保留 |
| **已清零** | `accessibilityRole` / `<Image fit=` | **0** / **0** | 无需处理 |

## P0 高优先精确清单（摘录）

- `onCleanup`（全部 3 处）：`nsh/packages/venire-ui/src/components/chrome/navigation_transitions_parity.tsx:11,362,515`
- `ScrollView`（24 文件 32 处，高频）：`media/media_player_extra_views_parts.tsx:239,358,492`、`detail/ptilo_artist_related_sheet.tsx:27,433`、`detail/ptilo_artist_workspace.tsx:256,286`、`library/ptilo_following_user_rail.tsx:55,274`、`library/ptilo_library_and_following_views.tsx:122,175`、`x/ui/x_dm_view.tsx:61,138`、`x/ui/x_lists_view.tsx:42,113`
- `Each` 集中区：`detail`(77)、`search_workspace`(68)、`discover`(36)、`dialogs`(31)、`downloads`(30)、`settings`(25)、`library`(24)
- `If` 集中区：`detail`(107)、`search_workspace`(65)、`library`(54)、`settings`(53)、`x`(50)、`downloads`(30)、`dialogs`(27)
- `Pressable` 集中区：`detail`(116)、`downloads`(47)、`x`(5)、`dialogs`(3)、`media`(3)

## P1 精确清单（摘录）

- `accessibilityLabel` 传函数（全部 9 文件 28 处）：`detail/ptilo_artist_selection_bar.tsx:126,163,186,209,240,263,288,386`、`downloads/ptilo_downloads_view_parts.tsx:47,164,268,311,399,489,541`、`downloads/ptilo_downloads_view.tsx:255,295,396`、`detail/ptilo_detail_download_feedback.tsx:144,238`、`detail/ptilo_detail_illust_modes.tsx:41,168`、`downloads/ptilo_download_path_planner_card_parts.tsx:129,346`、`downloads/ptilo_download_path_planner_widgets.tsx:260,312`、`detail/ptilo_artist_related_sheet.tsx:71`、`detail/ptilo_artist_workspace.tsx:294`
- `workbench/pages/` 中 `errorContainer`（5 处）：`PtiloSettingsPage.tsx:447`、`ptilo_library_page_fixtures.tsx:272`、`ptilo_me_page_parts.tsx:111,139`、`ptilo_recommend_page_sections_parts.tsx:322`
- `workbench/src/` 中 `outline`（3 处）：`PtiloExpressiveSlimRail.tsx:26`、`skwirOpenContract.ts:330,345`
- `numberOfLines=` 高频：`settings/ptilo_settings_bento_interaction_tiles.tsx`(12)、`settings/ptilo_settings_bento_home_parts.tsx`(9)、`settings/ptilo_settings_bento_visual_tiles.tsx`(8)、`settings/ptilo_settings_bento_visual_tiles_parts.tsx`(8)、`detail/ptilo_artist_related_sheet.tsx`(7)
- `id=`（多为自定义组件 prop，仅提示复核）：`workbench/src/DesktopDetailSidebarHost.tsx:138`、`sidebar/VenireSidebarWorkspaceHeader.tsx:98`、`sidebar/VenireSidebarWorkspaceQuickStrip.tsx:86`、`sidebar/navigation_workspace_parity.tsx:509,599,711,824,928`、`bubbles/VenireWorkspaceSwitcherPopover.tsx:378`、`me/PtiloMeContentWidgets.tsx:122`、`me/PtiloMeContentWidgetsParts.tsx:87,246,327,384`、`me/PtiloMeControlWidgets.tsx:58,135,223,313,393`

## 备注与后续建议

- 完整扫描 JSON 已暂存于 `/tmp/hel_api_audit_full.json`；建议后续分波次优先清理 P0（`onCleanup` -> `ScrollView` -> `Pressable` -> `Each`/`If`）。
- 热点文件 Top 5：`detail/detail_tokens.ts`(28)、`downloads/ptilo_downloads_view_parts.tsx`(26)、`detail/ptilo_artist_selection_bar.tsx`(24)、`detail/ptilo_artist_related_sheet.tsx`(20)、`detail/ptilo_detail_bento_sections.tsx`(20)。
