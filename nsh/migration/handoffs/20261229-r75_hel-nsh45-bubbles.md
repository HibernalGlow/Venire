# 【V29-R75-HEL-NSH45-BUBBLES-AUDIT】`NSH-45` 工作区气泡迁移现状只读复核

- **Task**: `NSH-45`（工作区气泡后端化迁移：`venire_bubbles_core` 驱动 NSH 气泡 UI 并兼容 Flutter）
- **Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（status: `To Do`，dependencies: `NSH-43`、`NSH-44`，priority: `medium`）
- **From**: `worker (r75-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（只读审计与边界脚本验证已完成；沙箱拦截 `~/.nsh` 且缺少 `cargo`/`rustc`，Zeron IPC 未监听，`venire-bubbles-nshm` 尚未接入 TSX 运行期，**不标为 `VERIFIED`**）
- **Constraints Check**:
  - 只读复核，未修改任何源码、未执行 `git commit`。
  - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - `nsh/workbench/App.tsx` 实测 `437` 行（满足 `<= 600` 行约束）。

## 1. 相对 R49 / R61 的最新进展

1. **Commit `20fec6f6`（2026-12-29）已落地 Rust 核心门控与 NSHM 门面**：
   - `core/venire_bubbles_core/Cargo.toml`：引入 `frb` feature gate（`default = ["frb"]`，`frb = ["dep:flutter_rust_bridge"]`），兼容老版 Flutter。
   - `core/venire_bubbles_core/src/lib.rs`：`pub mod frb_api` 与 `mod frb_generated` 已加 `#[cfg(feature = "frb")]`。
   - `core/venire_bubbles_core/src/ffi.rs`：导出 5 个纯 Rust JSON 契约辅助函数（`create_engine_from_json`、`dispatch_engine_json`、`snapshot_engine_json`、`resolve_placement_json`、`estimate_bytes_json`）与 C-ABI `venire_bubbles_*`。
   - `nsh/workbench/ext/venire-bubbles-nshm/`：新增零 FRB 薄门面 `BubblesFacade`（`nsh-core = "0.11.1"`，`venire_bubbles_core` `default-features = false`），提供 `engine_create` / `engine_dispose` / `engine_dispatch` / `engine_snapshot` / `resolve_placement` / `estimate_bytes` 6 个方法，并内置 2 条 Rust 契约单测。
   - `nsh/migration/tools/verify_nsh43_core_boundaries.py`：本轮实跑退出码 `0`，`PASS: NSH-43 boundary contract verified across 15 core/ crates`。
2. **`VenireBubbleInlineEntry.tsx` 存在未提交改动（working tree `M`）**：
   - 已接入 `useVenireMotion()`、`resolveVenireMotionSpec("microEffect", ...)`、`buildVenireTransitionStyle`、`configureVenireLayoutSpring`。
   - 新增导出函数：`resolveInlineBubbleMotionSpec`、`resolveInlineBubbleM3Token`、`resolveInlineBubbleProgress`、`resolveInlineBubbleTransitionStyle`。
   - 新增可选 props：`motionTier?: () => VenireMotionTier`、`reducedMotion?: () => boolean`。
   - `onPress`（展开态/折叠态/关闭按钮）已通过 `triggerSelect` / `triggerDismiss` 触发弹簧过渡。

## 2. 剩余迁移缺口（按优先级）

| 优先级 | 缺口类别 | 精确位置 / 现状证据 | 需完成动作 |
|---|---|---|---|
| **P0** | TSX 未接入 `venire-bubbles-nshm` | `grep` `nsh/workbench` 与 `nsh/packages` 无任何 `venire-bubbles-nshm` 运行期引用；`nsh/workbench/src/appBubblesController.ts` 仍在 TSX 维护 `focusStack` / `activeBubbleId` / `barState` / `windowMode`，仅通过 `bubbles.load` / `bubbles.save` / `bubbles.clear` RPC 持久化 | 将 `appBubblesController.ts` 迁移为消费 `BubblesFacade`（`engine_create`/`engine_dispatch`/`engine_snapshot`），移除 TSX 侧焦点栈/选中态/模式推进逻辑（满足 AC #1） |
| **P0** | 缺失两大 NSH 气泡阶段组件 | `grep` 全量 `nsh/packages` 与 `nsh/workbench` 中 `WorkspaceFloatingStage` 与 `WorkspaceBottomBar` 均为 0 命中；`bubbles/index.ts` 仅导出 `VenireWorkspaceBubbleAvatar`、`VenireBubbleInlineEntry`、`VenireSidebarWorkspaceBubbles`、`VenireWorkspaceSwitcherPopover` | 在 `nsh/packages/venire-ui/src/components/bubbles/` 新增 `WorkspaceFloatingStage` 与 `WorkspaceBottomBar`（基于 `nsh-m3`），拖动/展开/折叠动画与 HitTest 留在 NSH（满足 AC #2） |
| **P1** | 类型契约漂移（`stashed` 与字段缺项） | `nsh/packages/venire-ui/src/components/bubbles/types.ts`：`BubbleBarVisualState` 仍为 `"collapsed" \| "expanded"`（缺失 Rust `model.rs` 的 `"stashed"`）；`WorkspaceBubbleItem` 缺失 `avatarUrl`、`lastUsedAt`、`pinnedAsBubble`、`preferredWindowMode`、`localDetailStack`、`metadata`，且多出 `subtitleOverride` | 对齐 Rust `model.rs` `BubbleEngineSnapshot` 与 `WorkspaceBubbleItem` 字段定义，统一映射 `metadata.subtitle` |
| **P1** | 宿主重复定义 `BubbleWorkspaceKind` | `nsh/packages/venire-ui/src/components/detail/ptilo_bubble_workspace_host.tsx:8-26` 仍定义 9 项扁平 `BubbleWorkspaceKind` 及独立 `BubbleWorkspaceItem`，与 Rust 6 项 `WorkspaceBubbleKind` + `specialPanelKind`/`customKind` 不一致 | 改为从 `bubbles/types.ts` 单一来源导入，`activeLocalDetailId` / `localDetailIds` 直接派生自 `localDetailStack` |
| **P1** | 浏览器气泡双组件控制按钮重叠 | `ptilo_browser_bubble.tsx`（`nsh-m3` `IconButton`，`ptilo-browser-toggle-floating`/`minimize`/`close`）与 `PtiloBrowserBubbleAdapter.tsx`（手写圆角 `View`，`browser_bubble_toggle_floating`/`minimize`/`close`）仍并存两套按钮 | 收敛至 `WorkspaceBottomBar` / `WorkspaceFloatingStage` 的 `windowMode` 回调契约，统一复用 `nsh-m3` |
| **P2** | `VenireBubbleInlineEntry.tsx` 细节与测试缺口 | 当前未提交改动中：1) 展开态 `<View style={{ ...resolveInlineBubbleTransitionStyle(bubbleMotionSpec()) }}>` 已挂过渡样式，但折叠态 `44x44` 容器未挂 `transition`；2) `onKeyDown` 的 `Enter`/`Space` 路径直接调 `onSelect` 而未走 `triggerSelect`（与 `onPress` 行为不一致）；3) 尚无针对 `resolveInlineBubble*` 与 `reducedMotion` 的单测 | 补齐折叠态过渡与键盘 `triggerSelect` 一致性，并新增对应单测 |

## 3. 测试与验证清单

### 3.1 本轮实跑结果（命令、退出码、结果）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 15 core/ crates` |
| `wc -l nsh/workbench/App.tsx` | `0` | `437` 行（满足 `<= 600` 行） |
| `ls -la /Users/glow/.cargo/bin/cargo /Users/glow/.nsh/bin/nsh` | `0`（stderr 报错） | `/Users/glow/.cargo/bin/cargo: No such file or directory`；`/Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截） |

### 3.2 待宿主（具备完整 `cargo`/`rustc`/`nsh`/Flutter 工具链）复跑清单

- [ ] `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml --lib`（默认 `frb` feature，验证 Rust 核心状态机与 FRB 生命周期）
- [ ] `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo check --manifest-path core/venire_bubbles_core/Cargo.toml --no-default-features`（验证纯 Rust 零 FRB 编译）
- [ ] `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`（验证 `BubblesFacade` 2 条契约单测）
- [ ] `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test BubblesShowcase.test.tsx src/appBubblesController.test.ts ../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.test.tsx`（共 16 + 3 + 4 = 23 条现有用例）
- [ ] `cd flutter/packages/venire_workspace_bubbles && /Volumes/VenireBuild/flutter-main/bin/flutter test -r expanded`（验证 Flutter `WorkspaceBubbleController` 兼容性）
- [ ] 补写 `VenireBubbleInlineEntry` 动效单测：覆盖 `resolveInlineBubbleMotionSpec`、`resolveInlineBubbleProgress`（`reducedMotion=true` 直接 snap）、`resolveInlineBubbleTransitionStyle`、以及 `onKeyDown` 与 `onPress` 触发一致性
- [ ] 补写 `BubblesFacade` ↔ `appBubblesController` 集成契约测试：验证 `openArtist` / `selectWorkspace` / `dismissWorkspace` / `openLocalDetail` / `navigateBackInWorkspace` / `setBarState("stashed")` / `trimUnderMemoryPressure` 均由 Rust 快照驱动
- [ ] `WorkspaceFloatingStage` / `WorkspaceBottomBar` 落地后补采桌面+移动端同尺寸同主题 4-Panel 对比图（`Match(<=12) >= 95%`）与关键帧条带（R49/R61 历史旧图仍有 `94.5%` / `92.8%` / `91.4%` 三组未达 `95%`）

## 4. 关键引用（核对范围）

- `core/venire_bubbles_core/src/model.rs`（`WorkspaceBubbleKind`、`BubbleBarVisualState`、`WorkspaceWindowMode`、`SpecialPanelKind`、`WorkspaceBubbleItem`）
- `core/venire_bubbles_core/src/ffi.rs`（24 个带参 op + 5 个无参 op：`CollapseToFeed`、`ToggleBarExpanded`、`ToggleOverflow`、`ConsumeWakeupMessage`、`ToPersistedJson`）
- `nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs`（`BubblesFacade` 6 个方法 + 2 条单测）
- `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（含当前未提交动效改动）
- `nsh/workbench/src/appBubblesController.ts`（当前仍走 `bubbles.load`/`save`/`clear` RPC，未接 `BubblesFacade`）
