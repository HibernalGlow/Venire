---
id: 20261228-r49_nsh50-gesture-plugin-boundary
from: worker-r49
to: coordinator
task: NSH-50
type: handoff
status: open
created: 2026-12-28 02:23
---

## 摘要

已完成 `NSH-50`（手势识别与插件宿主边界整理：`ptilo-gesture` + `venire_plugin_host` 权限隔离）的**只读源码审计与边界契约梳理**。确认 NSH TSX 侧无任何平行手势匹配算法，`ptilo-gesture` 与 `core/venire_plugin_host` 均为纯 Rust（零 Flutter/FRB 依赖）；同时识别出 3 项关键对齐缺口（`gesture.` ID 前缀不一致、`PluginPermission` 目前为声明式元数据尚未在 `host.rs` 运行时强制拦截、以及 NSH 侧缺少真实轨迹录制画板与 `enable`/`disable` 插件态契约）。全流程未修改 `flutter/`、`vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`，未执行 `git commit`。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-50 - 手势识别与插件宿主边界整理-ptilo-gesture-与-venire_plugin_host.md`（status: `To Do`，priority: `low`，dependencies: `[]`，labels: `rust-first`, `gesture`, `plugin-host`, `flutter-compat`, `p2`）。
- **源码基线核对**：
  - `git -C vendor/ptilo log -1 --format="%ci %h %d %s"` → exit `0`：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`
  - `git log -1 --format="%ci %h %s" -- core/venire_plugin_host flutter/packages/venire_gesture_commands` → exit `0`：`2026-12-15 13:21:53 +0800 52bec82e feat(plugin-host): 落地 Rust 插件宿主与单 Go Hub 并补充移动端验证脚本`
- **本地运行器（Zeron CLI）**：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Data dir `/Users/glow/.zeron`，mode `synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）。
- **Rust 单测执行阻塞（诚实回报，未标 VERIFIED）**：
  - `cargo test --manifest-path core/venire_plugin_host/Cargo.toml`（含 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 及 `PATH="/Users/glow/.cargo/bin:$PATH"`）→ exit `127`（`/bin/sh: cargo: command not found`；沙盒内探测 `/Users/glow/.cargo/bin` 与 `/Users/glow/.rustup` 返回 `Operation not permitted`）。
  - `cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture` → exit `127`（同上原因）。
  - 静态核对到现有测试覆盖：`core/venire_plugin_host/src/tests.rs` 含 12 个测试函数（`manifest_and_frame_round_trip_and_reject_invalid_input`、`rust_plugin_registers_invokes_and_cleans_up`、`dependency_waits_for_registered_service_then_becomes_active`、`dependent_plugin_restarts_after_its_provider_is_replaced`、`failed_startup_is_reported_and_rolled_back`、`cancellation_reaches_an_in_flight_rust_call`、`shutdown_cleans_plugins_in_reverse_registration_order`、`suspended_go_hub_does_not_register_a_plugin`、`one_go_hub_runs_two_plugin_adapters_with_dependency_and_shutdown`、`wire_contract_rejects_bad_identities_and_round_trips_permissions_errors_and_null`、`dropped_call_drains_before_unload_and_does_not_reserve_its_id_after_restart`、`bad_manifest_and_failed_start_leave_unrelated_plugins_available`）；`ptilo-gesture/src/lib.rs` 含 3 个测试（`shared_parity_fixtures_match_kotlin_baseline`、`rejects_open_half_arc_for_closed_circle`、`supports_custom_templates_scope_overrides_and_json_round_trip`）。
- **Flutter 基线截图核查**（已存在并完成人工审阅，未生成 NSH 对比四联图）：
  - 桌面端：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png`（`1920×1209`，`303,515` bytes，2026-12-27 17:36）
  - 移动端：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png`（`120,603` bytes，2026-12-27 17:44）
  - 4-Panel Parity / MAE / `Match(<=12px)`：`N/A`（本轮为纯边界审计与契约梳理，未改动 TSX/Rust 代码、未运行 NSH 截图 harness，故不标记 `VERIFIED`）。

## 一、手势系统边界：`flutter/packages/venire_gesture_commands` × `ptilo-gesture` × NSH

### 1.1 职责矩阵（严禁 NSH TSX 平行实现识别算法）

| 能力域 | 归属层 | 权威源码位置 | 现状核查 |
| --- | --- | --- | --- |
| 指针/触控笔轨迹采样（down/move/up/cancel、去抖阈值 3–4px） | **UI 层（NSH TSX / Flutter）** | Flutter: `gesture_command_host.dart`、`gesture_recorder_pad.dart` | NSH 侧待补真实 Canvas 轨迹采集组件（复用 `nsh-m3@0.3.3`） |
| 触发方式互斥（右键拖拽 / Alt+左键拖拽 / 触屏长按 220ms） | **UI 层（NSH TSX / Flutter）** | Flutter: `VenireGestureCommandHost._resolveTriggerMode` | NSH 仅在设置预览舞台保存字符串偏好（`rightClick`/`edgeSwipe`/`longPress`） |
| 实时轨迹发光画笔与预览 HUD 胶囊 | **UI 层（NSH TSX / Flutter）** | Flutter: `VenireGestureTrailPainter`、`_DefaultGestureHud`；NSH: `PtiloGestureCommandsAdapter.tsx`、`ptilo_gesture_commands.gen.tsx` | **无平行识别逻辑**；NSH 已具备 HUD 胶囊壳与 `dispatchPtiloGestureAction` |
| 手势模板定义（14 内置 + 自定义） | **Rust Core (`ptilo-gesture`)** | `vendor/ptilo/rust/crates/ptilo-gesture/src/builtin.rs`、`types.rs` | 纯 Rust（仅依赖 `serde`/`serde_json`，无 FRB） |
| 双通道识别（方向链 + Protractor + 闭合约束） | **Rust Core (`ptilo-gesture`)** | `direction.rs`、`protractor.rs`、`recognizer.rs`（`HybridGestureRecognizer`） | 默认阈值：`min_score_threshold=0.78`、`min_path_length=48.0`、`min_points=5`、`closed_loop_max_ratio=0.32`、`open_stroke_min_ratio=0.20`、`direction_chain_boost=0.06` |
| 作用域匹配、命令绑定、配置 JSON 导入导出 | **Rust Core (`ptilo-gesture`)** | `registry.rs`（`GestureCommandEngine`） | `preview()` / `recognize_and_resolve()` 返回 `Executed | UnboundGesture | NotRecognized`；偏好持久化经后端接口（Flutter 经 `VenireGestureBackend`） |
| 业务动作分发（8 个 Ptilo 动作） | **宿主应用适配层** | `PtiloGestureCommandsAdapter.tsx`（`dispatchPtiloGestureAction`） | 通过 `actionId` 回调宿主路由/收藏/留存，不耦合识别实现 |

### 1.2 建议的 NSH ↔ Rust 最小 RPC 契约

与 `PtiloGestureCommandsAdapter.tsx` 注释及 `VenireGestureBackend`（`gesture_backend.dart`）保持 1:1：

1. `gesture.templates` → 返回 `GestureTemplate[]`（14 内置 + 自定义模板）。
2. `gesture.config.get` / `gesture.config.set` → 读写 `GestureEngineConfig`（`formatVersion`、`minScoreThreshold`、`customTemplates`、`bindings`）及前端偏好（`enabled`、`showLiveHud`、`activationPreset`）。
3. `gesture.preview` → 入参 `{ points: { x, y, timestampMs }[], activeScopes: string[] }`，出参 `{ recognition: GestureRecognitionResult, binding?: GestureCommandBinding }`（绘制中节流调用，前端用递增 `previewGeneration` 丢弃过期响应）。
4. `gesture.recognize` → 抬笔后调用，返回 `GestureDispatchResult`（`executed` / `unbound_gesture` / `not_recognized`）。

### 1.3 审计发现的对齐缺口

- **P0 — `gestureId` 前缀不一致**：`nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` 的 `defaultPtiloGestureEngineConfig()` 使用无前缀 ID（`"circle_cw"`、`"chevron_right"`、`"v_down"`、`"swipe_left"`、`"circle_ccw"`、`"check"`、`"l_down_right"`、`"z_shape"`），而 `ptilo-gesture/src/builtin.rs` 权威常量带 `gesture.` 前缀（`"gesture.circle_cw"` 等）。接入真实 Rust RPC 前必须统一为 `ptilo-gesture` 前缀或由后端规范化。
- **P1 — 缺少真实轨迹画板与绑定列表 TSX**：`PtiloSettingsGestureCommandsLiveStage`（`PtiloSettingsDynamicStagesPart2.tsx`）目前为静态贝塞尔预览舞台；`ptilo_settings_panes_system.tsx` 仅为开关与重绑对话框壳。后续应补充复用 `nsh-m3@0.3.3` 的 `VenireGestureRecorderPad`（仅采样上报轨迹，零匹配代码）。
- **P2 — 跨模块主题耦合**：`PtiloGestureCommandsAdapter.tsx` 当前引用 `../downloads/DownloadGlyph` 与 `../downloads/ptilo_download_models`，建议后续收敛至 `useVenireExpressiveTheme()` 与通用 `VenireGlyph` / `nsh-m3` `Icon`。

## 二、插件宿主边界：`core/venire_plugin_host` × Flutter 兼容层

### 2.1 `core/venire_plugin_host` 契约盘点（纯 Rust）

- **依赖基线**：`rutis = "=0.25.2"`、`serde`、`serde_json`、`tokio`、`tokio-util`；**零 Flutter/FRB 依赖**。`Cargo.toml` 设置 `build = false`，Go Hub 当前暂停（`mobile-go-hub` 保留为空操作特性以兼容既有构建脚本）。
- **协议与校验（`contract.rs`）**：
  - `PROTOCOL_VERSION = 1`，单帧上限 `MAX_FRAME_BYTES = 1 MiB`；
  - `PluginId` / `Capability` 限制 `1..=128` ASCII `[A-Za-z0-9._-]` 且首字符为字母或数字；
  - `RuntimeKind::{Rust, Go}`；
  - `PluginPermission::{Network, FilesystemRead, FilesystemWrite}`（有序 `BTreeSet`）；
  - `ResponseFrame` 严格保证 `result` 与 `error` 互斥（显式 JSON `null` 为合法成功值），错误须匹配 `plugin_id` 与 `request_id` 且不得携带 `events`；
  - `FailureCategory` 覆盖 18 类结构化错误。
- **生命周期与隔离（`host.rs` + `driver.rs`）**：
  - **安装/注册**：`PluginHost::register_plugin(manifest)` 依次执行 manifest 校验、关闭态拒接、重复 `plugin_id` 与全局重复 `capability` 检查、DFS 依赖环检测，再挂载至 `rutis::Ctx` fiber；
  - **激活与依赖**：`wait_for_plugin(id)` 按拓扑序等待所有依赖达到 `RegistrationStatus::Active`；上游提供方替换时下游 fiber 自动重启；
  - **调用与隔离**：`invoke(request, cancellation)` 执行能力 ACL 校验（未在 `manifest.capabilities` 声明即返回 `UnknownCapability`）、持有 `calls: AsyncRwLock<()>` 读锁以保证卸载前排空在途请求、`tokio::spawn` 隔离 Rust 插件 panic（映射为 `PluginPanic`）、子 `CancellationToken` 传播取消并拒绝重复活跃 `request_id`；
  - **卸载与关闭**：`unregister_plugin(id)` 移除注册并 `dispose` 对应 fiber（等待写锁排空后调用 `stop`）；`shutdown()` 按依赖拓扑逆序销毁全部插件。

### 2.2 与老版 Flutter 插件宿主的兼容边界

- Flutter 侧现有 `flutter/packages/venire_source_contracts/lib/src/qjs_plugin_host.dart`（`VenireQjsPluginHost` / `VenireQjsPluginUpdateHost` / `VenireQjsSitePluginRegistry`）负责 QuickJS 站点脚本（CommonJS bundle、内置基线 + 外部覆盖分层、单飞加载与 generation 失效），由 `module_rossi` 的 `rquickjs` 运行时承接。
- **双轨兼容策略**：
  1. `core/venire_plugin_host` 面向**原生 Rust 插件**（及预留 Go Hub），不经由 Flutter Controller，供 NSH 与 Rust Core 直接调用；
  2. `VenireQjsPluginHost` 原样保留于 `flutter/packages/venire_source_contracts/` 与 `module_rossi/`，确保老版 Flutter 图站/创作者插件零破坏运行；
  3. 后续如需将站点 JS 插件统一收口，可通过 `venire_plugin_host` 注册一个 `qjs-bridge` 原生插件适配器对外暴露能力，而非把 Flutter 注册表搬入 NSH TSX。

### 2.3 插件宿主待补契约项（建议后续单独提交）

- **P0 — `PluginPermission` 运行时强制校验**：目前 `manifest.permissions`（`Network` / `FilesystemRead` / `FilesystemWrite`）仅参与序列化/反序列化校验，**尚未在 `host.rs` 或 `driver.rs` 中形成运行时授权拦截**。接入真实外部/第三方插件前，应在 `PluginRuntimeDriver` 宿主能力回调中强制校验 `manifest.permissions`。
- **P1 — 显式启停状态（`enable`/`disable`）**：当前仅提供 `register_plugin` / `unregister_plugin`（安装/卸载）。为支持 UI 启停开关且保留插件清单与配置，建议在 `PluginHost` 增加 `set_plugin_enabled(id, bool)`（禁用时 dispose fiber 并返回 `Disabled`/不可用，不删除注册元数据与能力占位）。

## 涉及改动文件

- `nsh/migration/handoffs/20261228-r49_nsh50-gesture-plugin-boundary.md`（新建只追加交接报告）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 `~/.cargo` 与 `/Volumes/BOX/rossi-target` 访问权限的终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）补跑两条 Rust 测试命令并回填退出码与通过数：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_plugin_host/Cargo.toml`
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture`
- [ ] 对齐 `PtiloGestureCommandsAdapter.tsx` 中的 `gestureId` 前缀（补齐 `gesture.`）并迁移 `DownloadGlyph` 依赖至通用主题/图标入口。
- [ ] 为 `core/venire_plugin_host` 规划 `PluginPermission` 运行时校验与 `enable`/`disable` 状态契约（保持 `qjs_plugin_host.dart` 老版 Flutter 兼容）。
- [ ] `coordinator` 审阅后决定是否更新 `backlog/tasks/nsh-50*.md`（本轮未标 `VERIFIED`，未执行 `git commit`）。
