---
id: 20270101-1415_hel-to-coordinator_nsh50-r241b-boundary
from: helium-r241b
to: coordinator
task: NSH-50
marker: V29-R241B-HEL-FEAT-NSH50
type: handoff
status: open
created: 2027-01-01 14:15
---

## 摘要

完成 `NSH-50`（`[V29-R241B-HEL-FEAT-NSH50]`）手势识别与插件宿主边界的多文件闭环收敛与真实 Paseo 终端单测核验：

1. **手势边界（`ptilo-gesture` ↔ NSH）**：复核确认 `PtiloGestureCommandsAdapter.tsx` 与 `ptilo_gesture_commands.tsx` 均无任何平行手势识别算法；8 个默认绑定均已对齐 Rust `ptilo-gesture` 规范 `gesture.*` 前缀，且主题/图标已收口至 `useVenireExpressiveTheme()` + `VenireGlyph` / `nsh-m3`。
2. **插件宿主边界（`core/venire_plugin_host`）**：落地此前审计标记的两项核心契约缺口（零 Flutter/FRB 依赖，保留 `invoke()` 向后兼容与老版 Flutter `VenireQjsPluginHost` 双轨隔离）：
   - **P0 — `PluginPermission` 运行时缺省拒绝校验**：新增 `FailureCategory::PermissionDenied`、`PluginManifest::check_permission` / `check_permissions` 及 `PluginHost::invoke_with_permissions`（在分发至驱动前拦截未授权调用）。
   - **P1 — 显式启停状态机**：新增 `FailureCategory::PluginDisabled`、`RegistrationStatus::Disabled`、`PluginHost::is_plugin_enabled` 与 `PluginHost::set_plugin_enabled(id, bool)`（禁用时排空在途请求、销毁 Rutis fiber 并保留 manifest 与能力占位，避免能力被其他插件抢占；重启用时重建 fiber 恢复 `Active`）。
3. **契约测试同步**：同步 `nsh/workbench/Nsh50GestureContract.test.ts` 中 `PLUGIN_HOST_FAILURE_CATEGORIES` 枚举（18 → 20 项，补齐 `permission_denied` 与 `plugin_disabled`）。

## 实测与验收证据（glow-air 独立 Paseo 终端）

- **独立 Paseo 会话**：项目 `Venire`，会话标题 `NSH-50 r241b 边界核验`，终端标签 `nsh50-verify`。
- **磁盘空间**：`df -h / /Users/glow/Base/Code/Freya/Venire` → `/System/Volumes/Data` 可用 `13Gi`（97%）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`），故按验证铁律切至独立 Paseo 终端执行。
- **Rust 单测（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）**：
  - `cargo test --manifest-path core/venire_plugin_host/Cargo.toml` → **`PLUGIN_HOST_EXIT=0`**，`test result: ok. 13 passed; 0 failed; 0 ignored`（含新增 `permission_check_enforces_default_deny_and_allows_declared_permissions` 与 `set_plugin_enabled_disables_preserves_capability_and_reenables`）。
  - `cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture` → **`PTILO_GESTURE_EXIT=0`**，`test result: ok. 3 passed; 0 failed; 0 ignored`（`rejects_open_half_arc_for_closed_circle`、`shared_parity_fixtures_match_kotlin_baseline`、`supports_custom_templates_scope_overrides_and_json_round_trip`）。
- **NSH 契约测试与工具链核查（如实记录阻塞项，不标 `VERIFIED`）**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 版本为 `nsh 0.11.1 (9b9260c)`，运行报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
  - 改用 `/Users/glow/.nsh/bin/nsh`（`nsh 0.12.0 (7b4d3a7)`）运行 `nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` → **`NSH50_CONTRACT_EXIT=1`**。唯一阻塞为 `nsh-app-nsh-m3-4aa20876-describe` 链接 `ort-sys` 失败（`Undefined symbols: _OrtGetApiBase`，因 `--offline` 且本机无 `/opt/homebrew/lib/*onnx*` 或 `~/Library/Caches/ort.pyke.io/*`），非 TS/契约逻辑错误。
- **截图与四联对照图现状（不伪造 VERIFIED）**：
  - 既有 Flutter 基线：
    - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png`（303,515 bytes）
    - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png`（120,603 bytes）
  - 既有最新手势设置页四联图（`nsh94_r239b` 产出，未在本轮重采，本轮改动仅涉及纯 Rust `venire_plugin_host` 与 TS 契约枚举，未改 UI）：
    - `nsh/migration/screenshots/nsh94_r239b/parity/desktop_settings_gesture_4panel.png`（1,450,317 bytes）
    - `nsh/migration/screenshots/nsh94_r239b/parity/mobile_settings_gesture_4panel.png`（861,795 bytes）
  - 未补跑本轮新 NSH 截图四联图与 MAE/Match(<=12) 数值：因 `nsh` 0.12.0 离线构建受 `ort-sys` (`_OrtGetApiBase`) 阻塞；本交接**不标 `VERIFIED`**。

## 变更文件清单（`git diff --stat`）

- `core/venire_plugin_host/src/contract.rs`（`+23` 行）
- `core/venire_plugin_host/src/host.rs`（`+109/-2` 行）
- `core/venire_plugin_host/src/tests.rs`（`+111` 行）
- `nsh/workbench/Nsh50GestureContract.test.ts`（`+2/-2` 行）
- 新增：`nsh/migration/handoffs/20270101-1415_hel-to-coordinator_nsh50-r241b-boundary.md`

## 约束与边界检查

- `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`：均未修改。
- 未执行 `git commit`，未修改系统设置，未重启应用，未打开新标签，未触碰 Telegram 会话。

## 后续待办

- [ ] 宿主/coordinator 配置 `ORT_LIB_PATH` 或在线缓存 `ort-sys` 后，重跑 `/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` 并补采 `compare_parity.py` 四联图实测 MAE/Match(<=12)。
- [ ] 可选后续切片：在 `nsh/workbench/ext/venire-ptilo-native/` 暴露正式 `PtiloGestureFacade`（`gesture.templates`/`config.get`/`config.set`/`preview`/`recognize`）。
