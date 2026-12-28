# V28-GEN-REWRITE-WORKSPACE-R44

- **Time**: 2026-12-28 02:01 -08:00
- **Group**: `group-dynamic-color` -> `coordinator`
- **Task**: 重写 `nsh/packages/site-shell/src/workspace/` 全部 12 个 `.gen.tsx` 文件为真正可工作、符合 NSH TSX 语法且接入 `nsh-m3@0.3.3` + `useVenireExpressiveTheme()` 的强类型组件
- **Status**: `REWRITE_COMPLETE_HOST_TSC_AND_SCREENSHOT_PENDING`（未标记 `VERIFIED`）

## 1. 重写总表（12 / 12 文件）

| 文件 | 原行数 | 新行数 | 原 `⟦nX⟧` | 新 `⟦nX⟧` | 保留的 `Tree_*` 导出与关键功能还原 |
|---|---:|---:|---:|---:|---|
| `ptilo_sync_status_scope.gen.tsx` | 10 | 59 | 0 | 0 | `Tree_PtiloSyncStatusScope_of`；新增 `PtiloSyncStatusContext`、`PtiloSyncStatusScope`、`usePtiloSyncStatus` 真实上下文作用域 |
| `ptilo_special_panel_bubble_actions.gen.tsx` | 17 | 106 | 0 | 0 | `Tree_PtiloSpecialPanelBubbleActions_build`；使用 `nsh-m3` `ButtonGroup`/`ButtonGroupItem` + `VenireGlyph` 实现气泡外「转为气泡」与气泡内「悬浮台/全屏、收起、关闭」动作组 |
| `ptilo_bubble_control_dial.gen.tsx` | 16 | 355 | 0 | 0 | `Tree_PtiloBubbleControlDial_build`、`Tree__PtiloBubbleControlDialCustomizerState_build`；完整 10 项 `PtiloBubbleDialAction`、轮盘/底栏双形态切换、`Switch`/`Slider` 边界钳制与实时无障碍读数 |
| `ptilo_card_settings_scope.gen.tsx` | 36 | 133 | 0 | 0 | 保留全部 5 个 `Tree_*` 导出；补齐 `PtiloCardInformation`、`PtiloCardSettingsScope` 上下文与 `use` 读取语义 |
| `ptilo_workspace_navigation.gen.tsx` | 24 | 112 | 3 | 0 | `Tree__PtiloWorkspaceNavigation__withWorkspaceGestures`、`Tree__PtiloWorkspaceNavigation__confirmExit`；手势层容器与 `nsh-m3` `Card`/`Button` 确认退出对话框 |
| `ptilo_quick_hub_overlay.gen.tsx` | 100 | 272 | 3 | 0 | `Tree__PtiloQuickHubOverlay_build`；双列快捷中枢浮层、「双列 / 扇形 / 分层」`ButtonGroup`、上下文菜单、`工作区气泡` 列表（合法 `<Each key={(ws) => ...}>`）与新建/关闭回调 |
| `ptilo_interactive_workspace.gen.tsx` | 61 | 248 | 2 | 0 | 保留全部 5 个 `Tree_*` 导出；真实 Toast 提示条、工作区根壳、桌面更多菜单（`signal` 开关）、移动端顶栏气泡胶囊、气泡首字母徽章 |
| `ptilo_bulk_download_manager.gen.tsx` | 210 | 642 | 12 | 0 | 保留全部 4 个 `Tree_*` 导出；「批量规划 / 下载队列」双 Tab、`TextField` 目录与模板输入、4 套模板预设、冲突策略（跳过/重命名/覆盖）、并发 `1/2/3/4/6`、汇总 `Badge`、状态筛选与暂停/续传/取消/清理已完成动作 |
| `ptilo_mobile_recommend_feed.gen.tsx` | 118 | 310 | 7 | 0 | `Tree__PtiloMobileRecommendFeed__buildMobileRecommendFeed`；「推荐 / 热门标签」双分段、今日排行榜横向条、作品卡片流（无假数据，全部由 props 驱动）与分页加载按钮 |
| `ptilo_workspace_frame.gen.tsx` | 96 | 47 | 0 | 0 | `Tree__PtiloWorkspaceFrame__buildGallery`；自适应桌面/移动多栏画廊框架（`rail`/`header`/`content`/`detailPane`/`overlay`） |
| `ptilo_workspace_sites.gen.tsx` | 143 | 200 | 1 | 0 | 保留全部 9 个 `Tree_*` 导出；统一独立站点外壳（返回按钮 + 标题栏）、`Telegram`/`X`/独立设置视图与气泡舞台容器 |
| `ptilo_workspace_surfaces.gen.tsx` | 105 | 162 | 0 | 0 | 保留全部 5 个 `Tree_*` 导出；多 Tab 保活容器、推荐/关注/详情宿主，全部 `<Each>` 改为合法函数 `key` |

- **合计消除 `⟦nX⟧` 占位符**：`28 -> 0`。
- **单文件行数上限**：最大为 `ptilo_bulk_download_manager.gen.tsx`（`642` 行，严格 `<= 1000`）。

## 2. 验证结果（如实记录）

1. **静态合规审计（`python3`，exit `0`）**：
   - 12 / 12 文件均通过：`bulk_emit.py` 注释 `0`、`⟦nX⟧` 占位符 `0`、空 `<View />` `0`、`props.scope?.nX` 桩位 `0`、`key="index"` `0`、非注释硬编码 hex `0`、括号全部平衡、`lines <= 1000`。
2. **`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）**：
   - `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
3. **`npx tsc --noEmit -p nsh/workbench/tsconfig.json`**：
   - 沙盒默认 `PATH` 无 `npx`；使用 `/opt/homebrew/bin/npx` 运行时因沙盒无外网且本地未缓存 `tsc`（`nsh` 目录下亦未找到本地 `tsc` 二进制），返回 `npm error code ENOTFOUND registry.npmjs.org`。
   - **因此本轮尚未获得真实 `tsc` 退出结果与 Flutter/NSH 四联图对比，未将任务标记为 `VERIFIED`。**
4. **待宿主机 / 在线环境补跑命令**：
   - `npx tsc --noEmit -p nsh/workbench/tsconfig.json`
   - `nsh check`
   - 按 `compare_parity.py` 采集真实 Flutter 与 NSH 四联图并记录 MAE / Match(<=12)。

## 3. 约束遵守

- 仅重写 `nsh/packages/site-shell/src/workspace/*.gen.tsx` 与新增本 handoff。
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
