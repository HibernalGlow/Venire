# Handoff: 【V28-BIG-NSH36-M3E-USAGE-R35】`nsh-m3@0.3.3` 复用率全仓盘点

- **Date**: 2026-12-28 01:12 -08:00
- **Task**: `NSH-36`（`nsh/packages/venire-ui/src/components/` 全仓 `nsh-m3@0.3.3` 直接引用与可替换热点盘点）
- **Branch / Commit**: 只读审计，未改动任何业务源码或热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

## 1. 全仓总览（`exit_code: 0`）

- **子目录数**：28 个（无根目录散落文件）
- **实现文件总数**：508 个（排除 `index.ts` 与 `*.test.ts(x)`）
- **直接引用 `nsh-m3` 文件数**：**50 / 508（9.8%）**
- **口径说明**：统计各实现文件对 `nsh-m3` 的**直接 import**；经 `expressive/` 或其他封装层间接复用 `nsh-m3` 的文件不重复计入直接分子。

### 9 大目标组件直接引用文件数
| 组件 | 引用文件数 | 占全仓 508 文件比例 |
| --- | ---: | ---: |
| `Button` | 19 | 3.7% |
| `ButtonGroup` | 15 | 3.0% |
| `Chip` | 13 | 2.6% |
| `Card` | 12 | 2.4% |
| `Badge` | 12 | 2.4% |
| `IconButton` | 8 | 1.6% |
| `Shape` | 8 | 1.6% |
| `Divider` | 4 | 0.8% |
| `Switch` | 3 | 0.6% |

> 其他高频 `nsh-m3` 引用：`Icon` (20)、`ButtonGroupItem` (13)、`MaterialShape` (7)、`CHECK` (5)、`Slider` (5)、`ColorRole` (5)、`VIEW_AGENDA` (4)、`LAYERS` (4)、`CLOSE` (4)、`SETTINGS` (3)、`CROP_SQUARE` (3)、`DASHBOARD` (3)、`LIST` (3)、`LoadingIndicator` (3)、`TUNE` (3)。

## 2. 28 子目录复用率总表

| 子目录 | 直接引用 / 总数 | 复用率 | Button | IconBtn | Chip | Card | BtnGroup | Switch | Divider | Badge | Shape |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `expressive` | 15 / 21 | **71.4%** | 0 | 3 | 0 | 0 | 4 | 1 | 1 | 2 | 6 |
| `widget_board` | 5 / 8 | **62.5%** | 2 | 2 | 2 | 0 | 1 | 0 | 0 | 0 | 2 |
| `local_ranking` | 2 / 4 | **50.0%** | 1 | 0 | 2 | 0 | 1 | 0 | 0 | 0 | 0 |
| `tag_article_cards` | 1 / 2 | **50.0%** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| `chrome` | 3 / 7 | **42.9%** | 2 | 1 | 1 | 0 | 2 | 0 | 1 | 1 | 0 |
| `telegram` | 6 / 16 | **37.5%** | 3 | 0 | 1 | 2 | 0 | 0 | 0 | 3 | 0 |
| `sites` | 1 / 3 | **33.3%** | 1 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 0 |
| `me` | 4 / 18 | **22.2%** | 2 | 0 | 2 | 1 | 1 | 1 | 0 | 0 | 0 |
| `sidebar` | 2 / 9 | **22.2%** | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| `x` | 3 / 26 | **11.5%** | 2 | 0 | 1 | 2 | 0 | 0 | 0 | 2 | 0 |
| `settings` | 4 / 90 | **4.4%** | 3 | 0 | 1 | 4 | 3 | 0 | 0 | 3 | 0 |
| `detail` | 3 / 75 | **4.0%** | 3 | 2 | 2 | 2 | 2 | 1 | 1 | 0 | 0 |
| `search_workspace` | 1 / 54 | **1.9%** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `discover` | 0 / 36 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `library` | 0 / 24 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `downloads` | 0 / 22 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `dialogs` | 0 / 21 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `reactions` | 0 / 14 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `icons` | 0 / 13 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `quick_review` | 0 / 12 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `web_media` | 0 / 7 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `detail_real` | 0 / 6 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `bubbles` | 0 / 5 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `cards` | 0 / 5 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `shaft_rank_cards` | 0 / 4 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `energy` | 0 / 3 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `gesture` | 0 / 2 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `mobile` | 0 / 1 | 0.0% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## 3. 剩余可替换热点清单（Top 25，按交互/控件信号分降序）

### A. 建议优先改造的手写组件（非 `.gen.tsx`）
| 文件 | 行数 | press | div | chip | toggle | 建议替换为 `nsh-m3` |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `search_workspace/PtiloSearchHistoryAdapters.tsx` | 760 | 5 | 0 | 32 | 21 | `Chip` / `Switch` / `ButtonGroup` |
| `library/PtiloLibraryAdapter.tsx` | 698 | 20 | 0 | 6 | 21 | `Button` / `IconButton` / `Chip` |
| `settings/PtiloCardsSettingControls.tsx` | 895 | 3 | 4 | 22 | 7 | `Card` / `Chip` / `Divider` / `Switch` |
| `settings/PtiloSettingsLeafInputs.tsx` | 677 | 2 | 0 | 17 | 16 | `Switch` / `Chip` / `Button` |
| `search_workspace/PtiloSearchPresetAdapters.tsx` | 694 | 9 | 1 | 7 | 14 | `Chip` / `ButtonGroup` / `Divider` |
| `downloads/PtiloDownloadProgressAndStatus.tsx` | 679 | 6 | 0 | 16 | 5 | `Card` / `Badge` / `Chip` |
| `detail_real/PtiloRealDetailIdentityCard.tsx` | 364 | 12 | 0 | 5 | 10 | `Card` / `Button` / `Chip` |
| `detail_real/PtiloRealDetailWorkspace.tsx` | 242 | 1 | 0 | 3 | 22 | `ButtonGroup` / `Chip` / `Switch` |
| `search_workspace/PtiloSearchSourceScopeStrip.tsx` | 626 | 11 | 1 | 7 | 6 | `ButtonGroup` / `Chip` / `Divider` |

### B. 代码生成热点（`*.gen.tsx`，建议从生成器模板统一升级）
- `detail/ptilo_detail_bento_sections.gen.tsx` (321 行, press=23, chip=28)
- `settings/ptilo_cards_setting_entries.gen.tsx` (147 行, press=18, chip=16, toggle=16)
- `settings/ptilo_settings_download_live_stage.gen.tsx` (165 行, press=18, chip=15, toggle=14)
- `search_workspace/ptilo_search_board_widgets.gen.tsx` (174 行, press=13, chip=20, toggle=5)
- `downloads/ptilo_download_center_tools.gen.tsx` (187 行, press=25, chip=9)
- `dialogs/ptilo_expressive_datetime_range_dialog.gen.tsx` (239 行, press=24, chip=10)
- `settings/ptilo_settings_navigation_live_stage.gen.tsx` (183 行, press=18, chip=1, toggle=12)
- `downloads/ptilo_download_path_planner_card.gen.tsx` (236 行, press=21, chip=10)
- `settings/ptilo_settings_browse_stage.gen.tsx` (136 行, press=16, chip=1, toggle=13)
- `settings/ptilo_fushi_video_diagnostic_probes_part.gen.tsx` (168 行, press=17, chip=12)
- `dialogs/ptilo_unified_collection_filter_content.gen.tsx` (228 行, press=12, chip=12, toggle=3)
- `reactions/ptilo_reaction_wheel_settings_section.gen.tsx` (124 行, press=15, chip=1, toggle=10)
- `settings/ptilo_settings_spotlight_nav_stage.gen.tsx` (196 行, press=12, chip=13)
- `settings/ptilo_settings_bento_home.gen.tsx` (245 行, press=21, chip=4)
- `search_workspace/ptilo_visual_search_builder_sheet.gen.tsx` (159 行, press=10, chip=14)
- `dialogs/ptilo_extra_dialogs.gen.tsx` (231 行, press=13, chip=9)

## 4. 下一步建议
1. 按投入产出比先替换 **A 类 9 个手写适配器**（尤其 `search_workspace/`、`library/`、`settings/`、`downloads/`），优先复用 `nsh-m3@0.3.3` 的 `Chip`、`Switch`、`ButtonGroup`、`Card`、`Divider`。
2. `discover/` (0/36)、`library/` (0/24)、`downloads/` (0/22)、`dialogs/` (0/21) 四大 `0%` 子目录可作为下一波迁移专项；`*.gen.tsx` 文件统一走生成模板改造以防回退。
