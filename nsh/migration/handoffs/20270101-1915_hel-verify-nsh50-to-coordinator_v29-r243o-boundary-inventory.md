---
id: 20270101-1915_hel-verify-nsh50-to-coordinator_v29-r243o-boundary-inventory
from: hel-verify-nsh50
to: coordinator
task: NSH-50
marker: V29-R243O-HEL-VERIFY-NSH50
type: handoff
status: open
created: 2027-01-01 19:15 -08:00
---

## 摘要

完成 `NSH-50`（`[V29-R243O-HEL-VERIFY-NSH50]`）**只读静态盘点**：对照 Flutter 原版源码、现有截图基线、`backlog/docs/specs/` 与当前工作区源码，逐项核查 `ptilo-gesture`、`core/venire_plugin_host`、`venire-ptilo-native`、`venire-state-nshm` 及 NSH TSX 层现状、下沉边界、缺口与可派发任务清单。

- **只读与磁盘约束遵守**：未修改任何源码、未触碰共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。实测 `/System/Volumes/Data` 仅余 **`4.8Gi`（99% 已用，`<5Gi`）**，严格未执行 Cargo/nsh 构建、单测编译或截图采样。
- **核心结论**：**不标 `VERIFIED`**。纯 Rust 双核心（`ptilo-gesture` 与 `core/venire_plugin_host`）边界隔离清晰且零 Flutter/FRB 依赖；`r241b` 合入的 `PluginPermission` 缺省拒绝校验与启停状态机已在工作区干净落地。但仍存在 **3 项实质边界/集成缺口 + 1 项环境核验阻塞**（其中 P0 为 `models_and_store.ts` 保留完整平行 TS 手势匹配算法，直接违背 AC #1）。

## 环境与约束实测

- **任务卡核对**：`backlog/tasks/nsh-50 - 手势识别与插件宿主边界整理-ptilo-gesture-与-venire_plugin_host.md`
  - `id`: `NSH-50` | `status`: `To Do` | `priority`: `low` | `dependencies`: `[]` | `labels`: `rust-first`, `gesture`, `plugin-host`, `flutter-compat`, `p2`
  - AC #1：NSH 仅将采样轨迹数组提交至 `ptilo-gesture` 并消费识别命令结果，无 TSX 平行模板匹配逻辑。
  - AC #2：`venire_plugin_host` 梳理安装/启停/权限隔离契约，并保留 Flutter 现有宿主兼容。
- **磁盘空间**：`df -h / /Users/glow` → exit `0`
  - `/System/Volumes/Data`：`460Gi` 总量 / `427Gi` 已用 / **`4.8Gi` 可用（99%）**（较 `r243c` 的 `4.9Gi` 再下降 `0.1Gi`）→ 严格跳过 Cargo/nsh 构建与截图采样。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`
  - `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **Specs 核查**：根目录 OpenSpec 已按 `flutter-to-nsh-migration/SKILL.md` 迁移至 `backlog/docs/specs/`（13 份规格文件，无独立手势/插件宿主专篇 spec；相关契约以 `backend-contracts.md`、`module-integration.md`、`shared-data.md` 与 `NSH-50` 任务卡及既有交接 `r237u`/`r241b`/`r243c` 为准）。
- **相关路径 git 干净度**：`git status --short -- core/venire_plugin_host nsh/workbench/Nsh50GestureContract.test.ts nsh/packages/venire-ui/src/components/gesture nsh/workbench/src/flutter_parity/venire_gesture_commands nsh/workbench/ext/venire-ptilo-native nsh/workbench/ext/venire-state-nshm` → exit `0`（输出为空，全部干净）。
- **共享热点观测**：`wc -l nsh/workbench/App.tsx` → `711` 行（已超 `<= 600` 行规则；本轮只读未触碰，建议协调者另派专项切片治理）。

## 一、NSH 现状与 Rust / NSH 边界盘点

### 1.1 手势识别域（`ptilo-gesture` ↔ `venire_gesture_commands` ↔ NSH）

| 模块 / 文件 | 层级归属 | 本轮源码静态核查现状 | 边界结论 |
| --- | --- | --- | --- |
| `vendor/ptilo/rust/crates/ptilo-gesture/src/{lib,builtin,direction,protractor,recognizer,registry,types}.rs` | **纯 Rust 核心** | `builtin.rs` L8-21 导出 14 个规范 `gesture.*` 内置模板 ID（`gesture.circle_cw`、`circle_ccw`、`chevron_right`、`chevron_left`、`caret_up`、`v_down`、`check`、`swipe_left`、`swipe_right`、`swipe_up`、`swipe_down`、`l_down_right`、`l_up_right`、`z_shape`）。零 Flutter/FRB 依赖。 | 权威识别与配置核心，保持不变 |
| `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` | **UI 适配层** | `K_PTILO_GESTURE_ACTION_DEFS` 暴露 8 个 `ptilo.*` 动作；`defaultPtiloGestureEngineConfig()` 8 个默认绑定全部对齐规范 `gesture.*` 前缀；`normalizeCanonicalGestureId` 补齐旧前缀且保留 `custom.*`；`computePtiloGestureActiveScopes` 保持 `reader > detail > global` 优先级；`dispatchPtiloGestureAction` 仅做动作分发。使用 `useVenireExpressiveTheme()` + `VenireGlyph`，**无平行识别算法**。 | **合规** |
| `nsh/packages/venire-ui/src/components/gesture/ptilo_gesture_commands.tsx` | **UI 绘制层** | 仅 HUD 胶囊与命令触发按钮绘制壳，无识别算法。 | **合规** |
| `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts` | **越界风险（TS）** | L33-285 仍保留完整平行 TS 手势匹配算法：`computeGesturePathLength`、`computeGestureCentroid`、`computeGestureIndicativeAngle`、`rotateGesturePointsBy`、`scaleGesturePointsToSquare`、`translateGesturePointsToOrigin`、`resampleGesturePoints`、`normalizeGestureStroke`、`computeGestureClosureRatio`、`computeGestureDirectionChain`、`computeGestureCosineSimilarity`、`matchGestureStroke`。对 `nsh/workbench/src`、`nsh/packages/venire-ui/src` 与 `nsh/workbench/*.{ts,tsx}` 执行 `grep` 后，仅命中文自身定义与内部调用（**零外部引用**）。 | **P0 违背 AC #1（待清理/替换）** |
| `nsh/workbench/src/flutter_parity/venire_gesture_commands/gesture_widgets.tsx` | **UI 画板 / 设置壳** | 保留 Flutter 对齐的绘制/录制/设置 UI，调用 store 抽象，组件内无识别算法；但尚未接入正式 Rust `PtiloGestureFacade`。 | **UI 合规，待接 Rust RPC 后端** |
| `nsh/workbench/ext/venire-ptilo-native/` | **NSH Native 桥** | `Cargo.toml` 仅依赖 `venire_source_core`、`venire_timeline_core`、`venire_state_core`、`venire-breeze-native`；**未引入 `ptilo-gesture` 或 `venire_plugin_host`**。`src/` 现有 `artwork_drag.rs`、`download_center.rs`、`facades.rs`、`prisma_facade.rs`、`rpc_cache.rs`、`timeline_facade.rs`、`translation.rs`，无 `gesture_facade.rs`。 | **P1 缺口（待接线）** |
| `nsh/workbench/ext/venire-state-nshm/src/{detail_gesture,titlebar_gesture}.rs` | **Crux 独立领域** | `Cargo.toml` 仅依赖 `venire_state_core`，未引入 `ptilo-gesture`。`detail_gesture.rs` 与 `titlebar_gesture.rs` 各自桥接 `venire_state_core::domain::{detail_gesture,titlebar_gesture}`。 | **边界清晰（与全局手势命令无耦合）** |
| `flutter/packages/venire_gesture_commands/lib/src/` | **老版 Flutter 参考** | `gesture_backend.dart`、`gesture_command_host.dart`、`gesture_command_store.dart`、`gesture_models.dart`、`gesture_recorder_pad.dart`、`gesture_settings_pane.dart`（2026-12-08..13 未变）。 | **只读保留，维持兼容** |

### 1.2 插件宿主域（`core/venire_plugin_host` ↔ Flutter `VenireQjsPluginHost`）

- **`Cargo.toml`**：`edition = "2021"`、`rust-version = "1.88"`、`build = false`（Go Hub 暂停，`mobile-go-hub` 为空操作 feature）；依赖仅 `rutis = "=0.25.2"`、`serde`、`serde_json`、`tokio`、`tokio-util`；**零 Flutter/FRB 依赖**。
- **`src/contract.rs`**：
  - `PROTOCOL_VERSION = 1`、`MAX_FRAME_BYTES = 1 MiB`、`valid_name()`（1..=128 ASCII `[A-Za-z0-9._-]` 且首字符字母/数字）。
  - `RuntimeKind::{Rust, Go}`、`PluginPermission::{Network, FilesystemRead, FilesystemWrite}`（`BTreeSet`）。
  - `PluginManifest::check_permission` / `check_permissions`（L171-190）：缺省拒绝权限校验。
  - `FailureCategory` 共 **20 类**（含 `PermissionDenied`、`PluginDisabled`），与 `nsh/workbench/Nsh50GestureContract.test.ts`（L60-81）完全一致。
- **`src/host.rs`**：
  - 注册与依赖拓扑：`register_plugin`、`check_dependency_cycle`、`collect_dependency_order`、`unregister_plugin`、`shutdown`。
  - 显式启停状态机：`RegistrationStatus::Disabled`、`is_plugin_enabled`、`set_plugin_enabled(id, bool)`（禁用时置 `Disabled` 并 `dispose()` fiber，保留 `manifest` 与 `capabilities` 占位防止能力被抢占；重启用时重建 fiber 恢复 `Waiting`/`Active`）。
  - 权限校验入口：`invoke()`（L266-273）以空权限切片 `&[]` 委托 `invoke_with_permissions(request, required_permissions, cancellation)`（L276-349），依次校验关闭态、帧合法性、插件存在、`enabled`、`capabilities` ACL、`manifest.check_permissions(required_permissions)` 与错误态。
- **`src/driver.rs` 权限边界缺口**：
  - `NativePlugin::invoke(request, cancellation)`（L17-24）与 `PluginRuntimeDriver::invoke(request, cancellation)`（L29-33）均**未接收 `manifest.permissions` 或权限能力策略对象**。
  - 当调用方走 `PluginHost::invoke()` 而非 `invoke_with_permissions()` 时，默认传入 `&[]`，不会拦截任何 `PluginPermission`；后续若接入真实插件需补齐「Capability → required_permissions」注册表绑定或在 Driver/宿主回调层强制传递并校验权限。

### 1.3 既有契约测试与截图基线现状（本轮未重跑）

- **契约测试**：`nsh/workbench/Nsh50GestureContract.test.ts`（7 个用例，覆盖 8 个 `ptilo.*` 动作、14 个 `gesture.*` 规范前缀、`normalizeCanonicalGestureId`、作用域优先级、动作分发、`venire_plugin_host` 20 类 `FailureCategory` 与 `valid_name()`）。本轮未重跑。
- **截图基线（文件存在性已核实，本轮未重采、未计算新 MAE/Match）**：
  - Flutter 桌面基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png`（`296K`，Dec 27 17:36）
  - Flutter 移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png`（`118K`，Dec 27 17:44）
  - 既有四联对照图（`nsh94_r239b`）：
    - `nsh/migration/screenshots/nsh94_r239b/parity/desktop_settings_gesture_4panel.png`（`1.4M`，Jan 2 02:44）
    - `nsh/migration/screenshots/nsh94_r239b/parity/mobile_settings_gesture_4panel.png`（`842K`，Jan 2 02:44）
  - 既有最新四联对照图（`nsh94_r242b`，较 `r243c` 新增核查发现）：
    - `nsh/migration/screenshots/nsh94_r242b/parity_r242b/desktop_settings_gesture_4panel.png`（`1.4M`，Jan 2 09:25）
    - `nsh/migration/screenshots/nsh94_r242b/parity_r242b/mobile_settings_gesture_4panel.png`（`828K`，Jan 2 09:25）

## 二、可派发任务清单（按优先级与源码依据）

| 优先级 | 任务项 | 目标文件 / 模块 | 源码依据与验收要求 |
| --- | --- | --- | --- |
| **P0** | 清除 TS 平行手势匹配算法（达成 AC #1） | `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts`（L33-285） | 已确认零外部引用；移除 `matchGestureStroke`、`computeGestureDirectionChain`、`computeGestureCosineSimilarity`、`resampleGesturePoints` 等平行匹配函数，仅保留 DTO/偏好/Store 壳与 Rust RPC 协议适配。 |
| **P1** | 在 `venire-ptilo-native` 接入 `PtiloGestureFacade` | `nsh/workbench/ext/venire-ptilo-native/`（`Cargo.toml` + 新增 `src/gesture_facade.rs` + `src/facades.rs`） | 引入 `vendor/ptilo/rust/crates/ptilo-gesture`，暴露 `gesture.templates`、`gesture.config.get`、`gesture.config.set`、`gesture.preview`、`gesture.recognize` 最小 RPC，并对接 `gesture_widgets.tsx`。 |
| **P1** | `venire_plugin_host` 权限策略绑定至 Capability / Driver | `core/venire_plugin_host/src/{contract.rs,host.rs,driver.rs}` | 建立 capability → `required_permissions` 映射，消除调用 `invoke()` 默认传 `&[]` 绕过权限校验的漏洞，并在 Driver/回调层确保缺省拒绝；保持 Flutter `qjs_plugin_host.dart` 双轨零破坏兼容。 |
| **P2** | 清理磁盘与离线工具链阻塞并完成 `NSH-50` 实测验收 | 宿主环境（磁盘需 `>5Gi`、补齐 `nsh 0.12.0` + `ort-sys` 离线缓存） | 恢复构建后跑通 `cargo test`（`venire_plugin_host` + `ptilo-gesture`）、`/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` 与 `compare_parity.py` 桌面/移动四联图实测 MAE/Match(`<=12`)。 |
| **P3** | `App.tsx` 行数治理（共享热点提示，非本卡阻塞） | `nsh/workbench/App.tsx` | 实测 `711` 行（超 `<= 600` 行规则），建议由协调者另派专项切片拆分。 |

## 涉及改动文件

- 新增（只追加独立交接文件）：`nsh/migration/handoffs/20270101-1915_hel-verify-nsh50-to-coordinator_v29-r243o-boundary-inventory.md`
- 未修改任何源码、配置、backlog 或共享热点文件；未执行构建/截图采样。
