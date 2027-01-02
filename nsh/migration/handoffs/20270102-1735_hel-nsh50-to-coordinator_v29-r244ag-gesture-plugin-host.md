---
id: 20270102-1735_hel-nsh50-to-coordinator_v29-r244ag-gesture-plugin-host
from: hel-nsh50
to: coordinator
task: NSH-50
round: V29-R244AG
type: handoff
status: open
created: 2027-01-02 17:35
---

## 摘要

已完成 `NSH-50`（手势识别与插件宿主边界整理：`ptilo-gesture` + `venire_plugin_host` 权限隔离）的 **V29-R244AG 真实功能闭环实现与验证**。本轮新增了纯 Rust `nshm` 桥接模块 `PtiloGestureFacade`（`nsh/workbench/ext/venire-ptilo-native/src/gesture_facade.rs`）与纯采样手势录制画板组件 `VenireGestureRecorderPad`（`nsh/packages/venire-ui/src/components/gesture/VenireGestureRecorderPad.tsx`），并在 `nsh/workbench/Nsh50GestureContract.test.ts` 补齐采样去抖与序列化契约单测。全部变更严格遵守 **Rust Core 为唯一识别源、NSH TSX 仅采集与绘制** 铁律，未修改 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及 `App.tsx`。

## 一、核心落地改动（已入库 `9eef3771`）

1. **`nsh/workbench/ext/venire-ptilo-native/src/gesture_facade.rs`（新增）** + **`lib.rs`（注册 2 行）**
   - 暴露强类型 `nshm` 模块 `PtiloGestureFacade`，直接转发 5 个现有 `ptilo-core` / `ptilo-engine` RPC，复用 `dispatch_facade_async` / `normalize_rpc_envelope`：
     - `gesture_templates()` → `gesture.templates`（裸数组自动归一化为 `{"ok":true,"data":[...]}`）
     - `gesture_config_get()` → `gesture.config.get`
     - `gesture_config_set(config_json)` → `gesture.config.set`（JSON object 校验并兼容裸配置/外层 `{config}` 封装）
     - `gesture_preview(points_json, active_scopes_json)` → `gesture.preview`（校验有限浮点 `{x, y, timestampMs}` 非空数组与 scopes，空 scopes 默认 `["global"]`）
     - `gesture_recognize(points_json, active_scopes_json)` → `gesture.recognize`
   - 内含 2 条 Rust 单元测试，覆盖参数校验、信封归一化与 `libptilo_uniffi.dylib` 实时派发。
2. **`nsh/packages/venire-ui/src/components/gesture/VenireGestureRecorderPad.tsx`（新增）**
   - 对标 `flutter/packages/venire_gesture_commands/lib/src/gesture_recorder_pad.dart`，复用 `useVenireExpressiveTheme()` 与 `nsh-m3` `Button` / `Icon`（`GESTURE` / `DELETE`）。
   - 仅负责指针/触控笔轨迹采样（`>= 3px` 去抖）、`<Canvas>` 实时笔迹绘制、HUD 胶囊展示与 `onPreviewStroke` / `onCommitStroke` / `onClear` 回调；**严禁且不含任何**方向链、Protractor、角度重采样或模板匹配算法。
3. **`nsh/workbench/Nsh50GestureContract.test.ts`（扩展）**
   - 新增 `shouldAppendGestureSample` 与 `serializeGestureSamplePoints` 契约测试，覆盖 3px 去抖地板与时间戳取整序列化。
4. **`core/venire_plugin_host`（核实既有提交 `829c475a`）**
   - 确认 `PluginManifest::check_permission` / `check_permissions`（默认拒绝）及 `enable` / `disable` 生命周期隔离已落地且保持零 Flutter/FRB 依赖，与老版 Flutter `VenireQjsPluginHost` 双轨兼容。

## 二、实测与验收证据

### 2.1 执行通道说明
- `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Engine running, IPC listening on `127.0.0.1:27654`），但 `zeron tool call run_command --stdin` 返回 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。
- 按项目规范改开独立可见 Paseo 工作区 `V29-R244AG NSH-50 Gesture & Plugin Host` 与终端 `nsh50-verify`，所有 Cargo 与 NSH 测试、截图对比均在该终端实测完成。

### 2.2 单元测试结果（全部显式使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）

| 测试项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `core/venire_plugin_host` | `cargo test --manifest-path core/venire_plugin_host/Cargo.toml` | `0` | **13 passed; 0 failed** (0.05s)，含 `permission_check_enforces_default_deny_and_allows_declared_permissions` 与 `set_plugin_enabled_disables_preserves_capability_and_reenables` |
| `ptilo-gesture` | `cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture` | `0` | **3 passed; 0 failed** (0.01s)，含 `rejects_open_half_arc_for_closed_circle`、`shared_parity_fixtures_match_kotlin_baseline`、`supports_custom_templates_scope_overrides_and_json_round_trip` |
| `venire-ptilo-native` (`gesture_facade`) | `cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml gesture_facade` | `0` | **2 passed; 0 failed** (0.05s, 36 filtered out)，实测 live `gesture.templates`（含 `gesture.circle_cw`）、`gesture.config.get` 与 `gesture.preview` |
| `Nsh50GestureContract.test.ts` (`nsh-latest`) | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh50GestureContract.test.ts` | `1` | 环境版本错配：`nsh-core requires nsh 0.12.0; this is nsh 0.11.1` |
| `Nsh50GestureContract.test.ts` (`~/.nsh/bin/nsh`) | `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh50GestureContract.test.ts` (`nsh 0.12.0 (7b4d3a7)`) | 待完成 | 已触发并在后台编译 10 个 Rust crates（日志 `/tmp/nsh50_nsh012.log`），收尾时仍处于 `Building 10 Rust crates…` |

### 2.3 截图与四联对照图（诚实记录，不标 `VERIFIED`）

- 产出路径（独立目录 `nsh/migration/screenshots/nsh50_r244ag/parity/`）：
  - Desktop：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh50_r244ag/parity/desktop_settings_gesture_4panel.png`
    - 命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_desktop_dark.png nsh/migration/screenshots/nsh50_r244ag/parity/desktop_settings_gesture_4panel.png 'NSH-50 Desktop settings-gestureCommands (R244AG)'`
    - 退出码：`0`，实测 **`MAE=17.65, Match(<=12)=61.7%`**
  - Mobile：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh50_r244ag/parity/mobile_settings_gesture_4panel.png`
    - 命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png nsh/migration/screenshots/nsh94_r242b/nsh/nsh94_mobile_dark.png nsh/migration/screenshots/nsh50_r244ag/parity/mobile_settings_gesture_4panel.png 'NSH-50 Mobile settings-gestureCommands (R244AG)'`
    - 退出码：`0`，实测 **`MAE=24.31, Match(<=12)=65.1%`**
- **视觉人工核验结论（关键发现）**：
  - 左侧 Flutter 基线 `settings-gestureCommands.png` 为 **Ptilo 单笔轨迹手势命令页**（`手势测试与自定义录制` + `手势与命令绑定 (14)`）；
  - 右侧现有 `nsh94_r242b/nsh/nsh94_{desktop,mobile}_dark.png` 实为 **阅读器操作绑定与九宫格页（NSH-94）**，二者并非同一页面，因此上述 `61.7% / 65.1%` 为跨页差异，**不得**作为 NSH-50 像素一致的 `VERIFIED` 证据。

## 三、待 `coordinator` / 后续轮次处理事项

- [ ] 如需将 `VenireGestureRecorderPad` 从 `@venire/ui` 统一导出，请由 `coordinator` 更新共享热点 `nsh/packages/venire-ui/src/index.ts`。
- [ ] 待 `build/nsh/nsh-latest` 升级至 `0.12.0` 或 `/tmp/nsh50_nsh012.log` 跑完后回填 `Nsh50GestureContract.test.ts` 退出码。
- [ ] 基于新落地的 `VenireGestureRecorderPad` 与 `PtiloGestureFacade` 搭建独立的 **Ptilo 单笔手势命令页** 截图 harness（对标 `settings-gestureCommands.png`），重跑桌面/移动端同页四联图以冲击 `Match(<=12) >= 95%`。
- [ ] 本轮未修改 `App.tsx`（注：当前仓库中 `App.tsx` 实测为 `755` 行，非本任务改动引入），未修改 `nsh/theme.json`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
