---
id: 20270102-1031_hel-verify-nsh50-to-coordinator_v29-r243c-boundary-inventory
from: hel-verify-nsh50
to: coordinator
task: NSH-50
marker: V29-R243C-HEL-VERIFY-NSH50
type: handoff
status: open
created: 2027-01-02 10:31
---

## 摘要

完成 `NSH-50`（`[V29-R243C-HEL-VERIFY-NSH50]`）**只读静态盘点**：对照 Flutter 原版源码、现有截图与工作区最新代码，逐项核查 `ptilo-gesture`、`core/venire_plugin_host`、`venire-state-nshm`、`venire-ptilo-native` 及 NSH TSX 层现状、下沉边界、缺口与可派发任务清单。

- **只读与磁盘约束遵守**：未修改任何源码、未触碰共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。`df -h` 实测 `/System/Volumes/Data` 仅余 **`4.9Gi`（99% 已用，`<5Gi`）**，严格未执行 Cargo/nsh 构建或截图采样。
- **核心结论**：**不标 `VERIFIED`**。纯 Rust 双核心（`ptilo-gesture` 与 `core/venire_plugin_host`）均已完成边界隔离且零 Flutter/FRB 依赖；`r241b` 新增的权限校验与启停状态机已在工作区合入（`git status` 干净），但仍存在 4 项明确边界/集成缺口（其中 1 项为 P0 Rust-First 越界风险：`models_and_store.ts` 保留完整平行 TS 手势匹配算法）。

## 环境与约束实测

- **任务卡核对**：`backlog/tasks/nsh-50 - 手势识别与插件宿主边界整理-ptilo-gesture-与-venire_plugin_host.md`
  - `id`: `NSH-50` | `status`: `To Do` | `priority`: `low` | `dependencies`: `[]` | `labels`: `rust-first`, `gesture`, `plugin-host`, `flutter-compat`, `p2`
  - AC #1：NSH 仅将采样轨迹数组提交至 `ptilo-gesture` 并消费识别命令结果，无 TSX 平行模板匹配逻辑。
  - AC #2：`venire_plugin_host` 梳理安装/启停/权限隔离契约，并保留 Flutter 现有宿主兼容。
- **磁盘空间**：`df -h / /Users/glow/Base/Code/Freya/Venire` → exit `0`
  - `/System/Volumes/Data`：`460Gi` 总量 / `427Gi` 已用 / **`4.9Gi` 可用（99%）** → 按本轮约束跳过 Cargo/nsh 构建与截图采样。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`
  - `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **OpenSpec 核查**：`/Users/glow/Base/Code/Freya/Venire/openspec/` 与 `/Users/glow/Base/Code/Freya/Venire/vendor/ptilo/openspec/` 均不存在（`NO_ROOT_OPENSPEC` / `NO_PTILO_OPENSPEC`）。本盘点以最新源码、backlog 任务卡与既有交接（`r49` / `r237u` / `r241b`）为准。
- **工作区干净度**：`git status --short -- core/venire_plugin_host nsh/workbench/Nsh50GestureContract.test.ts nsh/packages/venire-ui/src/components/gesture nsh/workbench/src/flutter_parity/venire_gesture_commands` → exit `0`（输出为空，已干净）。
- **共享热点观测**：`wc -l nsh/workbench/App.tsx` → `711` 行（已超过 `<= 600` 行规则，本轮只读未触碰，仅提示后续协调治理）。

## 一、NSH 现状与 Rust/NSH 边界盘点

### 1.1 手势识别域（`ptilo-gesture` ↔ `venire_gesture_commands` ↔ NSH）

| 模块 / 文件 | 层级归属 | 静态核查现状 | 边界结论 |
| --- | --- | --- | --- |
| `vendor/ptilo/rust/crates/ptilo-gesture/src/{lib,builtin,direction,protractor,recognizer,registry,types}.rs` | **纯 Rust 核心** | 导出 14 个 `gesture.*` 规范内置模板 ID（`builtin.rs:8-21`）、`DirectionChainExtractor`、`ProtractorMath`、`HybridGestureRecognizer`、`GestureCommandEngine`；含 `3` 个单测（`lib.rs`）。零 Flutter/FRB 依赖。 | 权威识别与配置核心，保持不变 |
| `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` | **UI 适配层** | 8 个 `ptilo.*` 动作与 8 个默认绑定均已使用规范 `gesture.*` 前缀（L98-112）；提供 `normalizeCanonicalGestureId`（L86-93，保留 `custom.*`）、`computePtiloGestureActiveScopes`（L114-122）与 `dispatchPtiloGestureAction`（L144-206）；已收敛至 `useVenireExpressiveTheme()` + `VenireGlyph`；**无平行识别算法**。 | **合规** |
| `nsh/packages/venire-ui/src/components/gesture/ptilo_gesture_commands.tsx` | **UI 绘制层** | 仅 HUD 胶囊与命令触发按钮壳，使用 `nsh-m3` `Icon` + `useVenireExpressiveTheme()`，保留 `Tree_PtiloGestureCommandLayer_build` 兼容导出；**无识别逻辑**。 | **合规** |
| `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts` | **越界风险（TS）** | L33-285 仍保留完整平行 TS 手势匹配实现：`computeGesturePathLength`、`computeGestureCentroid`、`computeGestureIndicativeAngle`、`rotateGesturePointsBy`、`scaleGesturePointsToSquare`、`translateGesturePointsToOrigin`、`resampleGesturePoints`、`normalizeGestureStroke`、`computeGestureClosureRatio`、`computeGestureDirectionChain`、`computeGestureCosineSimilarity`、`matchGestureStroke`。全局 `grep` 未见 `nsh/workbench/src` 或 `nsh/packages/venire-ui/src` 的外部引用。 | **P0 违背 AC #1（待清理/替换）** |
| `nsh/workbench/src/flutter_parity/venire_gesture_commands/gesture_widgets.tsx` | **UI 画板/设置壳** | 实现 `VenireGestureTrailPainter`、`VenireGestureCommandHost`（触控/右键采样、防抖 `TOUCH_SLOP=18`、`HOST_MIN_SAMPLE_DIST=4.0`、递增 `previewGeneration` 丢弃过期预览）、`VenireGestureRecorderPad`（`PAD_MIN_SAMPLE_DIST=3.0`）、`VenireGestureSettingsPane`（开关/预设/测试录制/重绑/JSON 导入导出）。调用 `props.store.previewStroke` 与 `recognizeAndDispatch`，组件内无识别算法。 | **UI 合规，待接 Rust RPC 后端** |
| `nsh/workbench/ext/venire-ptilo-native/` | **NSH Native 桥** | 现有模块：`artwork_drag.rs`、`download_center.rs`、`facades.rs`、`prisma_facade.rs`、`rpc_cache.rs`、`timeline_facade.rs`、`translation.rs`。`Cargo.toml` **未引入 `ptilo-gesture` 或 `venire_plugin_host`**，尚无 `PtiloGestureFacade`。 | **P1 缺口（待接线）** |
| `nsh/workbench/ext/venire-state-nshm/src/{detail_gesture,titlebar_gesture}.rs` | **Crux 独立领域** | 分别桥接 `venire_state_core::domain::detail_gesture`（详情/移动端 sheet 拖拽翻转/进入阅读器会话隔离）与 `titlebar_gesture`（多窗口标题栏双击去重隔离）。`Cargo.toml` 未依赖 `ptilo-gesture`。 | **边界清晰（与全局手势命令无关）** |
| `flutter/packages/venire_gesture_commands/` | **老版 Flutter 参考** | `gesture_backend.dart`、`gesture_command_host.dart`、`gesture_command_store.dart`、`gesture_models.dart`、`gesture_recorder_pad.dart`、`gesture_settings_pane.dart` 与 `test/venire_gesture_commands_test.dart`。 | **只读保留，维持兼容** |

### 1.2 插件宿主域（`core/venire_plugin_host` ↔ Flutter `VenireQjsPluginHost`）

- **`Cargo.toml`**：`edition = "2021"`、`rust-version = "1.88"`、`build = false`（Go Hub 已暂停，`mobile-go-hub` 保留为空操作特性）；仅依赖 `rutis = "=0.25.2"`、`serde`、`serde_json`、`tokio`、`tokio-util`；**零 Flutter/FRB 依赖**；含 `14` 个测试（`src/tests.rs`）。
- **`src/contract.rs`**：
  - `PROTOCOL_VERSION = 1`、`MAX_FRAME_BYTES = 1 MiB`、`valid_name()` 校验（1..=128 ASCII `[A-Za-z0-9._-]` 且首字符字母/数字）。
  - `RuntimeKind::{Rust, Go}`、`PluginPermission::{Network, FilesystemRead, FilesystemWrite}`（有序 `BTreeSet`）。
  - `PluginManifest::check_permission` / `check_permissions`（L171-190）：缺省拒绝运行时权限校验。
  - `FailureCategory` 共 **20 类**（已包含 `PermissionDenied` 与 `PluginDisabled`），与 `nsh/workbench/Nsh50GestureContract.test.ts`（L60-81）一致。
- **`src/host.rs`**：
  - 安装/注册：`register_plugin(manifest)` 含 manifest 校验、重复 ID/能力检查、DFS 依赖环检测、Rutis fiber 挂载。
  - 显式启停：`is_plugin_enabled(id)`（L137）与 `set_plugin_enabled(id, bool)`（L142-199）：禁用时置为 `RegistrationStatus::Disabled`、排空并销毁 fiber，保留 `manifest` 与能力占位避免被抢占；重启用时重建 fiber 恢复。
  - 权限与调用：`invoke()`（L266-273）以空权限切片 `&[]` 委托 `invoke_with_permissions(request, required_permissions, cancellation)`（L276-349）；依次校验关闭态、帧合法性、插件存在、`enabled`、`capabilities` ACL、`manifest.check_permissions(required_permissions)` 与错误态。
  - 卸载/关闭：`unregister_plugin(id)` 与按依赖拓扑逆序销毁的 `shutdown()`。
- **`src/driver.rs` 边界缺口核查**：
  - `NativePlugin::invoke(request, cancellation)`（L17-24）与 `RustNativeDriver` / `GoHubDriver` **未接收 `manifest.permissions` 或执行宿主侧 I/O 能力拦截**。当前权限拦截仅依赖**调用方主动传入 `required_permissions` 给 `PluginHost::invoke_with_permissions`**；若调用方直接走 `invoke()`，默认传 `&[]` 不拦截任何权限。
- **Flutter 老版兼容边界**：
  - `flutter/packages/venire_source_contracts/lib/src/qjs_plugin_host.dart`（QuickJS 站点脚本宿主）保持原样，与纯 Rust `core/venire_plugin_host` 双轨隔离，零破坏兼容。

### 1.3 既有契约测试与截图基线现状（未在本轮重跑）

- **契约测试文件**：`nsh/workbench/Nsh50GestureContract.test.ts`（7 个用例，覆盖 8 个 `ptilo.*` 动作、14 个规范 `gesture.*` 前缀、`normalizeCanonicalGestureId`、作用域优先级、动作分发、`venire_plugin_host` 20 类错误码与命名规则）。
  - 前次记录（`r241b`）：`core/venire_plugin_host` 单测 `13 passed`、`ptilo-gesture` 单测 `3 passed`；而 `nsh test --target macos --offline` 因 `nsh 0.11.1` 与 `nsh-m3` 需要 `nsh 0.12.0` 不匹配，且 `nsh 0.12.0` 离线链接 `ort-sys` 缺少 `_OrtGetApiBase` 而阻塞。
- **既有截图文件（已确认存在，本轮未重采、未计算新 MAE/Match）**：
  - Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png`（`296K`，2026-12-27 17:36）
  - Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png`（`118K`，2026-12-27 17:44）
  - 既有四联对照图（`nsh94_r239b`）：
    - `nsh/migration/screenshots/nsh94_r239b/parity/desktop_settings_gesture_4panel.png`（`1.4M`，2027-01-02 02:44）
    - `nsh/migration/screenshots/nsh94_r239b/parity/mobile_settings_gesture_4panel.png`（`842K`，2027-01-02 02:44）

## 二、可派发任务清单（按优先级与源码依据）

| 优先级 | 任务项 | 目标文件 / 模块 | 源码依据与验收要求 |
| --- | --- | --- | --- |
| **P0** | 清除 TS 平行手势匹配算法（达成 AC #1） | `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts`（L33-285） | 移除 `matchGestureStroke`、`computeGestureDirectionChain`、`computeGestureCosineSimilarity`、`resampleGesturePoints` 等平行匹配函数；确认无外部引用后仅保留纯 DTO/偏好/Store 壳与 Rust RPC 协议适配。 |
| **P1** | 接入 `PtiloGestureFacade` 正式原生桥 | `nsh/workbench/ext/venire-ptilo-native/`（`Cargo.toml` + 新增 `gesture_facade.rs` + `facades.rs`） | 引入 `vendor/ptilo/rust/crates/ptilo-gesture`，暴露 `gesture.templates`、`gesture.config.get`、`gesture.config.set`、`gesture.preview`、`gesture.recognize` 最小契约，并对接 `VenireGestureCommandHost` / `VenireGestureRecorderPad` / `VenireGestureSettingsPane`。 |
| **P1** | `venire_plugin_host` 权限策略绑定至 Capability / Driver | `core/venire_plugin_host/src/{host.rs,driver.rs,contract.rs}` | 为已注册能力声明 `required_permissions` 映射（避免调用方走 `invoke()` 时默认传 `&[]` 绕过权限检查），并确保后续外部插件宿主回调按 `manifest.permissions` 强制缺省拒绝；保持 `qjs_plugin_host.dart` 老版 Flutter 零破坏。 |
| **P2** | 清理 `NSH-50` 构建与截图核验阻塞 | 宿主环境 / `nsh 0.12.0` + `ort-sys` + 磁盘空间（需 `>5Gi`） | 释放磁盘并补齐 `ort-sys` 离线缓存后，重跑 `cargo test`（`venire_plugin_host` + `ptilo-gesture`）、`/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` 与 `compare_parity.py` 桌面/移动四联图实测 MAE/Match(`<=12`)。 |
| **P3** | `App.tsx` 行数治理（非本卡阻塞，共享热点提示） | `nsh/workbench/App.tsx` | 当前 `711` 行（超 `<= 600` 约束），建议由协调者另派专项切片拆分，避免并行冲突。 |

## 涉及改动文件

- 新增（只追加独立交接文件）：`nsh/migration/handoffs/20270102-1031_hel-verify-nsh50-to-coordinator_v29-r243c-boundary-inventory.md`
- 未修改任何源码、配置、backlog 或共享热点文件。
