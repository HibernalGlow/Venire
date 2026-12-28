# V28-GEN-REWRITE-SITE-SHELL-2-R44 Handoff

- **日期 / 时间**：2026-12-28 17:59
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-GEN-REWRITE-SITE-SHELL-2-R44`（原地重写 `nsh/packages/site-shell/src/shell/` 其余 11 个 `.gen.tsx` 为真实可工作、强类型的 NSH TSX 组件）
- **写边界合规**：仅原地重写目标 11 个 `.gen.tsx` 并新增本 handoff；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 重写对比矩阵（11/11 完成，全部 `<= 316` 行）

| 文件 | 原行数 | 新行数 | 消除 `⟦nX⟧` | 保留 `Tree_*` 导出 | 关键功能还原点 |
| --- | ---: | ---: | ---: | --- | --- |
| `ptilo_active_site_scope.gen.tsx` | 17 | 109 | 0 | `Tree_PtiloActiveSiteScope_maybeOf`, `Tree_PtiloSiteScopeLockPill_build` | `PtiloActiveSiteContext`（`context()`）、`PIXIV_DEFAULT_SITE_CONTEXT`、站点匹配/外部源判定辅助函数、站点锁定 `Chip`（`nsh-m3`） |
| `ptilo_bottom_dock_suppression.gen.tsx` | 10 | 78 | 0 | `Tree_PtiloBottomDockSuppressionScope_maybeOf` | 引用计数抑制控制器 `createPtiloBottomDockSuppressionController`（`signal<ReadonlySet>`、`acquire`/`release`/`clear`）、`PtiloBottomDockSuppressionScope` |
| `ptilo_direct_site_catalog.gen.tsx` | 10 | 156 | 0 | `Tree_PtiloDirectSiteEntry_toSidebarItem` | `ptiloDirectSiteEntryToSidebarItem`、`normalizePtiloSiteKey`、`initialsForSite`、侧栏站点条目 `Card` + `Badge`（`nsh-m3`） |
| `ptilo_embedded_frame.gen.tsx` | 31 | 93 | 1 | `Tree_PtiloEmbeddedFrame_build`, `Tree__PtiloEmbeddedTabChip_build` | 顶部横向可滚动标签条（`Scroll` + `Button`）、`Divider` 与自适应内容槽 |
| `ptilo_host_module_switcher.gen.tsx` | 10 | 147 | 0 | `Tree_buildPtiloHostModuleSwitcherItems` | `module:` 目标 ID 构造/解析/判断、`buildPtiloHostModuleSwitcherItems` 过滤 `ptilo` 宿主自身、模块切换 `Card` + `Badge` |
| `ptilo_local_site_picker.gen.tsx` | 35 | 126 | 1 | `Tree__PtiloLocalSitePickerState_build`, `Tree_PtiloSiteMenu_build` | `all_prisma` 聚合源支持、局部站点 `signal` 覆盖、`Chip` 选择菜单与 `PtiloActiveSiteScope` 注入 |
| `ptilo_standalone_site_shell.gen.tsx` | 88 | 166 | 0 | `Tree_PtiloStandaloneSiteShell_build`, `Tree_PtiloStandaloneSiteShell__buildNavigation`, `Tree__StandalonePhoneBottomDockScaffoldState_build` | 桌面端侧栏与移动端底部悬浮 Dock 双形态、对接 `usePtiloBottomDockSuppression` 与 `resolveMobileBottomPadding` 安全区避让 |
| `ptilo_structural_back_policy.gen.tsx` | 16 | 110 | 0 | `Tree_PtiloNestedBackScope_consume`, `Tree_PtiloCoveredSurfaceBackScope_coveredOf` | `resolvePtiloStructuralBackAction` 完整前台优先级（`quickHub → bubbleBar → workspace → modalDetail → r18 → popTab → confirmExit`）与嵌套/遮挡返回上下文 |
| `ptilo_ui_layout_mode.gen.tsx` | 10 | 83 | 0 | `Tree_PtiloUiModeScope_maybeOf` | `parsePtiloUiLayoutMode`、`toPtiloUiLayoutModeStorage`、`resolvePtiloIsPhone`、`resolvePtiloViewportClassOverride`、`quickTogglePtiloUiLayoutMode` 与 `PtiloUiModeScope` |
| `ptilo_virtual_top_bar_settings_page.gen.tsx` | 159 | 316 | 6 | `Tree_PtiloVirtualTopBarSettingsPage_open`, `Tree__PtiloVirtualTopBarSettingsPageState__virtualTabs`, `Tree__PtiloVirtualTopBarSettingsPageState__virtualPageActionSpecs`, `Tree__PtiloVirtualTopBarSettingsPageState_build`, `Tree__VirtualTopBarPreviewCard_build`, `Tree__SubPageSectionHeader_build` | 实时虚拟顶栏预览卡、紧凑动作/标签文字 `Switch`、悬浮气泡停靠角 `Chip`、页面覆盖规则列表与清除/定制回调 |
| `ptilo_workspace_editor_dialog.gen.tsx` | 122 | 200 | 6 | `Tree_showPtiloWorkspaceEditorDialog`, `Tree__wsSection`, `Tree__WsSelectField_build` | `nsh-m3` `Dialog`（`title`/`onDismiss`）、数据源/账号选择 `Chip` 组、置顶与移动 Dock 显示 `Switch`、保存/取消/删除回调 |

- **合计消除 `⟦nX⟧` 占位符**：**14 处**（全部清零）。
- **红线核查（全部 11 文件）**：`bulk_emit.py = False`、`⟦nX⟧ = 0`、`props.scope?.nX = False`、`key="index" = False`、`numberOfLines = False`、`<svg = False`、全部接入 `useVenireExpressiveTheme()` 动态语义色与 `nsh-m3@0.3.3` 原生组件。

## 2. 校验结果与修正记录

- 首次 `nsh check --offline` 捕获 19 处 NSH/nsh-m3 API 签名差异（`useContext` → 直接调用 `Context()`、`Child` → `JSX.Element`、`Switch` `onChange` 读取 `e.checked`、`Dialog` `headline/onClose` → `title/onDismiss`），已全部一次修正。
- **最终静态校验（全部通过）**：
  - `build/nsh/nsh-latest/bin/nsh check --offline`（临时重导出全部 11 个文件，已清理 `TMP_CLEANED: OK`）：`GLOBAL_NSH_CHECK_EXIT=0`、`GLOBAL_TS_ERROR_COUNT=0`。
  - `npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤本轮 11 个目标文件）：`TSC_FILTERED_ERRORS: 0`。
- **Zeron / 运行时截图状态**：
  - 执行 `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
  - 因 Zeron IPC 未监听，本轮未采集实机 Flutter/NSH 截图与 `compare_parity.py` 四联图，状态仅标为**静态编译通过（未做运行时截图 VERIFIED）**。
