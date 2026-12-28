# 【V28-NEW-NSH45-BUBBLES-CORE-R49】`NSH-45` 工作区气泡 Rust 契约审计与重复 TSX 清理清单

- **Task**: `NSH-45`（工作区气泡后端化迁移：`venire_bubbles_core` 驱动 NSH 气泡 UI 并兼容 Flutter）
- **Ordinal / Dependencies**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（依赖 `NSH-43`、`NSH-44`，`priority: medium`，`labels: rust-first, bubbles, nsh, flutter-compat, p1`）
- **From**: `worker (r49)`
- **To**: `coordinator`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（契约审计、Rust/Flutter 单测与 R49 隔离 4-Panel 复算已完成；`nsh test` 构建 4 个 Rust crate 超时且 NSH 侧尚未接入 Rust FFI/桥接运行期，**不虚标 `VERIFIED`**）

## 1. 强约束与边界核查

- UI 组件目录统一在 `nsh/packages/venire-ui/`（TSX），复用 `nsh-m3 0.3.3` 与 `nsh-base` 模板。
- 只读未修改：`vendor/`、`flutter/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`。
- 产物隔离：R49 对比图输出于 `nsh/migration/screenshots/r49_nsh45_bubbles/`，未覆盖并行工作。

## 2. `core/venire_bubbles_core` 精确契约（唯一状态真相源）

Rust Crate：`core/venire_bubbles_core`（`edition = "2024"`，`crate-type = ["rlib", "cdylib", "staticlib"]`，`flutter_rust_bridge = "=2.13.0"`）。

### 2.1 状态快照契约（对应任务卡 `BubbleState`）

Rust 实际导出的不可变快照类型为 `BubbleEngineSnapshot`（`core/venire_bubbles_core/src/model.rs`，`#[serde(rename_all = "camelCase")]`）：

| Rust 字段（JSON Key） | 类型 | 职责 | NSH 消费方 |
|---|---|---|---|
| `workspaces` | `Vec<WorkspaceBubbleItem>` | 全部气泡工作区有序列表（含 `dormant`、`backgroundLoading`、`pinnedAsBubble`、`preferredWindowMode`、`localDetailStack`、`metadata`） | `WorkspaceBubbleView` / `WorkspaceFloatingStage` / `VenireSidebarWorkspaceBubbles` |
| `selectedWorkspaceId` | `Option<String>` | 有效选中 ID（`Collapsed` 时取 `focus_stack.last()`，否则取 `selected_workspace_id` 或 `focus_stack.last()`） | 三者共用 |
| `focusStack` | `Vec<String>` | 跨气泡逐级回退焦点栈（由 `record_workspace_selection` / `navigate_back_in_workspace` 维护） | 仅读，**禁止 TSX 维护** |
| `windowMode` | `"collapsed" \| "floating" \| "fullscreen"` | 窗口三态模式 | `WorkspaceFloatingStage` / `WorkspaceBottomBar` |
| `barState` | `"stashed" \| "collapsed" \| "expanded"` | Android 17 AOSP 气泡栏三态 | `VenireSidebarWorkspaceBubbles` / 悬浮条 |
| `overflowOpen` | `bool` | 溢出面板展开态（`workspaces.len() > 5` 时可开） | `VenireWorkspaceSwitcherPopover` |
| `lastWakeupMessage` | `Option<String>` | 休眠唤醒一次性提示文案 | Toast 提示，消费后发 `consumeWakeupMessage` |
| `lastTick` | `i64` | 单调 LRU 时钟计数 | 仅调试/诊断 |
| `liveWorkspaceCount` | `usize` | 当前非休眠工作区数（映射 `retention_state`） | 诊断/状态徽标 |
| `estimatedRetainedCacheBytes` | `i64` | 当前存活估算缓存字节数（映射 `retention_state`） | 诊断/内存策略 |

**关键对齐缺口**：
1. NSH `bubbles/types.ts` 中 `BubbleBarVisualState` 仅包含 `"collapsed" | "expanded"`，**缺失 `"stashed"`**（Rust `model.rs` 与 Flutter `bubble_models.dart` 均含三态）。
2. NSH `bubbles/types.ts` 中 `WorkspaceBubbleItem` 缺失：`avatarUrl`、`lastUsedAt`、`pinnedAsBubble`、`preferredWindowMode`、`localDetailStack`、`metadata`；多出 `subtitleOverride`（应统一映射到 `metadata.subtitle`）。
3. NSH `detail/ptilo_bubble_workspace_host.tsx` 中 `BubbleWorkspaceKind` 为 `"artist" | "novel" | "search" | "quickReview" | "settings" | "recommendedArtists" | "browser" | "telegram" | "catalog"`，与 Rust `WorkspaceBubbleKind`（`"artist" | "novel" | "novelSeries" | "manga" | "specialPanel" | "custom"`）**不一致**，需改为 `kind` + `specialPanelKind` / `customKind` 组合。
4. NSH `detail/ptilo_bubble_workspace_host.tsx` 中 `activeLocalDetailId` / `localDetailIds` 应直接从 Rust `localDetailStack` 派生（栈顶为 `activeLocalDetailId`）。

### 2.2 命令分发契约（FRB 2.13.0 `#[frb(sync)]` 与 C-ABI 共享）

- 句柄生命周期：`venire_bubbles_engine_new(init_json)` / `venire_bubbles_engine_free(engine)`（FRB：`bubbles_engine_create` / `bubbles_engine_dispose`）
- 状态读取：`venire_bubbles_engine_snapshot(engine)`（FRB：`bubbles_engine_snapshot`）
- 命令分发：`venire_bubbles_engine_dispatch(engine, command_json)`（FRB：`bubbles_engine_dispatch`），返回 `{ ok, error?, result?, snapshot? }`
- 纯函数裁决：`venire_bubbles_resolve_placement(input_json)`（输出 `showInTopBar` / `showInBottomDock` / `showFloatingCapsule` 严格三选一互斥 + `hideBottomDock` + `showQuickReviewBottomBarBubble` + `topBarHandlesExpandedBubble`）
- 内存估算：`venire_bubbles_estimate_bytes(input_json)`（`kind: "artist" | "novel" | "specialPanel"`）

支持的核心 `op`（`core/venire_bubbles_core/src/ffi.rs`）：
- 创建/打开：`openArtist`、`openNovel`、`openNovelSeries`、`openSpecialPanel`、`openOrFocus`
- 选择/切换：`selectWorkspace`、`swipeCycleWorkspace`、`setWindowMode`、`toggleFloatingMode`、`setSingleBubbleWindowMode`、`collapseToFeed`、`pinWorkspaceAsBubble`
- 局部详情栈：`openLocalDetail`、`popLocalDetail`、`closeAllLocalDetails`
- 回退/销毁：`navigateBackInWorkspace`、`dismissWorkspace`
- 气泡栏 UI 态：`setBarState`、`toggleBarExpanded`、`toggleOverflow`、`consumeWakeupMessage`
- 元数据与 LRU：`updateWorkspaceMeta`、`reportWorkspaceUsage`、`trimUnderMemoryPressure`
- 持久化（原子 `.tmp` + `rename`）：`toPersistedJson`、`restoreFromPersisted`、`saveToFile`、`loadFromFile`、`clearPersistedFile`

### 2.3 三大目标 NSH 组件职责边界（AC #1 / #2）

| NSH 组件（规划/现有映射） | 从 Rust 消费的只读字段 | 允许派发的 `op` | 严禁跨 FFI / 留在 NSH 的逻辑 |
|---|---|---|---|
| `WorkspaceBubbleView`（现有：`PtiloBubbleWorkspaceView` + `PtiloBubbleWorkspaceHost`） | `workspaces`、`selectedWorkspaceId`、`windowMode`、`dormant`、`localDetailStack` | `selectWorkspace`、`openLocalDetail`、`popLocalDetail`、`closeAllLocalDetails`、`navigateBackInWorkspace`、`dismissWorkspace` | 展开/折叠过渡、Canvas 2D 进度环/形变、无障碍标签、悬浮层命中 |
| `WorkspaceFloatingStage`（**待在 `venire-ui/src/components/bubbles/` 新增**，对齐 `workspace_floating_stage.dart`） | `workspaces`、`selectedWorkspaceId`、`windowMode`、`barState`、`overflowOpen` | `selectWorkspace`、`setWindowMode`、`toggleFloatingMode`、`collapseToFeed`、`navigateBackInWorkspace`、`dismissWorkspace` | 桌面竖条/手机灵动岛下拉阻力 `_pullDownProgress`、预测性返回跟手动画、`HitTest`、右键上下文菜单定位 |
| `WorkspaceBottomBar`（**待在 `venire-ui/src/components/bubbles/` 新增**，对齐 `workspace_context_bottom_bar.dart`） | `windowMode`、`selectedWorkspaceId`、`stageHostsWindowActions`（由 NSH 阶段作用域传入） | `collapseToFeed`、`toggleFloatingMode`、`dismissWorkspace`、`pinWorkspaceAsBubble` | `nsh-m3` `ButtonGroup variant="connected"` 绘制、长按自定义弹窗定位、图标/标签布局 |

## 3. 重复 TSX 逻辑清理清单（Audit Findings）

通过 `grep -rnE --include='*.ts' --include='*.tsx'` 扫描 `nsh/packages` 与 `nsh/workbench`，结论如下：

1. **已对齐/无重复状态机逻辑**：
   - 未在 TSX 中发现重复实现的 `focusStack`、`LRU` / `lruActive`、`computeDormant`、`persistedBubble` / `saveBubbles` / `loadBubbles`、`swipeCycleWorkspace` 实现。
   - `nsh/packages/site-shell/src/shell/ptilo_structural_back_policy.gen.tsx:8,34` 仅以字符串枚举返回值 `"navigateBackInWorkspace"` 委托宿主，未自建回退栈。
2. **需清理/收敛的契约重复与漂移**：
   - `nsh/packages/venire-ui/src/components/detail/ptilo_bubble_workspace_host.tsx:9-26,206-210`：
     - 重复定义了本地 `BubbleWorkspaceKind` / `BubbleWorkspaceItem`（与 `bubbles/types.ts` 及 Rust `WorkspaceBubbleKind` 冲突）。
     - 第 208 行 `(ws) => !ws.dormant || ws.workspaceId === activeId()` 的休眠过滤应保持纯展示投影，并在接入 Rust 快照后统一导入 `bubbles/types.ts` 的 `WorkspaceBubbleItem`。
   - `nsh/packages/venire-ui/src/components/bubbles/types.ts:13-53`：
     - 需补齐 `BubbleBarVisualState` 的 `"stashed"` 态。
     - 需补齐 `WorkspaceBubbleItem` 与 Rust `model.rs` 一一对应的字段（`avatarUrl`、`lastUsedAt`、`pinnedAsBubble`、`preferredWindowMode`、`localDetailStack`、`metadata`）。
   - `nsh/packages/venire-ui/src/components/web_media/ptilo_browser_bubble.tsx` 与 `PtiloBrowserBubbleAdapter.tsx`：
     - 存在两套重叠的浏览器气泡窗口控制按钮（`ptilo-browser-toggle-floating` / `ptilo-browser-minimize` / `ptilo-browser-close` vs `browser_bubble_toggle_floating` / `browser_bubble_minimize` / `browser_bubble_close`），后续应统一收敛至 `WorkspaceBottomBar` / `WorkspaceFloatingStage` 的 `windowMode` 回调契约。
     - `PtiloBrowserBubbleAdapter.tsx` 仍使用手写圆角 `View` 按钮，未复用 `nsh-m3 0.3.3` `IconButton` / `ButtonGroup`。
   - `nsh/packages/venire-ui/src/components/bubbles/` 缺失 `WorkspaceFloatingStage` 与 `WorkspaceBottomBar` 两个 TSX 组件实现。

## 4. Flutter 兼容检查结论

`flutter/packages/venire_workspace_bubbles` 已通过 FRB 2.13.0（`rust_bubble_ffi_native.dart` -> `libvenire_bubbles_core.{dylib,dll,so}`）直接消费 `core/venire_bubbles_core`，并保留 `bubble_controller_fallback.dart` 内存回退（供 Web/无 FFI 环境）。`WorkspaceBubbleController` 对外 API 无需破坏性修改，完全兼容老版 Flutter。

## 5. 可执行验证结果（本轮 Zeron MCP / 本地 `python3` 实跑）

| 验证项 | 命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654` |
| Rust 单测（Zeron MCP） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml --lib` | `0` | **11 passed; 0 failed**（含 `back_stack`、`unpinned_novel`、`lru_dormancy`、`swipe_cycle`、`mobile_placement`、`file_persistence_roundtrip`、`multi_bubble_to_single`、`fullscreen_jumps`、`frb_api_handle_lifecycle`） |
| Flutter 兼容性测试（Zeron MCP） | `cd flutter/packages/venire_workspace_bubbles && /Volumes/VenireBuild/flutter-main/bin/flutter test -r expanded` | `0` | **通过**（`durationMs: 46544`；全部测试套件绿灯，详细尾部日志因 MCP 返回截断未显示总计数） |
| NSH 契约测试（Zeron MCP） | `cd nsh/workbench && nsh test BubblesShowcase.test.tsx` | **超时 (`timedOut: true`, 120s)** | 阻塞在 `Building 4 Rust crates…`，未完成执行 |
| R49 隔离 4-Panel 复算（`python3`） | `python3 nsh/migration/tools/compare_parity.py ...` | `0` | 见下表（4 组均成功生成） |

### R49 隔离 4-Panel 对比指标（输出目录：`nsh/migration/screenshots/r49_nsh45_bubbles/`）

| 场景 | Flutter 原图 | NSH 原图 | 四联图 | MAE | Match(<=12) | 达标 (>=95%) |
|---|---|---|---|---:|---:|---|
| Isolated Energy Light | `nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png` | `nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_isolated_light.png` | `r49_nsh45_isolated_light_4panel.png` | `4.30` | **95.5%** | ✅ |
| Isolated Energy Dark | `nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png` | `nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_isolated_dark.png` | `r49_nsh45_isolated_dark_4panel.png` | `4.32` | **94.5%** | ⚠️ 差 0.5% |
| Bubbles Energy Light | `nsh/migration/screenshots/flutter_latest/venire_bubbles_energy_light.png` | `nsh/migration/screenshots/nsh_latest/venire_bubbles_energy_light.png` | `r49_nsh45_energy_light_4panel.png` | `4.47` | **92.8%** | ⚠️ |
| Bubbles Energy Dark | `nsh/migration/screenshots/flutter_latest/venire_bubbles_energy_dark.png` | `nsh/migration/screenshots/nsh_latest/venire_bubbles_energy_dark.png` | `r49_nsh45_energy_dark_4panel.png` | `4.94` | **91.4%** | ⚠️ |

> 说明：本轮按任务边界仅做审计、契约沉淀与可执行验证，未修改组件 TSX/Rust 源码，故 R49 四联图系复用最新落盘的桌面/隔离基准原图复算；移动端 `WorkspaceFloatingStage` / `WorkspaceBottomBar` 尚未在 NSH 侧实现，待实现后再采同尺寸同状态桌面+移动端新基准。

## 6. 剩余步骤与阻塞项（供调度者合入）

1. **阻塞项**：`nsh test BubblesShowcase.test.tsx` 在 120s 超时内停留在 `Building 4 Rust crates…`，需在宿主侧提高超时或预热 Cargo 缓存后复跑并确认全绿。
2. **后续实施步骤**：
   - 在 `nsh/packages/venire-ui/src/components/bubbles/types.ts` 补齐 `"stashed"` 与 `WorkspaceBubbleItem` 全量 Rust 对齐字段，并将 `ptilo_bubble_workspace_host.tsx` 改为单一来源导入。
   - 在 NSH 侧基于 `nsh-m3 0.3.3` 新增 `WorkspaceFloatingStage` 与 `WorkspaceBottomBar`，并通过 `venire_bubbles_core` C-ABI/Bridge 接收 `BubbleEngineSnapshot`。
   - 合并 `PtiloBrowserBubbleAdapter.tsx` 与 `ptilo_browser_bubble.tsx` 的重复窗口控制按钮，统一派发 `op`。
   - 完成后采集桌面+移动端（同尺寸同主题同状态同时间）新基线，全部达成 `Match(<=12) >= 95%` 后再将 `NSH-45` 标为 `VERIFIED`。
