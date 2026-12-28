---
id: NSH-9
title: '[Group E] Library & Me AST 独立适配器与交互行为验收'
status: In Progress
assignee:
  - '@group-e'
created_date: '2026-12-27T13:25:00Z'
labels:
  - group-e
  - ast
  - partial
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/me/
  - nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx
  - nsh/migration/ptilo_ast/lanes/E/
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png
priority: high
ordinal: 9000
workflow_history:
  - at: '2026-12-27T13:25:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
按 `ptilo-flutter-to-nsh-ast` 与 `nsh/migration/ptilo_ast/AGENT_TASKS.md` E 组规则迁移 `library`（23 文件）与 `me`（10 文件）：复用 `MeTinyBadge` 兼容入口（`./MeTinyBadge.gen`），补齐收藏分段、下载摘要、9 个 Me 小组件（含 `MeFrequentSettingsWidget`）及 `library/` 核心视图的交互回调、空态、状态切换与跳转参数；严格只改 E 组独立适配器与 `lanes/E/`，不碰生成物、共享出口、宿主或其他分组，图片详情调用链只读。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [x] #1 复用 `MeTinyBadge` 兼容入口（`PtiloMeWidgetShell.tsx -> ./MeTinyBadge.gen`）并通过浅深双主题与空态响应验证
- [x] #2 补齐收藏分段（`MeLibraryWidget`）、下载摘要（`MeDownloadsWidget` + `PtiloDownloadActiveStrip`）与 9 个 Me 小组件的交互回调、空态、状态切换与跳转参数（`manual-ast-audit.json` 12 组 `reviewCallbacks` 全覆盖）
- [x] #3 交付 `library/` 第一批核心独立适配器（`PtiloFollowingQuickFilterStripAdapter`、`PtiloWatchLaterTriageListAdapter`、`PtiloLibraryKeepHeaderAdapter`、`PtiloLibraryHistoryListAdapter`）并覆盖空态与操作回调
- [x] #4 离线无头行为与布局测试通过（`nsh check --offline` 0 errors、`nsh build --offline` 通过、`nsh test --offline` 12/12 passed）
- [ ] #5 通过 Zeron CLI 在非沙箱本地终端运行 `lanes/E/capture.sh` 采集 macOS 无头截图并完成对照 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 的 4-Panel `>=95%` 像素校验
- [ ] #6 补齐 `library/` 其余视图/对话框适配器及 `ptilo_me_page.dart` 父级编排接线（待总控统一合入共享出口）
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 当前实测（2026-12-27）
- 离线检查：`nsh check --offline` -> 0 type errors
- 离线构建：`nsh build --offline` -> 89.6 KB js / 284.0 KB bytecode
- 离线测试：`nsh test --offline` -> **12 / 12 passed, 0 failed**（`BaselineAudit.test.tsx` 2/2、`LaneE.test.tsx` 7/7、`LibraryAdapters.test.tsx` 3/3）

### 阻塞记录（保持 In Progress / PARTIAL）
1. 当前对话沙箱内执行 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`；执行 `nsh test --offline --target macos --headless`（`lanes/E/capture.sh`）返回 `cannot start a dev server: Operation not permitted (os error 1)`。
2. 需在允许 Zeron CLI 的本地环境执行以下命令补齐无头截图与 4-Panel 验收：
   ```sh
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E && ./capture.sh
   ```
<!-- SECTION:NOTES:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-CORE-NSH9-LIBME-R18 `nsh-m3@0.3.3` 与 `VenireSuperellipseSurface` 统一（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`：
  - `PtiloMeWidgetCardShell`：非 `borderless`/`expressiveShape` 卡片统一改用 `VenireSuperellipseSurface`（`radius={24}`、连续曲率圆角、语义填充与边框）。
  - `MeSelectablePill` → `nsh-m3@0.3.3` `<Chip variant="filter" />`。
  - `MeSegmentedGroup` → `nsh-m3@0.3.3` `<ButtonGroup variant="connected" size="extraSmall">` + `<ButtonGroupItem>`。
  - `MeMiniToggle` → `nsh-m3@0.3.3` `<Switch />`。
  - 保留 `MeTinyBadge -> ./MeTinyBadge.gen` 兼容入口（AC #1）。
- `nsh/workbench/MeShowcase.test.tsx` 与 `MeStripParityShowcase.test.tsx`：补充浅色态断言。
- 校验：`nsh/workbench` 下 `nsh check --offline` 过滤 `components/me/|MeShowcase|MeStripParityShowcase` 为 **零 TS 错误**（整仓 raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`）。
- 详单：`nsh/migration/handoffs/20261228-2345_group-e-to-coordinator_v28-core-nsh9-libme-r18.md`。

## V28-CORE-NSH9-MECARD-R24 无障碍标签补齐与 MeShowcase 断言加固（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 全量扫描 `nsh/packages/venire-ui/src/components/me/` 全部 **19** 个文件：
  - 内联 `<svg>` / `data:image/svg+xml`：**0**
  - 硬编码绿色 `#5D7A44`/`#ACD28B`/`#6B8E42`：**0**
  - `numberOfLines`：**1**（仅自动生成 `MeTinyBadge.gen.tsx`，手写 **0**，按规范跳过）
  - 剩余非注释 `#hex`：`me_tokens.ts` 91（语义色表定义）、`PtiloMeContentWidgets.tsx` 9（8 个 `DEFAULT_PREVIEW_COVERS` 示例封面渐变动色 + 1 个暗遮罩前景 `#FFFFFF`），保留。
- 补齐 **15 处**手写交互按钮缺失的 `accessibilityLabel`：
  - `PtiloMeWidgetShell.tsx`：+1（`me_widget_header_open_*`）
  - `PtiloMeAccountHeader.tsx`：+6（Cookie9Sided 头像、桌面 设置/主页/登录、移动端 个人主页/登录）
  - `PtiloMeContentWidgets.tsx`：+8（`me_library_open_section_btn`、`me_library_preview_*`、`me_library_view_all_card`、`me_library_empty_open_btn`、`me_downloads_dir_btn`、`me_downloads_refresh_btn`、`me_downloads_primary_btn`、`me_quick_review_start_btn`）
- 加固 `nsh/workbench/MeShowcase.test.tsx`：补充桌面亮色态（`我的工作台`/`Dock 与导航 · 收起`/`最常使用设置`）与移动端暗/亮色态（`我的工作台`/`收藏 30`/`Dock 与导航 · 收起`/`最常使用设置`）断言。
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-0015_group-e-to-coordinator_nsh9-mecard-r24.md`。

## V28-BIG-NSH9-ME-FULL-R29 主题透传、空态/未登录态、safeAreaBottom 与 Showcase 扩充（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 全部手写 `me/` 组件（`PtiloMeWidgetShell.tsx`、`PtiloMeAccountHeader.tsx`、`PtiloDownloadActiveStrip.tsx`、`PtiloMeContentWidgets.tsx`、`PtiloMeControlWidgets.tsx`）新增可选 `palette?: () => MeThemePalette`（默认 `"ptilo_sage"`，兼容 `"energy"`）。
- `PtiloDownloadActiveStrip.tsx`：进度条切换为 `nsh-m3@0.3.3` `<LinearProgressIndicator thickness={4} />`，新增可选 `showEmptyState` 空态渲染。
- `PtiloMeContentWidgets.tsx`：`MeLibraryWidget` 空态按钮、`MeDownloadsWidget` 三枚操作按钮（目录/刷新/队列或重试）、`MeQuickReviewWidget` 开始按钮统一复用 `nsh-m3@0.3.3` `<Button size="extraSmall" />`，嵌入式下载条默认开启空态。
- `MeShowcase.tsx`：`MeQuickActionTile` 与 `MeDirectEntryTile` 统一改用 `VenireSuperellipseSurface`；顶部操作按钮改用 `nsh-m3` `<Button />`；移动端 `paddingTop`/`paddingBottom` 改用 `safeArea().top` / `safeArea().bottom` 动态避让；新增 `TOGGLE_ENERGY`、`TOGGLE_AUTH`（未登录态 + 凭证导入引导）、`TOGGLE_EMPTY` 状态切换。
- `MeStripParityShowcase.tsx`：操作按钮改用 `nsh-m3` `<Button />`，新增 `TOGGLE_PALETTE`（Expressive/Energy）与 `TOGGLE_EMPTY`。
- `MeShowcase.test.tsx` 与 `MeStripParityShowcase.test.tsx`：扩充 Dark / Light / Energy、未登录态、空态与全部 9 枚组件断言。
- 校验：`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `components/me/|MeShowcase|MeStripParityShowcase` → **`ZERO_ME_TSC_ERRORS`**；手写文件内联 `<svg>` / `numberOfLines` **0**，累计 **39** 处 `accessibilityLabel`，全部文件 `<= 1000` 行。
- 详单：`nsh/migration/handoffs/20261228-1648_group-e-to-coordinator_v28-big-nsh9-me-full-r29.md`。

## V28-BIG-NSH9-ME-FIX-R31 `palette` 类型清零与硬编码色值清零（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 复核 `PtiloMeControlWidgets.tsx`、`PtiloMeContentWidgets.tsx`、`PtiloMeWidgetShell.tsx`、`PtiloMeAccountHeader.tsx`、`PtiloDownloadActiveStrip.tsx` 全部 props 类型：`MeWidgetBaseProps` 与各组件 `palette?: () => MeThemePalette` 完全一致；`components/me/index.ts` 补导出 `type MeThemePalette`。
- `PtiloMeContentWidgets.tsx` 清零剩余 9 处硬编码色值（`DEFAULT_PREVIEW_COVERS` → `resolveDefaultPreviewCovers(isDark, palette)`；标题遮罩前景 `#FFFFFF` → `props.isDark() ? s().onSurface : s().surface`）。
- `MeShowcase.test.tsx` 新增桌面 Energy Light 及移动端 `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }` 断言。
- 校验：手写 `me/` 全部 8 个文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**；`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `components/me/|MeShowcase|MeStripParityShowcase|palette` → **`ZERO_ME_OR_PALETTE_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1653_group-e-to-coordinator_v28-big-nsh9-me-fix-r31.md`。

## V28-BIG-NSH9-ME-A11Y-R32 无障碍与加载/错误/重试三态收口（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/MeShowcase.tsx`（792 行）：复用 `nsh-m3@0.3.3` `Badge`/`Button`/`Card`/`LinearProgressIndicator`，新增 `isLoading`/`hasError` 信号与 `me-loading-banner`、`me-error-banner`（含 `me-error-retry-btn` 重试恢复）；根容器 `accessibilityLabel` 携带 `bottomInset:${bottomPadding()}`；补齐标题栏与全部 7 枚测试切换按钮（含 `TOGGLE_LOADING`/`TOGGLE_ERROR`）的 `accessibilityLabel`（共 **18** 处）。
- `nsh/workbench/MeStripParityShowcase.tsx`（205 行）：同步补齐加载/错误/重试态与 `TOGGLE_LOADING`/`TOGGLE_ERROR`（共 **12** 处 `accessibilityLabel`）。
- `MeShowcase.test.tsx`（142 行）与 `MeStripParityShowcase.test.tsx`（61 行）：扩充加载/错误/重试恢复断言，覆盖未登录/空态/加载/错误、Dark/Light/Energy 三主题及移动端 `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }`。
- 校验：4 个文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**，`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `components/me/|MeShowcase|MeStripParityShowcase|palette` → **`ZERO_ME_OR_PALETTE_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1656_group-e-to-coordinator_v28-big-nsh9-me-a11y-r32.md`。

## V28-BIG-NSH9-ME-DECOMPOSE-R33 `PtiloLibraryPage.tsx` `rounded-filled` 修复与硬编码色值清零（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1705 行）：移除全仓唯一 `nsh-m3/icons/rounded-filled` 导入，7 个 `*_FILLED` 别名改为复用 `nsh-m3/icons/rounded`；`CARD_FALLBACK_TONES`（12 个硬编码 `#hex`）重构为 `resolveCardFallbackTones(theme().colors)` 语义 token 函数并更新全部 4 处调用点。
- 审计：硬编码 `#hex` **0**、`numberOfLines` **0**、内联 `<svg>` **0**、`accessibilityLabel` **13** 处；`tsc --noEmit` 确认 `ZERO_ROUNDED_FILLED_ERRORS` 与 `ZERO_OTHER_LIBRARY_PAGE_TSC_ERRORS`（保留注记：1705 行可后续按 Section 拆分）。
- 详单：`nsh/migration/handoffs/20261228-1702_group-e-to-coordinator_v28-big-nsh9-me-decompose-r33.md`。

## V28-BIG-NSH9-ME-WIDGETS-R35 `components/me/` 导出收口与 `PtiloMePage.tsx` 清零（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/packages/venire-ui/src/components/me/index.ts`（68 行）：补齐 `MeLibraryPreviewItem`、`MeQuickReviewLayout`、`MeCardAspectMode`、`MeDockLabelMode`、`MeFrequentSettingRow`、`MeImageHostMode`、`MeThemeMode` 类型重导出。
- `nsh/workbench/pages/PtiloMePage.tsx`（1520 行）：`FALLBACK_GRADIENTS`（4 组 8 个硬编码 `#hex`）重构为 `resolveFallbackGradients(scheme)` 语义 token；新增可选 `palette?: () => MeThemePalette` 并全量透传至全部 **36** 处子组件调用点。
- 审计：5 个目标文件全部 **`ZERO_HEX_NUMBEROFLINES_SVG_ROUNDED_FILLED`**，`tsc --noEmit` → **`ZERO_ME_WIDGETS_TSC_ERRORS`**（备注：`PtiloMePage.tsx` 1520 行后续可按布局拆分）。
- 详单：`nsh/migration/handoffs/20261228-1710_group-e-to-coordinator_v28-big-nsh9-me-widgets-r35.md`。

## V28-BIG-NSH9-ME-CARD-POLISH-R36 移动端体验、`safeArea` 与截断深化（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/pages/PtiloMePage.tsx`（1531 行）：新增 `safeAreaTop` 避让，根容器 `accessibilityLabel` 携带 `bottomInset:${contentPadBottom()}`，补齐标题栏/快捷入口/直达磁贴 `accessibilityLabel`（共 **8** 处）。
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1726 行）：新增 `safeAreaTop` 避让与 `bottomInset` 语义；为卡片标题、画师名、移动端头部、策展夹名与历史标题补齐 `truncate`；空态补充筛选恢复按钮 `lib-empty-reset-btn`（`accessibilityLabel` 共 **15** 处）。
- `MeShowcase.test.tsx`（152 行）与 `MeStripParityShowcase.test.tsx`（73 行）：补齐移动端 `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }` 下的空态与渲染断言。
- 审计：4 个文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**，`tsc --noEmit` → **`ZERO_R36_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1715_group-e-to-coordinator_v28-big-nsh9-me-card-polish-r36.md`。

## V28-BIG-NSH9-ME-FINAL-R37 全模块最终质量核验（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 核验范围：14 个手写文件（`components/me/` 8 个、`PtiloMePage.tsx`、`PtiloLibraryPage.tsx`、两套 Showcase 及其测试），合计 **6,960** 行。
- 静态审计（排除 `me_tokens.ts` 色表与 `*.gen.tsx`）：硬编码 `#hex` **0**、`numberOfLines` **0**、内联 `<svg>` **0**、活跃 `rounded-filled` 导入 **0**。
- 无障碍与边界：`accessibilityLabel` 合计 **86** 处；`safeAreaTop` / `safeAreaBottom` 与空态 / 未登录引导均已落地；`components/me/index.ts` 导出完整。
- TypeScript 校验（排除既有 `.nsh/tsconfig.json` `nsh-m3/icons/rounded` 环境级 TS2305）：**`ZERO_NSH9_TSC_ERRORS`**。
- 注记：`PtiloMePage.tsx`（1,531 行）与 `PtiloLibraryPage.tsx`（1,726 行）可后续按模块拆分；沙箱阻塞 `nsh` 无头截图，待宿主机终端补跑验收。
- 详单：`nsh/migration/handoffs/20261228-1720_group-e-to-coordinator_v28-big-nsh9-me-final-r37.md`。

## V28-BIG-NSH9-ME-TESTS-R38 三目标终审与往返断言补强（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 核查范围：`MeShowcase.tsx/.test.tsx`、`MeStripParityShowcase.tsx/.test.tsx`、`PtiloLibraryPage.tsx`（5 文件合计 **2,952** 行）。
- 审计结果：暗/亮/Energy 主题、空态/未登录引导全部在位；`accessibilityLabel` 合计 **45** 处（`MeShowcase` 18、`MeStripParityShowcase` 12、`PtiloLibraryPage` 15）；零硬编码 `#hex`、零 `numberOfLines`、零内联 `<svg>`、零活跃 `rounded-filled` 导入。
- 断言补强：`MeShowcase.test.tsx`（156 行）补齐桌面端未登录->已登录（`已登录`）与空态->有数据（`收藏 30`）往返恢复断言。
- TypeScript 校验（排除既有 `.nsh/tsconfig.json` `nsh-m3/icons/rounded` 环境级 TS2305）：**`ZERO_R38_TSC_ERRORS`** / **`ZERO_MESHOWCASE_TEST_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1724_group-e-to-coordinator_v28-big-nsh9-me-tests-r38.md`。

## V28-IMPL-NSH9-ME-SAFEAREA-R39 390×844 / `safeAreaBottom=34` 避让与空态按钮间距优化（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/pages/PtiloMePage.tsx`（1,539 行）：保持 `resolveMobileBottomPadding({ base: 24, fallback: 48 })`（`34`→`58px`）；优化 `me_downloads_empty_hint` 空态条（`gap: 10/12`、`padding: 8×12`、文本 `flex-1 truncate`、刷新按钮 `tonal` + `flexShrink: 0` + `accessibilityLabel`），全语义 token（`accessibilityLabel` 共 **10** 处）。
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1,737 行）：统一 `contentPadBottom` 为 `{ base: 24, fallback: 48 }`（`34`→`58px`）；空态卡片补齐 `marginBottom: contentPadBottom()`、响应式 `padding` / `gap` 与按钮 `marginTop: 4` / `flexShrink: 0`。
- `nsh/workbench/MeShowcase.test.tsx`（172 行）：新增 `390×844` / `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }` 视口与空态断言。
- 验证：3 文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**，`tsc --noEmit` → **`ZERO_R39_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1730_group-e-to-coordinator_v28-impl-nsh9-me-safearea-r39.md`。

## V28-IMPL-NSH9-ME-EMPTY-R40 未登录/无收藏/无历史三态空卡片强化（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/pages/PtiloMePage.tsx`（1,587 行）：`me_downloads_empty_hint` 升级为 `nsh-m3` `Card`；新增 `me_signed_out_empty_card` 未登录引导卡片（`Card` + `filled` `Button` `me_signed_out_login_btn`），`accessibilityLabel` 共 **12** 处。
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1,774 行）：强化 `lib-bookmarks-empty-card` 引导副文案；强化 `lib-history-empty-card`（`HISTORY` 图标 + 主副文案 + 筛选态 `lib-history-empty-reset-btn`「查看全部时间」），`accessibilityLabel` 共 **18** 处。
- `nsh/workbench/MeShowcase.test.tsx`（176 行）：在 `390×844` / `safeAreaBottom=34` 用例中补齐未登录 + 空态共存断言。
- 验证：3 文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**，`tsc --noEmit` → **`ZERO_R40_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1735_group-e-to-coordinator_v28-impl-nsh9-me-empty-r40.md`。

## V28-IMPL-NSH9-ME-I18N-R41 中文文案统一与英文占位符清零（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`（410 行）：`THEME_MODE_LABELS.system` 由 `"Follow system"` 统一为 **`"跟随系统"`**。
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1,774 行）：移动端搜索占位符 `"搜索标题、画..."` 修正为 **`"搜索标题、画师…"`**；`PtiloMePage.tsx`（1,587 行）全量核查无英文占位符遗留。
- `nsh/workbench/MeShowcase.test.tsx`（177 行）：断言更新为 `toContain("跟随系统")` 并补充 `not.toContain("Follow system")` 防回归。
- 验证：4 文件零硬编码 `#hex` / `numberOfLines` / `<svg>`，`tsc --noEmit` → **`ZERO_R41_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1740_group-e-to-coordinator_v28-impl-nsh9-me-i18n-r41.md`。

## V28-IMPL-NSH9-ME-TRUNC-R42 长标题/长标签省略与宽窄屏列数切换保护（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `nsh/workbench/pages/PtiloLibraryPage.tsx`（1,782 行）：新增 `truncateTagLabel`（卡片标签 10/14 字、筛选标签 8/12 字）；加固 `resolveGridColumns`（非有限/非正宽度兜底 `390`）与 `chunkIntoColumns`（钳制 `[1, 6]` 列）；列容器补齐 `minWidth: 0, overflow: "hidden"`。
- `nsh/workbench/pages/PtiloMePage.tsx`（1,587 行）：为快捷入口、直达磁贴、未登录/下载空态及桌面双泳道容器补齐 `minWidth: 0`；精选收藏封面回退标题补齐 `truncate` + `maxWidth: "100%"`。
- `nsh/workbench/MeStripParityShowcase.test.tsx`（85 行）：新增 `720×290` 宽屏切换长标题保留断言。
- 验证：3 文件 **`ZERO_HEX_NUMBEROFLINES_SVG`**，`tsc --noEmit` → **`ZERO_R42_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1744_group-e-to-coordinator_v28-impl-nsh9-me-trunc-r42.md`。

## V28-IMPL-NSH9-ME-DECOMPOSE-R43 公共卡片辅助下沉与双页 `<= 1,000` 行拆解（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 新增公共纯辅助模块 `nsh/packages/venire-ui/src/components/me/me_card_helpers.ts`（68 行）：下沉 `MeGradientPalette`、`resolveMeFallbackGradients`、`truncateMeLabel`、`resolveMeSafeAreaTop`、`resolveMeGridColumns`、`chunkMeIntoColumns`，并在 `nsh/packages/venire-ui/src/components/me/index.ts`（77 行）统一 re-export。
- `PtiloMePage.tsx`（1,587 → **933 行**）：拆出 `nsh/workbench/pages/ptilo_me_page_parts.tsx`（361 行：图标/类型/工具与磁贴子组件）与 `nsh/workbench/pages/ptilo_me_page_board.tsx`（490 行：`MePhoneBoard`、`MeDesktopCompactBoard`、`MeExpandedWidgetsBoard`、`MeControlGroupStrip`），通过共享 `boardProps` 对象消除重复传参。
- `PtiloLibraryPage.tsx`（1,782 → **941 行**）：拆出 `nsh/workbench/pages/ptilo_library_page_fixtures.tsx`（392 行：默认夹具/格式化/卡片子组件）与 `nsh/workbench/pages/ptilo_library_page_sections.tsx`（605 行：`renderMirrorControlCard`、`renderCurationSection`、`renderKeepSection`、`renderHistorySection`、`renderCacheSection`）。
- `nsh/workbench/MeShowcase.test.tsx`（189 行）：新增 R43 拆分后桌面端 9-widget 展开看板与快捷控制条往返断言（`插画卡片 · 瀑布流`、`快速回顾`、`跟随系统`）。
- 验证：全部 8 个关联文件均 **`<= 1,000` 行**，静态扫描零活跃 `#hex` / `numberOfLines` / `<svg` / `rounded-filled`（仅 `PtiloLibraryPage.tsx:62` 注释提及），`tsc --noEmit` → **`ZERO_R43_TSC_ERRORS`**。
- 详单：`nsh/migration/handoffs/20261228-1753_group-e-to-coordinator_v28-impl-nsh9-me-decompose-r43.md`。
