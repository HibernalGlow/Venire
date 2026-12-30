# V29-R210-HEL-HANDOFF-LEDGER-AUDIT 回执

- **日期**: 2026-12-30 | **性质**: 纯只读审计（未改任何源码/热点、未提交、未碰 `vendor/`）
- **范围**: `20261230-r205_hel-*.md` 至 `20261230-r208_hel-*.md`（共 **23** 份回执：R205=8, R207=9, R208=6）
- **约束核验**: `nsh/workbench/App.tsx` = **466** 行（<=600）；全部受审 `.ts/.tsx` 均 <=707 行（<=1000）；近 35 笔提交中 `theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 命中 **0**；`group_c_topbar_real/nsh.json` 无 `nsh-m3` 依赖。

## 一、已落地已提交（R205–R208 全部实存且 `CLEAN`）
- **23/23 回执文档已归档**: R205 (`a389ae39`, `6be31570`, `9fd815c5`, `e12f677e`, `89c6fb14`, `b1af42a2`, `67ea7246`, `b15dc7bf`)；R207 (`6be31570`, `0e8bd063`, `e12f677e`, `89c6fb14`, `6fc74705`, `8df8c81b`, `9facc3a2`)；R208 (`696a1095`, `0af23db0`)。
- **源码与 Shim（全 `CLEAN`，禁用 API = 0，除下述受控例外）**:
  - `group_b_bubbles_real/RealBubblesPopover.tsx` (`a389ae39`, 276L, `id=`=0, `testID=`=4)
  - `venire-ui/src/i18n/dict_core.ts` (707L), `PtiloFollowingPage.tsx` (420L), `ptilo_following_page_{header,views,cards}.tsx` (292/361/371L) → `9fd815c5`
  - `PtiloDetailSidebarModes.tsx` (460L), `PtiloDetailSidebarModeSwitcher.tsx` (249L), `DesktopDetailSidebarHost.tsx` (483L) → `e12f677e`
  - `grid_and_metrics.tsx` (476L), `PtiloLibraryPage.tsx` (400L), `ptilo_library_page_{views,sections}.tsx` (589/504L) → `89c6fb14`
  - `ptilo_recommend_page_{cards,sections}.tsx` (601/577L) → `9facc3a2`
  - `PtiloSearchBoardSections.tsx` (547L), `SearchResultsPane.tsx` (465L) → `67ea7246`
  - `group_c_topbar_real/{nsh.json,shim.nsh.json,nsh-m3.shim.tsx,nsh-m3-icons.shim.ts,venire-ptilo-native.mock.ts,RealTopBarShim.tsx,RealTopBarShim.test.tsx}` → `b15dc7bf`
  - `PtiloSettingsDynamicStages.tsx` (528L) → `8df8c81b`
  - `PtiloSettingsPage.tsx` (515L), `ptilo_library_page_fixtures.tsx` (408L) → `6187b956`
  - `ptilo_recommend_page_sections_parts.tsx` (418L) → `5845fd70`
  - `PtiloExpressiveSlimRail.tsx` (148L), `skwirOpenContract.ts` (352L) → `d169b621`
- **截图与夹具资源（全 `CLEAN`）**:
  - `detail_{docked,center}_light_4panel.png` (`1d9f560a`)、`library_shell_{dark,light}_4panel.png` (`0506875a`)
  - `recommend_desktop_light_4panel.png` (`b1af42a2`)、`recommend_desktop_dark_4panel.png` (`ee88c93f`)、`recommend_mobile_dark_4panel.png` (`de66eeb4`)
  - `search_{light,empty_reset_dark}_4panel.png` (`1ede921a`)、`masonry_{desktop,mobile}_4panel.png` (`6fc74705`)
  - `settings_{desktop,mobile}_vs_cards_4panel.png` (`76539e02`)、`settings_appearance_{dark,light}_4panel.png` (`35649160`)
  - `r207_safebooru_{round2,r1}_{desktop,mobile}_4panel.png` (`3b8feb58`)
  - `proxy_unified_{desktop_dark_latest_vs_hub0,desktop_dark_score_vs_hub0,desktop_dark_latest_vs_search_strip,mobile_dark_latest_vs_hub0}.png` (`7d976c03`)
  - `group_recommend_shell_real/assets/{rank_1..8,work_2..5,work_7,work_8}.png` (`ee88c93f`, 14 张)；`work_{1,6}.png` 保持 `c7d35a8d` 未改。
- **引用的历史提交核验**: `95eec369`, `4ddb4f3b`, `97c8d6b8`, `1be65306`, `2028f767`, `0e8bd063`, `76539e02`, `6be31570`, `6fc74705`, `9facc3a2`, `89c6fb14`, `8df8c81b`, `e12f677e` 全部存在于 `git log`。

## 二、已落地未提交（R205–R208）
- **0 项**（当前工作区脏文件 14 个 + 未跟踪回执 3 份均属 **R209** 波次：`dialogs/`, `search_workspace/`, `PtiloCardsSettingControls.tsx`, `x/` 与 `20261230-r209_hel-clean-*.md`；另 `vendor/ptilo`、`vendor/rossi` 为未跟踪 submodule 状态）。

## 三、仅声明未落地（如实标注阻断，未虚标）
- `nsh/migration/screenshots/group_b_bubbles_real/nsh/real_bubbles_popover_light.png`（`MISSING`，XPC 阻断）
- `nsh/migration/screenshots/group_b_bubbles_real/compare/real_bubbles_popover_light_4panel.png`（`MISSING`，XPC 阻断）
- `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_dark.png`（`MISSING`，`CODE_READY / XPC_BLOCKED`）
- `nsh/migration/screenshots/group_c_topbar_real/nsh/real_topbar_shim_light.png`（`MISSING`，`CODE_READY / XPC_BLOCKED`）
- 注：其余 R205/R207 页面精修（detail/library/recommend/search/settings）均已明确注明新截图待宿主机复跑。

## 四、回退待修 / 受控残留
- **无静默回退**。仅 2 项已在回执中声明的受控残留待后续跟进：
  1. `nsh/workbench/pages/ptilo_me_page_parts.tsx:111-112`（`6187b956`, 449L）：因 `MeColorScheme` 接口必填仍保留 `errorContainer` / `onErrorContainer` 字段名（已安全映射至 `surfaceContainerHighest`/`secondaryContainer`/`colors.error`），`toM3ColorOverrides` 透传已删除。
  2. `nsh/workbench/src/skwirOpenContract.ts:330,345`（`d169b621`, 352L）：`outline` 已改名为 `outlineVariant`，需宿主机确认原生 `venire_skwir_set_theme` 键名兼容。
