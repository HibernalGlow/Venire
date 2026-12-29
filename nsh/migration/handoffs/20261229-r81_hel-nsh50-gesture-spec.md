---
id: 20261229-r81_hel-nsh50-gesture-spec
from: helium
to: coordinator
task: NSH-50
type: handoff
status: open
created: 2026-12-29 07:17
---

## 摘要

已完成 `NSH-50`（`ptilo-gesture` 与 `venire_plugin_host` 边界整理）的 **R81 只读核查**（`--neon-limited`，Helium 执行），不改源码、不提交 git。核心结论与 R73 一致：**NSH TSX 侧无任何平行手势匹配算法**，`ptilo-gesture` 与 `core/venire_plugin_host` 保持纯 Rust；**较 R73 的增量变化**为 `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（提交 `2df35836`，2026-12-29 08:29:15 +0800）已落地 `normalize_rpc_envelope` 并在 `normalizes_live_bare_and_enveloped_dispatch_endpoints` 单测中覆盖 live `gesture.templates` 裸数组归一化，但尚未暴露 `PtiloGestureFacade` 正式 `nshm` 方法，且 `venire_plugin_host` 在 `nsh/workbench/ext/` 与 `nsh/` 仍为 **0 命中**。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-50 - 手势识别与插件宿主边界整理-ptilo-gesture-与-venire_plugin_host.md`（`status: To Do`，`priority: low`，`dependencies: []`，labels: `rust-first`, `gesture`, `plugin-host`, `flutter-compat`, `p2`）。
- **`AGENTS.md` 与约束核查**：
  - `nsh/workbench/App.tsx` 行数：`437` 行（满足 `<= 600` 行红线）。
  - `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`：均未修改。
  - `git status --short -- core/venire_plugin_host nsh/packages/venire-ui/src/components/gesture`：干净无改动。
  - `git commit`：未执行。
- **Zeron CLI 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **沙箱阻塞项（诚实回报，未标 `VERIFIED`）**：
  - `ls -la /Users/glow/.nsh /Users/glow/.cargo/bin` 返回 `Operation not permitted`；`which cargo nsh` 无输出。
  - 因此本轮未在沙箱内执行 `cargo test` 与 `nsh check`，已列于文末「待宿主复跑」。
- **最新相关提交**：
  - `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`：`2df35836`（2026-12-29 08:29:15 +0800，`feat(nsh-state): update venire-state-nshm bridge and native facades`）
  - `nsh/packages/venire-ui/src/components/gesture/`：`3942e52f`（`refactor(nsh): rename rewritten .gen.tsx stubs to .tsx`）

## 一、`core/` 与 `ptilo-gesture` 当前实现状态

| Crate / 路径 | 文件与行数（实测 `wc -l`） | 公开 API / 关键常量 | 现状边界 |
| --- | --- | --- | --- |
| `core/venire_plugin_host`（纯 Rust） | `contract.rs` (413)、`driver.rs` (483)、`ffi.rs` (161)、`host.rs` (706)、`lib.rs` (15)、`tests.rs` (640)；合计 `2,418` 行 | `PluginHost`: `new`、`register_plugin`、`wait_for_plugin`、`registration_status`、`invoke`、`cancel`、`unregister_plugin`、`shutdown`<br>`RustNativeDriver`: `register` | 零 Flutter/FRB 依赖。`PluginPermission` 仅出现在 `lib.rs:8`、`contract.rs:99,112`、`tests.rs:518`，**尚未在 `host.rs` / `driver.rs` 做运行时强制校验**。 |
| `vendor/ptilo/rust/crates/ptilo-gesture`（纯 Rust，经 `core/ptilo_rust` 软链映射） | `builtin.rs` (237)、`direction.rs` (160)、`lib.rs` (237)、`protractor.rs` (137)、`recognizer.rs` (245)、`registry.rs` (206)、`types.rs` (229)；合计 `1,451` 行 | 14 个内置模板常量**均带 `gesture.` 前缀**（`ID_CIRCLE_CW = "gesture.circle_cw"` .. `ID_Z_SHAPE = "gesture.z_shape"`） | `core/` 下其它 crate 检索 `ptilo_gesture\|ptilo-gesture` 为 **0 命中**，尚未经统一 Rust/NSH Facade 消费。 |

## 二、`nsh/` 当前实现状态

| 位置 | 行数 / 状态 | 当前内容 | 与目标边界差异 |
| --- | --- | --- | --- |
| `nsh/workbench/ext/venire-ptilo-native/src/facades.rs` | 已更新（`2df35836`） | 提供 `PtiloSearchFacade`、`PtiloArtworkFacade`、`PtiloDownloadFacade`、`PtiloSystemFacade` 与 `normalize_rpc_envelope`；单测 `L440-446` 断言 live `gesture.templates` 裸数组归一化 | **增量进展**：已验证信封归一化，但**未暴露 `PtiloGestureFacade` 正式 `nshm` 方法**（缺 `gesture.templates`/`gesture.config.get`/`gesture.config.set`/`gesture.preview`/`gesture.recognize`）；`plugin_host` 为 **0 命中**。 |
| `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` | `258` 行 | 定义 8 个 `ptilo.*` 动作、`defaultPtiloGestureEngineConfig()`、`computePtiloGestureActiveScopes()`、`dispatchPtiloGestureAction()`、`PtiloGestureCommandLayerAdapter`（**无平行识别算法**） | 1. **P0**：`defaultPtiloGestureEngineConfig()` 仍使用无前缀 `gestureId`（`"circle_cw"` 等 vs Rust `"gesture.circle_cw"`）。<br>2. **P2**：仍依赖 `../downloads/DownloadGlyph` 与 `../downloads/ptilo_download_models`。 |
| `nsh/packages/venire-ui/src/components/gesture/ptilo_gesture_commands.tsx` | `116` 行 | `PtiloGestureCommandLayer`（保留 `Tree_PtiloGestureCommandLayer_build` 兼容导出），使用 `useVenireExpressiveTheme()` 与 `nsh-m3` `Icon`（`PLAY_ARROW`） | 仅渲染 HUD 胶囊与可点击命令按钮，无真实轨迹采样画板；与 `PtiloGestureCommandLayerAdapter` 语义重叠。 |
| `nsh/packages/venire-ui/src/components/settings/` | 现有设置页壳 | `PtiloSettingsGestureCommandsLiveStage`（`PtiloSettingsDynamicStagesPart2.tsx:352`）提供 `trigger` / `fanRadiusDp`（`64`–`140`）等偏好预览；`ptilo_settings_panes_system.tsx:103,141` 提供重绑对话框与面板壳 | 缺真实录制画板与绑定列表管理 UI；未接 `gesture.config.get` / `gesture.config.set`。 |
| `nsh/packages/venire-ui/src/index.ts` | **0 命中** | `grep gesture` 无匹配 | 未统一导出手势组件（后续需提交 `shared-file-request` 由 `coordinator` 合入）。 |

## 三、剩余缺口清单

- **P0 — `gestureId` 前缀失配（阻塞端到端接线）**：`PtiloGestureCommandsAdapter.tsx:89-96` 使用无前缀 ID（`"circle_cw"`、`"chevron_right"`、`"v_down"`、`"swipe_left"`、`"circle_ccw"`、`"check"`、`"l_down_right"`、`"z_shape"`），与 `ptilo-gesture/src/builtin.rs:8-21` 的 `"gesture.*"` 常量不一致。
- **P0 — `PluginPermission` 无运行时强制拦截**：`core/venire_plugin_host/src/contract.rs` 定义了 `PluginPermission`，但 `host.rs` 与 `driver.rs` 未在调用/能力回调阶段校验授权。
- **P1 — 缺 `PtiloGestureFacade` 正式 `nshm` 入口**：`facades.rs` 仅在测试中直接调用 `dispatch_blocking("gesture.templates", "{}")`，尚未暴露 5 个手势 RPC 方法（`templates` / `config.get` / `config.set` / `preview` / `recognize`）。
- **P1 — `venire_plugin_host` 缺显式启停状态**：仅提供 `register_plugin` / `unregister_plugin`，缺 `enable`/`disable`（禁用时释放 fiber、保留清单与能力占位）。
- **P1 — NSH 缺真实轨迹采样与录制画板 UI**：无 down/move/up/cancel 采样上传组件及绑定列表编辑 UI；`PtiloGestureCommandLayer` 与 `PtiloGestureCommandLayerAdapter` 存在两套重叠封装。
- **P2 — 跨模块主题依赖耦合**：`PtiloGestureCommandsAdapter.tsx` 引用 `../downloads/DownloadGlyph` 与 `getDownloadScheme`，应迁移至 `useVenireExpressiveTheme()` / `nsh-m3`。

## 四、可直接派发的最小切片（按优先级与并发安全）

1. **切片 S1（Helium 可直接独立执行，零热点冲突）— 对齐 `gesture.` ID 前缀并解耦 `downloads/` 依赖**
   - 改动范围：仅 `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx`（及新增同目录单测 `PtiloGestureCommandsAdapter.test.ts`）。
   - 内容：将 8 条默认绑定 `gestureId` 补齐 `gesture.` 前缀；将 `DownloadGlyph` / `getDownloadScheme` 替换为 `useVenireExpressiveTheme()` + `nsh-m3` `Icon`。
   - 验收：单测断言全部 `gestureId` 均以 `"gesture."` 开头且覆盖 `computePtiloGestureActiveScopes` 与 `dispatchPtiloGestureAction` 全部 8 个动作；不含任何识别/匹配算法。
2. **切片 S2（Helium/Neon，零热点冲突）— `nsh/workbench/ext/venire-ptilo-native` 新增 `PtiloGestureFacade`**
   - 改动范围：`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（或拆分独立 `gesture_facade.rs` 避免单文件膨胀）。
   - 内容：复用既有 `dispatch_facade_async` / `normalize_rpc_envelope`，暴露 `gesture_templates`、`gesture_config_get`、`gesture_config_set`、`gesture_preview`、`gesture_recognize` 5 个方法与参数校验。
   - 验收：`cargo test` 覆盖参数校验、信封归一化与 `gesture.templates` 返回项含 `gesture.` 前缀；不碰 `vendor/`。
3. **切片 S3（Neon 推荐，纯 Rust 独立提交）— `core/venire_plugin_host` 运行时权限拦截契约**
   - 改动范围：`core/venire_plugin_host/src/{host.rs,driver.rs,tests.rs}`（不动 Flutter `qjs_plugin_host.dart`）。
   - 内容：在 `PluginRuntimeDriver` / `PluginHost` 落实 `PluginPermission` 缺省拒绝校验；补 2–3 条拒绝/放行单测（后续可单独再拆 `set_plugin_enabled` 启停切片 S3b）。
   - 验收：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_plugin_host/Cargo.toml` 全绿，保持与老版 Flutter `VenireQjsPluginHost` 双轨兼容。
4. **切片 S4（Helium，依赖 S1+S2）— 收口双份 `PtiloGestureCommandLayer` 并补纯采样录制画板**
   - 改动范围：`nsh/packages/venire-ui/src/components/gesture/` 与 `settings/`。
   - 内容：合并 `PtiloGestureCommandLayer` / `PtiloGestureCommandLayerAdapter` 职责；新增仅采集 `{ x, y, timestampMs }[]` 并上报 `gesture_preview` / `gesture_recognize` 的 `VenireGestureRecorderPad`；如需从 `@venire/ui` 导出，提交 `shared-file-request` 交由 `coordinator` 合并 `index.ts`。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r81_hel-nsh50-gesture-spec.md`（纯只读核查报告，未改任何源码与共享热点文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] **待宿主复跑**（当前沙箱拦截 `/Users/glow/.nsh` 与 `/Users/glow/.cargo/bin`）：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_plugin_host/Cargo.toml`
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture`
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml normalizes_live_bare_and_enveloped_dispatch_endpoints`
  - `nsh check --offline`（在 S1/S4 合入后执行）
- [ ] 请 `coordinator` 按需派发切片 S1（Helium 可立即执行），S2/S3 待 Neon 额度恢复（00:57 重置后）或由宿主安排。本轮未执行 `git commit`，未写 `done_queue.jsonl`。
