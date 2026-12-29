---
id: 20261229-r73_hel-nsh50-gesture
from: helium
to: coordinator
task: NSH-50
type: handoff
status: open
created: 2026-12-29 03:54
---

## 摘要

以只读方式完成 `NSH-50`（手势识别与插件宿主边界整理：`ptilo-gesture` + `venire_plugin_host` 权限隔离）的二次核查（衔接 `20261228-r49_nsh50-gesture-plugin-boundary.md`），补充 `2026-12-28 19:05` `.gen.tsx` 重命名后的最新 `nsh/` 引用现状、缺口清单及后续 `Neon` vs `Helium` 分工。**关键结论**：NSH TSX 侧无任何平行手势模板匹配算法，`ptilo-gesture` 与 `core/venire_plugin_host` 保持纯 Rust（零 Flutter/FRB 依赖）；`nsh/workbench/ext/` 与 `venire-ui/src/index.ts` 对手势与插件宿主仍为 **0 命中**（尚未接入 `nshm` 桥接与统一导出）。本次纯只读核查未改动 `vendor/`、`App.tsx`、共享热点文件，未执行 `git commit`；缺运行时构建/测试证据项均不标为 `VERIFIED`。

## 实测与验收证据

- `AGENTS.md` / 约束检查：
  - `nsh/workbench/App.tsx` 行数：`437` 行（符合 `<= 600` 行约束）。
  - `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`：均未修改。
  - `git commit`：未执行。
- 相关路径最新提交：
  - `git log -1 --format="%ci %h %s" -- core/venire_plugin_host flutter/packages/venire_gesture_commands nsh/packages/venire-ui/src/components/gesture` → exit `0`：`2026-12-28 19:05:41 +0800 3942e52f refactor(nsh): rename rewritten .gen.tsx stubs to .tsx`
  - `git -C vendor/ptilo log -1 --format="%ci %h %d %s" -- rust/crates/ptilo-gesture` → exit `0`：`2026-12-12 12:10:55 +0800 4a1831011  style(ptilo): apply rustfmt`
- Zeron CLI 连接检查：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- 4-Panel Parity / Motion Keyframe Filmstrip / Cargo & NSH 单测：`N/A`（本次为只读核查任务，未运行构建/测试，不标 `VERIFIED`）。
- 注：沙盒 `/bin/sh` 中无 `rg`（exit `127`），后续检索均改用 `grep -rnE` 实测。

## 一、`core/` crate 核查现状

| Crate / 路径 | 文件清单（`src/`） | 边界与依赖核查 | 关键缺口 |
| --- | --- | --- | --- |
| `core/venire_plugin_host` | `contract.rs`、`driver.rs`、`ffi.rs`、`host.rs`、`lib.rs`、`tests.rs` | 纯 Rust（`rutis = "=0.25.2"`、`serde`、`serde_json`、`tokio`、`tokio-util`）；`Cargo.toml` 为 `build = false`，`mobile-go-hub = []` 为惰性兼容特性；零 Flutter/FRB 依赖。`host.rs` 公开：`new`、`register_plugin`、`wait_for_plugin`、`registration_status`、`invoke`、`cancel`、`unregister_plugin`、`shutdown`；`driver.rs` 公开：`RustNativeDriver::register`。 | 1. **P0**：`PluginPermission` 仅见于 `lib.rs` 导出、`contract.rs` 定义及 `tests.rs` 往返测试，**尚未在 `host.rs` / `driver.rs` 中进行运行时强制拦截**。<br>2. **P1**：无显式 `enable`/`disable` 状态（仅 `register_plugin`/`unregister_plugin`）。 |
| `vendor/ptilo/rust/crates/ptilo-gesture`（经 `core/ptilo_rust` 软链映射） | `builtin.rs`、`direction.rs`、`lib.rs`、`protractor.rs`、`recognizer.rs`、`registry.rs`、`types.rs` | 纯 Rust。`builtin.rs` 含 14 个内置模板常量，**全部带 `gesture.` 前缀**（如 `gesture.circle_cw`、`gesture.circle_ccw`、`gesture.chevron_right`、`gesture.v_down`、`gesture.swipe_left`、`gesture.check`、`gesture.l_down_right`、`gesture.z_shape` 等）。`registry.rs` 导出 `GestureCommandEngine`（`new`、`current_config`、`all_templates`、`update_config`、`preview`、`encode_config_json`、`decode_config_json`、`resolve_binding`、`recognize_and_resolve`）。 | 其它 `core/` crate 中检索 `ptilo-gesture` / `ptilo_gesture` 为 **0 命中**，尚未被统一 NSH Facade 消费。 |

## 二、`nsh/` 引用与实现度核查

| 位置 | 行数 / 状态 | 内容核查 | 缺口 |
| --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` | `258` 行 | 1:1 移植动作定义（8 个 `ptilo.*` 动作）、`defaultPtiloGestureEngineConfig()`、`computePtiloGestureActiveScopes()`、`dispatchPtiloGestureAction()`、`PtiloGestureCommandLayerAdapter`。**无平行手势匹配算法**。 | 1. **P0**：`defaultPtiloGestureEngineConfig()` 的 `gestureId` 缺少 `gesture.` 前缀（如 `"circle_cw"` vs Rust `"gesture.circle_cw"`）。<br>2. **P2**：仍依赖 `../downloads/DownloadGlyph` 与 `../downloads/ptilo_download_models`，未收敛至通用主题/图标入口。 |
| `nsh/packages/venire-ui/src/components/gesture/ptilo_gesture_commands.tsx` | `116` 行（**R49 后重命名更新**） | 已由 `.gen.tsx` 重写为正式 NSH TSX：`PtiloGestureCommandLayer`（保留 `Tree_PtiloGestureCommandLayer_build` 兼容导出），使用 `useVenireExpressiveTheme()` 与 `nsh-m3` `Icon`（`PLAY_ARROW`）。仅渲染 HUD 提示胶囊与可点击命令按钮。 | 缺真实轨迹采样画板（Canvas 采集 down/move/up/cancel 并上报点数组至 Rust）；与 `PtiloGestureCommandLayerAdapter` 存在两套同名语义封装待收口。 |
| `nsh/packages/venire-ui/src/components/settings/`（`PtiloSettingsDynamicStagesPart2.tsx`、`ptilo_settings_panes_system.tsx`、`settings_dynamic_stage_contract.ts` 等） | 现有设置页壳 | `PtiloSettingsGestureCommandsLiveStage` 提供触发方式（`rightClick`/`edgeSwipe`/`longPress`）与扇形半径 `fanRadiusDp`（`64`–`140`）设置；`ptilo_settings_panes_system.tsx` 为重绑按钮壳。 | 缺真实录制画板与绑定列表管理 UI；未接 `gesture.config.get` / `gesture.config.set`。 |
| `nsh/packages/venire-ui/src/core/ptilo_p1_helpers.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_workspace_navigation.tsx` | 占位容器 | 提供 `ptilo-gesture-host` 与 `ptilo-workspace-gesture-layer` 容器壳，声明由调用方挂载原生手势处理器。 | 尚未挂接统一采集层与动作分发回调。 |
| `nsh/packages/reader-kit/src/rossi/` | 阅读器手势隔离 | `rossi_reader_posture_gesture.test.ts` / `rossi_reader_contract.ts` / `RossiReaderSurface.tsx` 仅覆盖阅读器缩放/平移/翻页点击隔离。 | 与全局命令手势（`ptilo-gesture`）属不同语义域，保持解耦即可。 |
| `nsh/workbench/ext/` 与 `nsh/packages/venire-ui/src/index.ts` | **0 命中** | `grep` 检索 `gesture` / `plugin_host` / `PluginHost` / `ptilo-gesture` / `ptilo_gesture` 均无命中。 | 尚未在 `nshm` 原生模块暴露手势或插件宿主 Facade，亦未在 barrel 中统一导出。 |

## 三、Flutter 兼容边界

- `flutter/packages/venire_source_contracts/lib/src/qjs_plugin_host.dart` 定义 `VenireQjsPluginHost`、`VenireQjsPluginHostRegistry`、`VenireQjsSitePluginRegistry`（QuickJS 站点脚本插件宿主），保留原状确保老版 Flutter 兼容。
- `core/venire_plugin_host` 面向原生 Rust 插件（及预留 Go Hub），不经由 Flutter Controller；未来若需统一站点 JS 插件，可在 `venire_plugin_host` 侧增加适配器而非改动老版 Flutter 注册表。

## 四、后续分工建议（`Neon` vs `Helium`）

- **`Neon`（难 / 跨层 `nshm` 桥接 / 运行时安全拦截）**：
  1. 在 `nsh/workbench/ext/`（对齐 `NSH-60` `nshm` 规范）薄桥接 `ptilo-gesture`，暴露 `gesture.templates`、`gesture.config.get`/`set`、`gesture.preview`、`gesture.recognize`。
  2. 在 `core/venire_plugin_host`（`host.rs` / `driver.rs`）落地 `PluginPermission`（`Network` / `FilesystemRead` / `FilesystemWrite`）运行时授权拦截，并设计 `set_plugin_enabled(id, bool)` 启停状态机（保留注册元数据与依赖隔离）。
  3. 确认并打通 `PtiloGestureCommandLayer` 与宿主全局指针/触控笔采样、触发互斥及节流 `previewGeneration` 竞态控制。
- **`Helium`（常规 / ID 与组件收口 / 契约与单测）**：
  1. 修复 `PtiloGestureCommandsAdapter.tsx` 中 `defaultPtiloGestureEngineConfig()` 的 `gesture.` ID 前缀不一致，并将 `DownloadGlyph` / `getDownloadScheme` 依赖迁移至 `useVenireExpressiveTheme()` / `nsh-m3`。
  2. 收口 `ptilo_gesture_commands.tsx`（`PtiloGestureCommandLayer`）与 `PtiloGestureCommandsAdapter.tsx` 的重复封装职责，补齐 `VenireGestureRecorderPad` 纯采样 UI 与绑定列表 TSX（零匹配逻辑）。
  3. 补充 `gesture.` 前缀一致性、空轨迹/未绑定返回及 `PluginPermission` 缺省拒绝等单元/契约测试（待宿主复跑）。
  4. 提交 `shared-file-request` 交由 `coordinator` 统一合入 `nsh/packages/venire-ui/src/index.ts`。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r73_hel-nsh50-gesture.md`（纯只读盘点 handoff，未改动任何业务代码或共享热点文件）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待宿主环境复跑以下测试并回填退出码与结果（本轮未运行，不标 `VERIFIED`）：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_plugin_host/Cargo.toml`
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture`
  - `nsh check --offline`（NSH 侧手势与设置组件改动合入后）
- [ ] 请 `coordinator` 审阅上述 `Neon` / `Helium` 分工，并在 `NSH-60` `nshm` 规范落地后派发对应实现轮次；本轮未执行 `git commit`。
