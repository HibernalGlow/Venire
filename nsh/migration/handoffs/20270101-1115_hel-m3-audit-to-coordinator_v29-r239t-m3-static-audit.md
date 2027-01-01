# [V29-R239T-HEL-M3-AUDIT] nsh-m3 0.3.3 组件使用只读静态审计与迁移清单

- **任务标记**：`V29-R239T-HEL-M3-AUDIT`
- **From**：`hel-m3-audit`
- **To**：`coordinator`
- **模式**：只读静态审计（不改源码、不动共享热点文件、不修改系统设置、不触碰 Telegram/Quill）
- **状态**：`PARTIAL`（静态扫描与可执行校验已完成；因 `nsh-m3 0.4.3` 与 `nsh 0.11.1` 版本不兼容阻塞 `nsh test` 及截图，**未标为 `VERIFIED`**）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

## 1. 可执行验证结果

| 命令 | 退出码 | 关键输出 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline VenireThemeTokens.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |

- **截图 / 四联图（`compare_parity.py`）**：因上述 `nsh-m3` 版本漂移导致测试宿主无法启动，本轮未产出原图与四联图（MAE / Match 记为未验证，不伪造）。

## 2. 扫描范围与总览指标

- 扫描目录（剪枝排除 `node_modules` / `target` / `.nsh` / `dist` / `build` / `.git` / `.cargo`，排除 `*.test.*` / `*.spec.*`）：
  - 非测试 TS/TSX 总计：**1056** 个（`nsh/workbench`: **334**，`nsh/packages/venire-ui/src`: **722**）。
- `nsh-m3` 导入统计：
  - `import` 语句 **620** 条，涉及 **533** 个唯一非测试文件。
  - 子路径：`nsh-m3` **529** 条，`nsh-m3/icons/rounded` **91** 条（未使用其他 `icons/{filled,outlined,rounded-filled,sharp,sharp-filled}` 子路径）。
  - 高频导入符号：`Button`(356), `Card`(220), `Chip`(129), `Badge`(110), `ButtonGroup`(107), `ButtonGroupItem`(104), `Divider`(103), `Icon`(98), `IconButton`(92), `Switch`(73), `TextField`(38), `Shape`(29), `Slider`(24), `MaterialShape`(17), `LinearProgressIndicator`(14), `SearchBar`(11), `LoadingIndicator`(10), `Dialog`(10), `Avatar`(7), `Tooltip`(7), `Menu`(6), `MenuItem`(6), `CircularProgressIndicator`(5), `ListItem`(5)。
- 通用命名 TSX 组件文件：
  - 已引入 `nsh-m3`（薄适配/组合）：**272** 个文件。
  - 未引入 `nsh-m3`（潜在手搓/残留）：**87** 个文件。
- 裸 `<Pressable>` 使用：**0** 处。

## 3. P0 阻塞发现：nsh-m3 版本漂移（规范 0.3.3 vs 实测 0.4.3）

- **规范声明**（`AGENTS.md`、`backlog/decisions/nsh-m3-vanilla-design-system.md`、`nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`）：锁定 `nsh-m3 0.3.3`，匹配 `nsh 0.11.1`。
- **实际清单**：
  - `nsh/workbench/nsh.json` 使用浮动分支：`"nsh-m3": { "github": "H2Sxxa/nsh-m3", "rev": "main" }`。
  - `nsh/workbench/nsh.lock` 实际解析为：`"version": "0.4.3"`, `"commit": "7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1"`。
- **直接后果**：`nsh test --target macos --offline` 报错 `nsh-core requires nsh 0.12.0; this is nsh 0.11.1`，阻断所有 macOS headless/测试验证；且 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 已是新版导出（70 个导出项，含 `ThemeReveal`、`ThemeToggleButton`、`SplitButton`、`FabMenu` 等）。
- **建议（交由 coordinator 决定）**：二选一锁定——（A）将 `nsh/workbench/nsh.json` 与 `nsh.lock` 固定回兼容 `nsh 0.11.1` 的 `nsh-m3 0.3.3` tag/commit；（B）同步升级本机/CI `nsh` 运行时至 `>=0.12.0` 并更新 `AGENTS.md` 与 `backlog/decisions/nsh-m3-vanilla-design-system.md`。

## 4. 手搓平行通用 M3 组件清单（未导入 `nsh-m3`）

### A. 明确平行于 `nsh-m3` 的通用控件（优先迁移）

| 文件路径 | 导出组件 / 符号 | 对应 `nsh-m3` 替代 | 迁移建议 |
|---|---|---|---|
| `nsh/workbench/src/flutter_parity/venire_design_system/calm_controls.tsx` | `CalmButton`, `CalmIconButton`, `CalmBadge`, `CalmFilterChip`, `CalmInputChip` | `Button`, `IconButton`, `Badge`, `Chip` | 保留 `CalmButtonVariant` / `CalmBadgeTone` 语义枚举，内部改包 `nsh-m3` 薄适配；移除手写加载圆环与硬编码 `success`/`warning` hex |
| `nsh/packages/venire-ui/src/primitives.tsx` | `VenireEnergyBadge`, `VenireSurfaceCard`, `VenireSidebarItem`, `VenireIconActionButton`, `VenirePillButton`, `VenirePopover` | `Badge`, `Card`, `SidebarItem`, `IconButton`, `Button`, `Menu`/popover | 将通用表面/按钮/徽章迁到 `nsh-m3`；73 处硬编码 Tailwind hex 改为读取主题角色 |
| `nsh/workbench/src/flutter_parity/venire_notifications_widgets.tsx` | `VenireToastPositionPicker`, `VenireToastCard`, `VenireToastHostView` | `Snackbar` / `SnackbarHost` + `Card` | 保留队列/位置策略在领域层，展示层复用 `nsh-m3` |
| `nsh/workbench/src/flutter_parity/venire_shell_ui/desktop_and_reader_hosts.tsx` | `VenireDesktopMenu` | `Menu` / `ContextMenu` / `MenuItem` | 迁移为 `nsh-m3` 菜单原语薄适配 |
| `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafSections.tsx` | `PtiloSettingsGroupCard`, `PtiloExpressiveDialogShell` | `Card`, `Dialog` | 对话框壳层与分组卡片改包 `nsh-m3` `Dialog` / `Card` |
| `nsh/packages/venire-ui/src/components/settings/ptilo_pawchive_account_dialog.tsx` | `Tree_showPtiloPawchiveAccountDialog` | `Dialog` | 去除 `Tree_*` 直译壳，改为 `nsh-m3` `Dialog` 薄适配 |
| `nsh/packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons.tsx` | `PtiloDialogCancelButton`, `PtiloDialogConfirmButton`, `PtiloDialogActionRow` | `Button` | 统一复用 `nsh-m3` `Button` |
| `nsh/packages/venire-ui/src/components/dialogs/PtiloTagActionMenuRow.tsx` | `PtiloTagActionMenuRow`, `PtiloTagActionMenuList` | `MenuItem` / `ListItem` | 评估迁移到 `nsh-m3` `MenuItem`/`ListItem` |
| `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus.tsx` | `PtiloDownloadTaskStatusCard`, `PtiloDownloadConfirmDialog` | `Card`, `Dialog`, `LinearProgressIndicator` | 复用 `nsh-m3` `Dialog`/`Card` |
| `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapterParts.tsx` | `PtiloDownloadMigrationWizardDialogAdapter` | `Dialog` | 复用 `nsh-m3` `Dialog` |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx` | `PtiloSearchBar` | `SearchBar` / `SearchView` | 与 `nsh-m3` `SearchBar` 对齐薄适配 |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchControlsAdapters.tsx` | `PtiloSearchModeTabs` | `Tabs` / `Tab` | 复用 `nsh-m3` `Tabs`/`Tab` |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeSheetAdapter.tsx` | `PtiloSearchSourceScopeSheetAdapter` | `BottomSheet` / `SideSheet` | 复用 `nsh-m3` sheet 原语 |
| `nsh/packages/venire-ui/src/components/bubbles/VenireMobileWorkspaceSheet.tsx` | `VenireMobileWorkspaceSheet` | `BottomSheet` | 评估以 `nsh-m3` `BottomSheet` 承接容器/手势 |
| `nsh/packages/venire-ui/src/components/settings/settings_kit_controls_parity.tsx` | `VenireExpressiveToggleChip`, `VenireSettingSummaryChip`, `VenireSettingSliderCard`, `VenireSettingSegmentedTabs`, `VenireSettingOptionCard`, `VenireSettingsModeSwitcher` | `Chip`, `Slider`, `Card`, `Tabs` | 拆分为 `nsh-m3` 原语薄适配 |
| `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx` | `VenireSettingSearchBar` | `SearchBar` | 改为 `nsh-m3` `SearchBar` 薄适配 |
| `nsh/packages/venire-ui/src/components/settings/PtiloDirectTestLeaves.tsx` | `PtiloTunerTierChip`, `PtiloDirectTestCheckboxRow`, `PtiloDirectTargetResultCard` | `Chip`, `Checkbox`, `Card` | 改为 `nsh-m3` 薄适配 |
| `nsh/packages/venire-ui/src/components/media/media_player_fushi_and_views_parity.tsx` | `AnimationProgressBar` | `LinearProgressIndicator` | 评估迁移至 `LinearProgressIndicator` |
| `nsh/packages/venire-ui/src/components/x/XActionButton.tsx` | `XActionButton` | `Button` / `IconButton` | 改为 `nsh-m3` 按钮薄适配 |

### B. 领域组合/专属控件（保留领域行为，仅下沉基础原语）

- `VenireSidebarWorkspaceQuickStrip` / `VenireSidebarFooterRow` / `VenireSidebarWorkspaceBubbles` / `VenireWorkspaceSwitcherPopover` / `VenireWorkspaceSwitcherStage`：保留 workspace 排序与气泡状态机，内部基础按钮/卡片/徽章按需改用 `nsh-m3`。
- `PtiloBookmarkHeartButton`、`PtiloExpressiveFollowButton`、`PtiloDanmakuChip`、`PtiloShaftRankBadge*`、`VenireEnergyOverlapBadge`、`VenireDetailTagChip`、`PtiloReactionFilterChip`、`PtiloScoreCookieBadgeAdapter`、`PtiloMiniBadgePill`、`PresetPillButton` / `ComposerTokenChip` / `VariablePaletteChip` / `SeparatorPaletteChip` / `SelectableOptionTile` 等：保留领域语义与动效，逐步收敛底层胶囊/角标绘制。

## 5. 未按「库组件 → 薄适配 → 领域行为」迁移的残留实现

1. **残留 `*.gen.ts` 文件（2 个）**：
   - `nsh/workbench/src/ptilo/catalog.gen.ts`
   - `nsh/workbench/src/ptilo/search.gen.ts`
   - 建议：核对是否已被 `nshm` 替代，完成复核/去 `.gen` 重命名或下线。
2. **大规模 `Tree_*` 直译函数残留（339 个非测试文件）**：
   - Top 热点：`ptilo_discover_view.tsx` (39)、`ptilo_x_flare_home.tsx` (35)、`ptilo_download_path_planner_card.tsx` (33)、`ptilo_settings_bento_home.tsx` (29)、`ptilo_discover_shelf_list.tsx` (29)、`ptilo_x_sections.tsx` (28)、`ptilo_me_page.tsx` (25)、`ptilo_similarity_page.tsx` (25)、`telegram_thread.tsx` (23)。
   - 建议：按波次拆解为「`nsh-m3` 库组件 → 薄适配 → 领域视图」TSX。
3. **`App.tsx` 与超 1000 行文件红线**：
   - `nsh/workbench/App.tsx`：**697** 行（已低于硬上限 1000，但高于目标线 **600** 行；主要可抽离 `topCustomizerOpen` 弹层、workspace 切换与 detail props 组装）。
   - 超过 1000 行的非测试文件（4 个）：
     - `nsh/workbench/search/LocalRankingBoardPane.tsx`：**1156** 行
     - `nsh/packages/venire-ui/src/i18n/dict_core.ts`：**1101** 行
     - `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/models_and_policy.ts`：**1100** 行
     - `nsh/workbench/PtiloSearchBoardView.tsx`：**1002** 行

## 6. `nsh-base` 模板与 `theme.json` token 未接入口

1. **`nsh-base` 未直接接入 TS/TSX 与 Rust 扩展**：
   - TS/TSX 中 `from "nsh-base*"` 导入数：**0**。
   - `nsh/workbench/ext/*/Cargo.toml` 共 12 个扩展：11 个依赖 `nsh-core`（仅 `venire-wulfperl-ffi` 无），**0 个依赖 `nsh-base`**，**0 个依赖 `nsh-m3`**。
   - 建议：由 coordinator 确认 `nsh-base` 仅作为 `nsh-m3` 底层传递依赖，还是在原生扩展/模板层显式声明。
2. **`nsh/theme.json` token 接入口严重偏低**：
   - `nsh/theme.json` 定义共 **176** 个键（`theme=123`, `light=53`, `dark=53`）。
   - 非测试 TS/TSX 中使用 `token()` 的文件仅 **5** 个（静态 `token('...')` 调用 **81** 处），而使用 `theme()` 的文件有 **475** 个。
   - `ThemeProvider` 仅在 **4** 个文件出现：`expressive_theme.tsx`（生产包装）、`FeedCardsShowcase.tsx`、`LocalRankingShowcase.tsx`、`TopBarMultiStateShowcase.tsx`。
3. **硬编码 Hex 热点（>=15 处，共 23 个非测试文件）**：
   - Top 10：`detail_tokens.ts` (139), `me_tokens.ts` (91), `chrome_tokens.ts` (88), `primitives.tsx` (73), `energy_core_parity.ts` (65), `venire_theme.ts` (62), `bubble_widgets_shared.tsx` (48), `settings_tokens.ts` (43), `VenireEnergyDecorators.tsx` (42), `expressive_theme.tsx` (39)。
   - 建议：将非 Energy 专属色收口至 `nsh/theme.json` token 或 `useVenireExpressiveTheme().colors`。
4. **30 个尚未被使用的 `nsh-m3` 导出组件**（按当前 `.nsh/types/nsh-m3.d.ts` 共 70 项导出）：
   - `AppBar`, `Combobox`, `ContainedLoadingIndicator`, `ContextMenu`, `DatePicker`, `DatePickerDialog`, `DatePickerPopover`, `ExtendedFab`, `Fab`, `FabMenu`, `FabMenuItem`, `MenuGroup`, `NavigationRailSection`, `RadioButton`, `RadioGroup`, `RefreshIndicator`, `SearchAppBar`, `SearchView`, `SideSheet`, `Sidebar`, `SidebarGroup`, `SidebarItem`, `Snackbar`, `SnackbarHost`, `SplitButton`, `ThemeReveal`, `ThemeToggleButton`, `TimePicker`, `TimePickerDialog`, `TimePickerPopover`。
   - 注：`ThemeReveal` / `ThemeToggleButton` / `SplitButton` / `FabMenu` 等可能属于 `0.4.x` 新增导出，锁回 `0.3.3` 前须重新核对 `.d.ts`。

## 7. 推荐后续顺序（只列清单，不改码）

1. **先决（coordinator）**：解决 `nsh-m3 0.3.3` vs `0.4.3`（`nsh 0.11.1` vs `0.12.0`）版本漂移，恢复 `nsh test --target macos --offline` 与四联图采集链路。
2. **第一批（低状态通用控件）**：迁移 `calm_controls.tsx`、`primitives.tsx`、`PtiloDialogActionButtons.tsx`、`PtiloDirectTestLeaves.tsx`、`XActionButton.tsx`。
3. **第二批（弹层/菜单/搜索/反馈）**：迁移 `PtiloExpressiveDialogShell`、`VenireDesktopMenu`、`PtiloSearchBar`、`VenireToastHostView`、`VenireSettingSearchBar`。
4. **第三批（残留清理与超限拆分）**：复核下线 2 个 `*.gen.ts`，拆分 4 个 `>1000` 行文件，并将 `App.tsx` 从 697 行收口至 `<=600` 行；按热点模块逐步消除 `Tree_*` 与非 Energy 硬编码 Hex。
5. **验收门禁**：所有迁移卡完成后须在目标桌面/移动尺寸通过 `nsh test --target macos --offline` 并产出 Flutter vs NSH 四联图（`Match(<=12) >= 95%`）方可标为 `VERIFIED`。

## 8. 变更边界确认

- 唯一新增文件：`nsh/migration/handoffs/20270101-1115_hel-m3-audit-to-coordinator_v29-r239t-m3-static-audit.md`
- 未修改任何源码、依赖锁、`App.tsx`、`nsh/theme.json`、`index.ts`、`ledger/` 或 `vendor/`。
- 未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。

`[V29-R239T-HEL-M3-AUDIT]`
