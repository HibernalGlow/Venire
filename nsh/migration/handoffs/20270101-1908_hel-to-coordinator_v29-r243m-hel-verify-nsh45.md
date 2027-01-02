---
id: 20270101-1908_hel-to-coordinator_v29-r243m-hel-verify-nsh45
from: hel-r243m
to: coordinator
task: NSH-45
type: handoff
status: open
created: 2027-01-01 19:08
---

# 【V29-R243M-HEL-VERIFY-NSH45】工作区气泡后端化迁移只读静态盘点

- **Status**: `PARTIAL`（**只读静态盘点完成，不得标为 `VERIFIED`**）
- **Task Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（`status: In Progress`，`assignee: ['@group-b']`，`dependencies: ['NSH-43', 'NSH-44']`，`priority: medium`，AC #1-#3 均未勾选）
- **Disk & Constraints Check**:
  - `df -h / /Users/glow/Base/Code/Freya/Venire` → `/dev/disk3s5`: `460Gi size, 427Gi used, 4.8Gi avail, 99%`（可用 `< 5Gi`，严禁 Cargo/nsh 构建与截图采样，本轮严格未执行任何构建/截图命令）。
  - 仅新增本独立交接文件，未修改任何源码、未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`、`nsh/workbench/App.tsx`）。
  - 未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram / 远程浏览器 / Quill 会话。

## 摘要

已完成 `NSH-45` 的最新只读源码静态盘点（对照 `core/venire_bubbles_core`、`core/venire_state_core/src/domain/bubbles`、`nsh/workbench/ext/venire-bubbles-nshm`、`nsh/workbench/src/appBubblesController.ts`、`nsh/packages/venire-ui/src/components/bubbles/`、`flutter/packages/venire_workspace_bubbles` 与 `venire.DESIGN` / `backlog/docs/specs/`）。**关键结论**：相比旧版 handoff（`r78`/`r227`），NSH 侧已实际完成 `venire-bubbles-nshm` 注册、Crux `BubbleState` 切片接入与 `appBubblesController.ts` 切流；当前主要剩余缺口集中在 `App.tsx` 超行数、批量关闭/`lastWakeupMessage` 契约对齐、Flutter `cdylib` 链接方式核查、NSH `0.11.1`/`0.12.0` 工具链错配及双端同时间四联图补证。

## 实测与验收证据（仅只读检查）

- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`）。
- **核心边界校验**: `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` → 退出码 `0`（`PASS: NSH-43 boundary contract verified across 16 core/ crates`）。
- **最近相关提交**:
  - `2b0f7bba refactor(venire_state_core): 拆分 Crux 子应用组合与按域版本增量并接入 schema feature`
  - `f267e9c2 chore(nsh): bump nsh-core to 0.12.0 across native modules`
  - `b7b42f80 chore(nsh-rust): update Cargo.lock files for workspace extensions and host`
- **行数核查**:
  - `nsh/workbench/App.tsx`: **`711` 行**（超出 `AGENTS.md` `<= 600` 行约束）
  - `nsh/workbench/src/appBubblesController.ts`: `218` 行
  - `nsh/workbench/BubblesFacadeContract.test.ts`: `38` 行
- **OpenSpec / DESIGN 核对**:
  - `backlog/docs/specs/ptilo-artist-workspace.md:46` 引用 `venire.DESIGN` 的 `components.workspace_bubble` 契约。
  - `venire.DESIGN:359-375` 定义 `workspace_bubble`：`resting`（`rounded: full`）、`dragging`（`scale: 1.08`, `opacity: 0.96`）、`dismissing`（`scale: 0.9`, `opacity: 0.72`, `rounded: large`, `elevation: 8`）。
  - `nsh/packages/venire-ui/src/components/bubbles/BubbleDrag.tsx` 已实现 `dragging`（`scale: 1.08`, `opacity: 0.96`）与 `hot`（`scale: 0.9`, `opacity: 0.72`），但 `dismissing` 退场态使用 `scale: 0.6`（`opacity: 0`）。
- **4-Panel Parity / Motion Keyframe Filmstrip**: 本轮因磁盘仅 `4.8Gi`（`< 5Gi`）严禁构建与截图采样，未重跑 `compare_parity.py` 与 `nsh test`；盘点到已有 `nsh/migration/screenshots/parity_r242a_nsh45/` 四联图与 `group_b_bubbles_real/compare/r242u_*` 产物（详见 `20270101-1715_hel-to-coordinator_v29-r242a-hel-feat-nsh45.md` 记录：仅 `Light (isolated)` 达标 `Match=95.5%`，`Dark (isolated)` `94.5%`、`Dark (crop)` `93.0%`、`Light (crop)` `0.7%`）。

## 逐项现状矩阵与下沉边界

| 分层 | 关键源码路径 | 现状结论 | 边界核对 |
| --- | --- | --- | --- |
| 纯 Rust 核心 | `core/venire_bubbles_core/src/{lib,model,engine,engine_persistence,engine_projection,ffi,placement,retention}.rs` | `BubbleEngine` 完整覆盖创建/关闭/选中/焦点栈/4级回退/LRU休眠/内存估算/持久化/手机摆位裁决；`ffi.rs` 暴露 5 个 JSON 辅助函数；`Cargo.toml` 含可选 `schema` feature | 零 FRB、框架无关；**`crate-type = ["rlib"]` 无 `cdylib`** |
| Crux 领域切片 | `core/venire_state_core/src/domain/bubbles/{mod,content,gesture,persistence,tests}.rs` + `src/app/bubbles.rs` | 已将 `BubbleEngine` 封装为 `BubbleState`，接入 `VenireEvent::Bubbles` 与 `HostOperation::PersistBubbles`；`SelectArtistTab`/`ContentPage` 仅变更视图不触发落盘；`persistence.rs` 保留 Flutter 扩展字段并兼容 `search_query` ↔ `specialPanel`/`search`；`gesture.rs` 实现无状态 `classify` 与锁轴 `Island` | **已下沉 Crux**，无平行 TS 状态机 |
| NSH 原生模块 | `nsh/workbench/ext/venire-bubbles-nshm/src/{lib,storage,tests}.rs` + `nsh/workbench/nsh.json` | 已在 `nsh.json` 注册；`nsh-core = "0.12.0"`；封装 `VenireStateRuntime::buffered()` + 单线程 FIFO 600ms 防抖落盘与重试序列化；暴露 13 个 `BubblesFacade` 方法 | 存在对 `venire-ptilo-native` 的直接 RPC 耦合（`storage.rs`） |
| NSH 控制器与壳层 | `nsh/workbench/src/appBubblesController.ts`、`src/workspaceBubbleControls.ts` | 已全量切流至 `BubblesFacade`，TS 仅留 `view`/`loaded`/`lastError` 信号与一次性 `pendingImage` 交接；`workspaceBubbleControls.ts` 统一适配 Ptilo/Rossi 与顶栏隐藏回退底栏规则 | 符合铁律；但 `App.tsx` **`711` 行超限** |
| NSH 气泡 UI | `nsh/packages/venire-ui/src/components/bubbles/`（13 个文件） | `BubbleDrag.tsx` 仅保留指针坐标、命中区、过渡动画与 Haptics，方向/丢弃判定委托 Rust `classify` | 遵循 UI 与手势动画不跨 FFI |
| NSH 契约测试 | `nsh/workbench/BubblesFacadeContract.test.ts`、`src/appBubblesController.test.ts` | 已重写为基于原生 Crux `BubblesFacade` 的契约断言（非法转移不增 revision、手势方向可逆、Flutter 恢复、多实例编号、内存回收、岛手势防误关） | 待磁盘释放后用 `nsh 0.12.0` 复跑 |
| Flutter 兼容层 | `flutter/packages/venire_workspace_bubbles/lib/src/`（29 个文件） | `WorkspaceBubbleController` 通过 `RustBubbleEngineHandle`（FRB 2.13.0 `#[frb(sync)]`）消费 `venire_bubbles_core`，含 Dart 回退实现 `bubble_controller_fallback.dart` | 待核查 `cdylib` 产物路径与 Dart 单测 |

## 缺口与可派发任务清单（含源码依据）

1. **P0 · [磁盘/工具链阻塞] 统一 `nsh` CLI 版本并释放构建空间**
   - 依据：`build/nsh/nsh-latest/bin/nsh`（`0.11.1`）与 `nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`（`nsh-core = "0.12.0"`）错配；当前可用空间 `4.8Gi`（`< 5Gi`）。
   - 动作：待磁盘清理至安全水位并同步 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0` 后，统一复跑 `cargo test`（`core/venire_bubbles_core`、`venire-bubbles-nshm`）与 `nsh test`（`BubblesFacadeContract.test.ts`、`src/appBubblesController.test.ts`、`BubblesShowcase.test.tsx`）。
2. **P1 · [Flutter 兼容核查] `core/venire_bubbles_core` 的 `crate-type` 与 FRB 动态库加载**
   - 依据：`core/venire_bubbles_core/Cargo.toml:10` 仅声明 `crate-type = ["rlib"]`，而 `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart:64-106` 查找 `libvenire_bubbles_core.dylib`/`.so`/`.dll`。
   - 动作：确认 Flutter 侧是否已由独立 FRB wrapper crate 导出动态库，或需补充兼容说明与 Flutter 侧 `bubble_controller_test` 回归。
3. **P1 · [契约对齐] `BubbleEvent` / `BubbleView` 与 Flutter `WorkspaceBubbleController` 语义缺口**
   - 依据：`flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart` 暴露批量关闭（`dismissWorkspaces`、`dismissOtherWorkspaces`、`dismissWorkspacesBefore`、`dismissWorkspacesAfter`、`dismissDormantWorkspaces`、`dismissAllWorkspaces`）及 `consumeWakeupMessage()` / `lastWakeupMessage`、`updateWorkspaceMeta()`；而 `core/venire_state_core/src/domain/bubbles/mod.rs` 的 `BubbleEvent` 当前仅含单条 `DismissWorkspace` 与 `Clear`，`BubbleView` 未透传 `last_wakeup_message`。
   - 动作：评估是否按需补齐 `BubbleEvent` 批量关闭与唤醒提示透传，并在 `core/venire_state_core/src/domain/bubbles/tests.rs` 补单测。
4. **P2 · [热点拆分 · coordinator] `nsh/workbench/App.tsx` 行数治理**
   - 依据：`wc -l nsh/workbench/App.tsx` = **`711` 行**，超出 `AGENTS.md` `<= 600` 行上限。
   - 动作：由 `coordinator` 统筹拆出气泡挂载/壳层装配子模块。
5. **P2 · [解耦评估] `venire-bubbles-nshm/src/storage.rs` 对 `venire-ptilo-native` 的硬依赖**
   - 依据：`nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` 直接依赖 `venire-ptilo-native`，`src/storage.rs:7,40` 调用 `PtiloBackend::dispatch_json_sync`。
   - 动作：评估后续是否抽象为宿主注入的 RPC 端口，避免 Rossi/第三方复用时强制耦合 Ptilo native crate。
6. **P2 · [视觉/动效验收] `BubbleDrag.tsx` 退场缩放与双端四联图补证**
   - 依据：`venire.DESIGN:369-374` 规定 `dismissing` 为 `scale: 0.9, opacity: 0.72`；`BubbleDrag.tsx` 中 `hot` 为 `0.9/0.72`，`dismissing` 为 `0.6/0`。另 `parity_r242a_nsh45` 仅 `Light (isolated)` 达标 `>= 95%`。
   - 动作：待磁盘恢复后确认 `dismissing` 退场曲线，并重采桌面/移动端、深色/浅色同时间四联图与动效 keyframe filmstrip，全部达成 `Match(<=12) >= 95%` 后再标 `VERIFIED`。

## 涉及改动文件

- `nsh/migration/handoffs/20270101-1908_hel-to-coordinator_v29-r243m-hel-verify-nsh45.md`（仅新增本只读盘点交接文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 释放 `glow-air` 磁盘空间（当前 `4.8Gi`），并同步 `build/nsh/nsh-latest/bin/nsh`（`0.11.1` → `0.12.0`）。
- [ ] 由 `coordinator` 排期处理 `nsh/workbench/App.tsx`（`711` 行）拆分。
- [ ] 按上方 P1/P2 清单派发后续修复与同时间双端截图核验，补齐全部 AC #1-#3 证据后再将 `NSH-45` 标为 `VERIFIED`。
