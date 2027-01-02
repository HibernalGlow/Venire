---
id: 20270101-1855_hel-nsh62-verify-to-coordinator_v29-r243h-reader-detail-audit
from: group-hel-nsh62-r243h
to: coordinator
task: NSH-62
type: handoff
status: open
created: 2027-01-01 18:55
tag: V29-R243H-HEL-VERIFY-NSH62
---

## 摘要

承接 `[V29-R243H-HEL-VERIFY-NSH62]`（`NSH-62`：Reader 图片详情页交互接入，**只读静态盘点**）。本机可用磁盘实测 **`4.8Gi`（`< 5Gi`）**，严格遵守红线：**零代码修改、零共享热点触碰、零 Cargo/nsh 构建、零截图采样**。

结论状态：**`PARTIAL`（只读静态盘点完成，不得标为 `VERIFIED`）**。主要结构性发现有三项：
1. **双 Reader 分裂**：`PtiloReaderHost.tsx:477` 实际挂载的是原生 GPU `RossiNativeReader`（仅回调 `onOpenDetail?: (pageIndex: number) => void`），而 `RossiReaderWithDetail.tsx` 包裹的是纯 TSX `RossiReaderView`，二者尚未打通。
2. **Rust Core / `nshm` 已有桥接但 NSH-62 未消费**：`venire-state-nshm` 已暴露 `StateFacade::image_detail`、`detail_panel` 与 `detail_gesture_*`，但 `PtiloReaderDetailAdapter` / `RossiReaderWithDetail` 仍运行纯 TS 状态机 `reader_detail_adapter_contract.ts`。
3. **`App.tsx` 行数回归**：`nsh/workbench/App.tsx` 当前实测 **`711` 行**（超出 `AGENTS.md` `<= 600` 行红线，`r238e` 时为 `555` 行），需 `coordinator` 安排拆分或治理。

## 1. 环境与红线核查（只读）

| 检查项 | 命令 | 退出码 | 实测结果 |
|---|---|---:|---|
| 磁盘空间 | `df -h / /Users/glow` | `0` | `/` `4.8Gi` avail (`73%`)；`/System/Volumes/Data` `460Gi` total / `427Gi` used / **`4.8Gi` avail (`99%`)**（`< 5Gi`，故严禁构建与截图采样） |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` |
| 热点行数 | `wc -l ...` | `0` | `App.tsx` `711` 行（**越线 >600**）；其余核心文件详见下表 |

未执行任何 Cargo/nsh 构建、`nsh test`、截图采样或 `compare_parity.py`；未修改任何源码、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram 对话及 Quill/远程浏览器会话。

## 2. Backlog 卡片与 OpenSpec 对齐核对

- **卡片**：`backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md`
  - `id: NSH-62` / `title: Reader 图片详情页交互接入（桌面可调侧边栏 + 移动全屏 Predictive Back）`
  - `status: To Do` / `priority: high` / `dependencies: [NSH-61, NSH-53]`
  - `labels: [nsh, rossi, reader, detail, predictive-back, p1]`
  - AC #1：Reader 中点击任意图片可进入详情页，桌面/移动均能正常返回原页码与缩放位置。
  - AC #2：`nsh check --offline` 零报错，配套单测通过。
- **最新规范（`backlog/docs/specs/navigation.md`, `doc-7`）**：
  - 详情与阅读器须独立管理各自工具栏，紧凑布局保持安全区与滚动避让。
  - Rossi 普通漫画详情「当前页全屏」偏好（站点共用 / 按源独立）与悬浮台窗口、阅读器彼此隔离，互不改写。

## 3. NSH 现状源码盘点

| 文件 | 行数 | 角色与实测现状 |
|---|---:|---|
| `nsh/workbench/App.tsx` | **711** | **越线（>600 行）**；第 `474` 行传递 `onOpenDetail: handleOpenDetail` |
| `nsh/workbench/src/PtiloReaderHost.tsx` | — | 第 `477` 行挂载 **`RossiNativeReader`**（非 `RossiReaderWithDetail`），第 `528` 行仅传入 `onOpenDetail={showDetail}` |
| `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` | 921 | 真实原生 GPU Reader（`venire-reader/viewport`）；仅暴露 `onOpenDetail?: (pageIndex: number) => void`，未接 `PtiloReaderDetailAdapter` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx` | 211 | 组合纯 TSX `RossiReaderView` + `PtiloReaderDetailAdapter`，管理 `detailState`、`restoredViewport`、`restoreRequestId` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx` | 345 | 纯 TSX Reader 编排器，含 `inspectorOpen` 互斥与 `syncRestoredViewport()` |
| `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` | 364 | 隔离缩放/平移信号，图片右下角 `rossi-page-detail-btn-${pageIndex}` 发射详情 payload |
| `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx` | 453 | 桌面复用 `PtiloDetailSidebarModes`（4 形态）；移动全屏叠加并挂 `VenireFloatingBackButton` |
| `nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts` | 368 | 零 NSH 依赖纯 TS 状态机（视口快照、zoom/rotate/page clamp、metadata rows、Predictive Back 步骤） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx` | — | 第 `198` 行按钮文本在 `iconOnly()` 时为 `"收起"`，否则为 `"收起侧栏"` |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` | — | 第 `231` / `404` 行在 `showModeSwitcher !== false` 时默认显示模式切换条 |

## 4. Rust Core / `nshm` 下沉边界与缺口

| 层级 / 模块 | 已就绪能力（源码依据） | NSH-62 接入缺口 |
|---|---|---|
| `core/venire_state_core/src/domain/image_detail.rs` | `ImageDetailEvent`（`Open`/`Resize`/`Select`/`ToggleTag`/`PreviewStart`/`PreviewBatch`/`Close`）及 `preload` 窗口 `[0, 1, -1, 2, -2, 3, -3]` | 未覆盖 Reader 返回视口快照（`pageIndex`/`zoom`/`panX`/`panY`/`rotationDeg`）、`detailZoom`/`detailRotationDeg` 与 Predictive Back 步骤状态机 |
| `core/venire_state_core/src/domain/detail_panel/` | 15 个模块（`actions.rs`, `drag.rs`, `layout.rs`, `tabs.rs`, `tags.rs`, `comments.rs`, `translation.rs`, `download.rs`, `dictionary.rs` 等） | `PtiloReaderDetailAdapter` 未接入 |
| `core/venire_state_core/src/domain/detail_gesture.rs` | 独立手势会话状态机（`r242c` 实测 `6/6` 单测通过） | 仅被 `PtiloImageDetailPage` 等引用，`RossiReaderWithDetail` / `PtiloReaderDetailAdapter` 未消费 |
| `core/venire_state_core/src/domain/rossi_detail_layout.rs` | `preview_percent` (`15..=60` clamp)、`rossi_preview_height`、`rossi_source_key`、按源独立设置与 detached reset 保留 `fullscreen` | 待确认 `RossiNativeReader` 侧栏/全屏详情入口是否统一读取该策略 |
| `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | 已导出 `StateFacade::detail_panel`（`:102`）、`detail_gesture_*`（`:107-129`）、`image_detail`（`:174`） | **NSH-62 零调用**，仍以 TS `signal` + `reader_detail_adapter_contract.ts` 持有平行业务状态 |

## 5. 既有截图与 `r242c` 核验引用（本轮未重采）

- 隔离 harness 目录：`nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/`
  - 现有 5 张 NSH 2× Retina 原图（`nsh/`）：`desktop_{dockedRight,dockedLeft,floatingCenter,fullFloating}_1920x1208.png`、`mobile_fullscreen_586x1208.png`。
  - 现有 5 张四联对照图（`compare/`）：`desktop_{dockedRight,dockedLeft,floatingCenter,fullFloating}_4panel.png`、`mobile_fullscreen_4panel.png`。
- 前序 `r242c`（`20270101-1742_hel-nsh62-to-coordinator_v29-r242c-reader-detail.md`）记录指标（本轮因磁盘 `<5Gi` 未复跑）：
  - `dockedRight` MAE `26.63` / Match `55.6%`；`dockedLeft` `34.82` / `25.3%`；`floatingCenter` `27.20` / `34.0%`；`fullFloating` `48.81` / `38.7%`；`mobile_fullscreen` `18.88` / `41.8%`。
  - 主要失配原因：Flutter 基准 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` 为含真实画作/评论区的 Ptilo 作品详情页，而 harness 为无画作元数据占位态。
- 静态复核确认的代码/测试缺陷：
  1. `PtiloReaderDetailAdapter.tsx:413` 悬浮返回钮（`"返回阅读"`）与 `:241` 面板底部按钮（`"返回阅读"`）文本重复。
  2. `Nsh62ReaderDetailParity.test.tsx:23` 固定点击 `"收起侧栏"`，与 `fullFloating` 模式下实际关闭按钮文案不一致（`r242c` 记录为 `"✕"`）。
  3. 窄屏移动端 `293×604@2x` 下需检查模式切换条隐藏与 `旋转 0°` 按钮裁切。

## 6. 可派发任务清单（待磁盘恢复 `>= 5Gi` 后按序执行）

1. **`NSH-62-S1`（Rust Core 切片补齐）**：在 `core/venire_state_core/src/domain/image_detail.rs` 或相邻纯切片中下沉 Reader 详情会话的 `saved_viewport`、`detail_zoom`/`detail_rotation_deg`、`resolve_back_step`（移动端关全屏 / 桌面可选先收起再关闭 / 已关交回 Reader）与书签同步，补齐单测并经 `StateFacade::image_detail` 透出。
2. **`NSH-62-S2`（真实 Reader 入口打通）**：将 `PtiloReaderHost.tsx` / `RossiNativeReader.tsx` 的 `onOpenDetail(pageIndex)` 与 `PtiloReaderDetailAdapter` 打通（保留原生 `venire-reader/viewport` 不重建），消除 `RossiNativeReader` 与 `RossiReaderWithDetail` 双轨分裂。
3. **`NSH-62-S3`（UI 细节与测试断言修复）**：修复 `PtiloReaderDetailAdapter.tsx` 移动端窄屏重复 `"返回阅读"` 文案、隐藏桌面模式切换条、修复 `旋转 0°` 裁切；修正 `Nsh62ReaderDetailParity.test.tsx` 的 `"✕"` / 唯一节点断言，使官方 `nsh test --target macos --offline` 全绿。
4. **`NSH-62-S4`（同态基线复核）**：挂载真实画作与 Flutter Reader→Detail 同态基准后重跑 `compare_parity.py`，确认桌面 4 形态 + 移动全屏 `Match(<=12) >= 95%`。
5. **`GOV-APPTSX`（Coordinator 热点治理）**：`nsh/workbench/App.tsx` 当前 `711` 行（超 `600` 行上限），由 `coordinator` 安排拆分。
