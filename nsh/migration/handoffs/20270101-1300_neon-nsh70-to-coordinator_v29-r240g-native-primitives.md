---
from: neon-nsh70
to: coordinator
task: NSH-70
marker: "[V29-R240G-NEON-ARCH-NATIVE-CAP]"
date: 2027-01-02
status: PARTIAL_VERIFIED_WITH_EXTERNAL_BLOCKERS
---

# NSH-70 交接：采纳 NSH 原生能力替代手搓层（缩放、吸顶、下拉刷新、拖放、DockArea 与 `nsh/base`）

## 1. 架构落点与变更清单

遵循「业务放纯 Rust Crux，NSH 仅绘制并调用平台原生能力」铁律，零改动共享热点文件（未碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。

### 1.1 纯 Rust 框架无关 Crux 状态切片
- **新增** `core/venire_state_core/src/domain/native_primitives.rs`
- **更新** `core/venire_state_core/src/domain/mod.rs`（仅注册 `pub mod native_primitives;`）
- 实现统一 `NativePrimitivesApp`（`crux_core::App`，`Event -> Model -> Effect -> ViewModel`，单调递增 `Revisioned<NativePrimitivesView>` 不可变快照，零 NSH/Flutter 依赖），内置 6 项单元测试：
  1. `ZoomStateView`：双击缩放切换（`1.0 -> 2.5 -> 1.0`）、滚轮/捏合边界裁剪 `[1.0, 4.0]`、焦点坐标约束与重置。
  2. `StickyListView`：确定性生成 `sticky_header_indices`、根据 `viewable_indices` 计算当前吸顶分组及跳过标题行的预取窗口 `prefetch_indices`。
  3. `PullRefreshView`：在途刷新并发锁 + 冷却时间防抖 + `generation` 递增计数。
  4. `DragDropView`：`can_accept_drop(DragPayloadKind, DropZoneKind)` 领域校验、悬停态分离、仅在 `DragCommitDrop` 时提交重排。
  5. `DockWorkspaceView`：`DockArea` 布局快照序列化、Undo/Redo 历史栈（上限 32）、锁定/紧凑模式与多屏拆窗边界裁剪 `clamp_detached_window`。
  6. `BasePrimitivesView`：`ToastStack` 队列去重与上限裁剪、`ColorPicker` Hex 规范化与最近色板 LRU、`TextView` 链接协议白名单校验（拦截 `javascript:` 等危险协议）。

### 1.2 NSH TSX 原生能力采纳与 `@venire/ui` 沉淀
1. **单图原生缩放**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`
   - 单图非阅读器路径（`count === 1 && !p.reader`）接入 `<Scroll testID="ptilo_detail_native_zoom_scroll" minimumZoomScale={1} maximumZoomScale={4} ref={...}>` 与 `scrollRef.zoomTo({ scale, animated: true })`，保留多页 `VenireExpressiveCarousel`、Rossi `reader-kit`、视频/Ugoira 路径及全部 `testID` / 旋转 / 现有属性。
2. **原生下拉刷新**：
   - `nsh/workbench/src/MobileSiteChrome.tsx`：`SiteScroll` 透传 `ScrollProps` 的 `refreshing` 与 `onRefresh`。
   - `nsh/workbench/pages/PtiloDiscoverPage.tsx`：主滚动容器 `<SiteScroll>` 接入 `refreshing={resolvedLoading()}` 与 `onRefresh={() => void handleRefresh()}`。
   - 注：`nsh-m3@0.3.3` 暂未导出 `RefreshIndicator`（待 `NSH-69` 升级后进一步接视觉指示器），当前由 NSH 原生 `<Scroll>`/`<List>` 下拉刷新承载。
3. **原生拖放**：`nsh/packages/venire-ui/src/core/ptilo_native_drag.tsx`
   - `Tree_wrapArtworkDrag` / `Tree_wrapDownloadDrag` 接入原生 `dragValue`（携带 `PtiloNativeDragPayload`），`Tree_PtiloSearchDrop_build` 接入原生 `canDrop` / `onDragOver` / `onDrop`（悬停反馈仅保留在局部 `localDragOver` signal，落点时才提交 `props.onDrop`），完全向后兼容既有 props。
4. **`nsh/base` `Toast` 替换手搓提示条**：`nsh/packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter.tsx`
   - 下载提示条替换为 `nsh/base` `<Toast role={...} swipeDirection="right" onDismissRequest={...}>`，完整保留 `testID="ptilo_browser_download_toast"` 与原色板样式。
5. **通用原生原语组件沉淀**（独立目录，未触碰共享 `src/index.ts`）：
   - `nsh/packages/venire-ui/src/components/native_primitives/VenireStickyGroupedList.tsx`（`<List stickyHeaderIndices onViewableItemsChange refreshing onRefresh>`）
   - `nsh/packages/venire-ui/src/components/native_primitives/VenireDockLayoutView.tsx`（`nsh/base` `DockArea` + `ResizablePanelGroup` / `ResizablePanel`）
   - `nsh/packages/venire-ui/src/components/native_primitives/VenireBaseControls.tsx`（`nsh/base` `ColorPicker` + `ColorSwatch` + `ColorField`、`TextView`、`ToastStack` + `Toast`）
   - `nsh/packages/venire-ui/src/components/native_primitives/index.ts`
6. **集成 Showcase 与单测**：
   - `nsh/workbench/NativePrimitivesShowcase.tsx`（响应式桌面 + 移动端，6 项原生能力全覆盖）
   - `nsh/workbench/NativePrimitivesShowcase.test.tsx`

---

## 2. `DockArea` 与 Rossi `plat` 语义对照表

| 能力维度 | `nsh/base` `DockArea` / `ResizablePanelGroup`（替代层） | Rossi `plat` / Rust Core `venire_state_core`（保留层） | 结论与边界 |
| --- | --- | --- | --- |
| 分栏树与标签组渲染 | 原生 `DockAreaLayout`（`center` 嵌套 `split`/`tabs` + `left`/`right`/`bottom` 三边停靠区）与 `ResizablePanelGroup` | 不再手搓分栏树渲染与分割线拖拽 | **由 `DockArea` 替代** |
| 标签页拖拽合并 / 边缘切分 / 分割线调宽 | NSH GPUI 原生拖拽与 `renderDropIndicator`、`onLayoutChange` 回调 | 不再维护手势坐标与拖拽动画状态 | **由 `DockArea` 替代** |
| 窄屏自动折叠（`<600pt` 或 `compact`） | `DockArea` 原生将中心切单组、侧边/底部停靠转为抽屉与底表（`onDockOpenChange`） | 仅下发用户偏好与响应式阈值 | **由 `DockArea` 替代** |
| 面板状态保持与显隐/关闭策略 | `renderPanel` 按 `id` 保活，`panels: DockPanelOptions[]` 控制 `closable`/`zoomable`/`visible` | 决定哪些业务面板允许关闭或只读锁定 | **协作（Rust 决策，NSH 执行）** |
| 布局历史 Undo / Redo 栈 | 无内置多步 Undo/Redo 栈 | `native_primitives::DockWorkspaceView`（32 步不可变快照栈） | **保留在 Rust Core** |
| 跨窗口拆出与多屏坐标安全裁剪 | 仅上报 `onPanelDropOutside({ panel, screenPoint })`，不改布局也不开窗 | `clamp_detached_window` 按目标显示器边界裁剪并管理多窗口注册表与会话恢复 | **保留在 Rust Core (`plat`)** |
| 布局持久化、防抖落盘与跨端同步 | 仅每次变更触发 `onLayoutChange`，文档明确要求应用侧防抖持久化 | 负责 `~/.freya/` 持久化、Schema 版本迁移、云同步冲突合并 | **保留在 Rust Core (`plat`)** |

---

## 3. 实测验证、截图与四联图记录

### 3.1 执行环境说明
- **磁盘空间检查 (`df -h /`)**：`/dev/disk3s1s1` 460Gi 总量，可用 **21Gi**（已用 39%），无磁盘满阻塞。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` 显示引擎运行中，但 `zeron tool call run_command --stdin` 返回 `Error: HTTP 403: bearer token belongs to a different agent process`。按验证不可逃避铁律，已开启本对话专用 Paseo 会话 **NSH-70 Native Primitives (V29-R240G)** / 终端 **nsh70-verify** 完成全部执行。
- **NSH CLI 版本**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，执行 `nsh/workbench` 报错 `nsh-core requires nsh 0.12.0`；本机 `/Users/glow/.nsh/bin/nsh` 为 **`nsh 0.12.0 (7b4d3a7)`**，已用该版本跑通零依赖隔离验证套件。

### 3.2 命令、退出码与实测结果
1. **NSH 0.12.0 独立零依赖测试 + 桌面/移动端真机截图**（通过，退出码 `0`）：
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh70_r240g && /Users/glow/.nsh/bin/nsh test --target macos --offline NativePrimitivesHarness.test.tsx`
   - 退出码：`0`
   - 结果：`✓ 3 tests: 3 passed, 0 failed (6.7s)`
     - 桌面 `1280×760`（Retina `2560×1520`）：验证 6 项原生能力渲染、点击 `zoomTo(2.5)`、下拉刷新计数递增、布局锁定、`ColorPicker` 色板切换。
     - 移动 `585×960`（Retina `1170×1920`）：验证窄屏堆叠与 `DockArea compact={true}` 单标签折叠。
     - 详情媒体缩放 + `nsh/base` `Toast`（桌面 `1920×1209` 与移动 `585×1209`）。
2. **四联图对照 (`compare_parity.py`)**（通过，退出码 `0`）：
   - 桌面命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png nsh/migration/screenshots/nsh70_r240g/detail_bubble_desktop_1920x1209.png nsh/migration/screenshots/nsh70_r240g/parity_detail_desktop_4panel.png 'NSH-70 DetailMedia Native Zoom + Base Toast (Desktop 1920x1209)'`
     - 退出码：`0` | 实测：**`MAE=29.32, Match(<=12)=22.2%`**
   - 移动命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-ranking.png nsh/migration/screenshots/nsh70_r240g/detail_bubble_mobile_585x1209.png nsh/migration/screenshots/nsh70_r240g/parity_detail_mobile_4panel.png 'NSH-70 DetailMedia Native Zoom + Base Toast (Mobile 585x1209)'`
     - 退出码：`0` | 实测：**`MAE=27.25, Match(<=12)=19.4%`**
   - 差异说明：上述低 Match 属预期——隔离 harness 仅挂载单个 `PtiloDetailMedia`（占位加载态）+ `nsh/base` `Toast` 组件，而 Flutter 基线 `detail-center.png` / `detail-ranking.png` 包含完整侧边栏、实图作品与详情检查器。已目视核验 `native_primitives_desktop.png` 与 `native_primitives_mobile.png`，确认 6 项原生能力几何、色彩、文字与移动端 `DockArea` 紧凑模式无裁切/溢出。
3. **外部并发阻塞项（如实记录，不标 `VERIFIED`）**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml native_primitives`（退出码 `101`）与 `nsh/workbench` 的 `nsh check --offline`（退出码 `1`）：均被并行任务在 `core/venire_state_core/src/domain/reader_bindings.rs` 中的 9 处既有编译错误（`StateError::InvalidTransition` 未定义、`WheelPaging::clamp()` 未实现）阻塞；**我们的 `native_primitives.rs` 本身零编译错误**。因认领边界限制，未改动 `reader_bindings.rs`。
   - 尝试通过 `/tmp/nsh70_rust_verify` 独立离线编译 `native_primitives.rs` 时，因共享 `CARGO_TARGET_DIR` 文件锁被后台并行构建持续占用（`Blocking waiting for file lock on build directory`），未能在本轮窗口内拿到独立 `cargo test` 退出码。

### 3.3 截图与四联图产物路径
- `nsh/migration/screenshots/nsh70_r240g/native_primitives_desktop.png`
- `nsh/migration/screenshots/nsh70_r240g/native_primitives_mobile.png`
- `nsh/migration/screenshots/nsh70_r240g/detail_bubble_desktop_1920x1209.png`
- `nsh/migration/screenshots/nsh70_r240g/detail_bubble_mobile_585x1209.png`
- `nsh/migration/screenshots/nsh70_r240g/parity_detail_desktop_4panel.png`
- `nsh/migration/screenshots/nsh70_r240g/parity_detail_mobile_4panel.png`

## 4. 协调者后续动作
1. 待并行任务修复 `core/venire_state_core/src/domain/reader_bindings.rs` 的 9 处编译错误后，重跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml native_primitives`
   - `cd nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline`
   - `cd nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline NativePrimitivesShowcase.test.tsx DetailImageSession.test.tsx DiscoverShowcase.test.tsx`
2. 如有需要，由 `coordinator` 统一将 `nsh/packages/venire-ui/src/components/native_primitives` 追加导出到共享入口 `nsh/packages/venire-ui/src/index.ts`。
