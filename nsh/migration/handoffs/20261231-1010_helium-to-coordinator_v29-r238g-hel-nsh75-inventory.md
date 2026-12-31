---
id: 20261231-1010_helium-to-coordinator_v29-r238g-hel-nsh75-inventory
from: helium
to: coordinator
task: NSH-75
type: handoff
status: open
created: 2026-12-31 10:10
marker: V29-R238G-HEL-NSH-75
---

## 摘要

完成 `NSH-75`（非 UI 平台原生服务补齐：相册保存、长时后台下载、SOCKS5 代理与设备信息）本轮 **只读盘点与独立交接**，对齐 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md` 与 `backlog/tasks/nsh-75*.md`。

相对 `20261229-r87_hel-nsh75-platform-slice.md` 的关键增量变化：
1. `nsh/workbench/ext/` 已从 8 个扩充至 **12 个**，新增 `venire-freya-nshm`、`venire-breeze-native`、`venire-breeze-ffi`、`venire-quill-native`。
2. **`venire-freya-nshm`** 已于 2026-12-31 落地纯 `nshm` 薄门面，暴露 `FreyaStorageFacade::android_mediastore_target(app_name, media_kind, unified)`（封装 `freya_core::resolve_android_mediastore_relative_path`）、`FreyaDownloadFacade` 与 `FreyaModelFacade`（含 3 条离线 Rust 单测），但**尚未写入 `nsh/workbench/nsh.json`**。
3. **`venire-breeze-ffi` / `venire-breeze-native`** 已通过 `configure_network(config_json)` 将 `socks5_proxy` 桥接到 `breeze-core::qjs::set_socks5_proxy(...)`；但 `venire-ptilo-native` 仍未暴露 `ptilo-engine` 的 `DesktopProxyType::Socks5` / `validate_proxy_url` / 脱敏诊断 Facade。
4. 相册实际写入（MediaStore `insert`/`openOutputStream`、macOS `PHPhotoLibrary`/导出）、Android Foreground Service（`dataSync`）保活、以及设备/电池/实时网络状态只读查询在 `nsh/workbench/ext/` 中仍为 **0%**。

本次严格遵守只读边界：未修改任何业务源码、`vendor/`、`App.tsx`（实测 `555` 行，符合 `<= 600` 行红线）、`nsh.json` 或共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改系统设置，未重启应用，未执行 `git commit`。因本地沙箱隔离无法访问 `/Users/glow/.cargo/bin/`（无 `cargo`），`cargo test` 与 `nsh test` 均未通过，**不标 `VERIFIED`**。

## 实测与验收证据

### 1. 任务与约束核对
- 任务卡：`backlog/tasks/nsh-75 - 非-UI-平台原生服务补齐-相册保存-后台下载-SOCKS5-代理与设备信息.md`
  - 状态：`To Do`；优先级：`medium`；标签：`nsh, platform-services, rust-first, android, desktop, p2`
  - 依赖：`NSH-42`（`In Progress`，AC #2 已勾）、`NSH-48`（`To Do`）、`NSH-60`（`To Do`）
- `AGENTS.md` 合规检查：
  - `nsh/workbench/App.tsx`：`555` 行（`<= 600` 行）。
  - `nsh/workbench/nsh.json`：`nsh-m3: "0.3.3"` 已锁定；含 `venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-state-nshm`（**不含** `venire-freya-nshm`；且 `venire-wulfperl-native`/`venire-skwir-native` 仍为无条件声明）。
  - `CARGO_TARGET_DIR` 统一目标 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`：目录存在（含 `debug/`、`describe/`、`profiles/`）。
  - `build/nsh/nsh-latest/bin/nsh`：存在（可执行）。

### 2. 命令与退出码记录（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`、`Mode: synced` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0` | 提示 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`（非 Zeron 会话内无法直接调 `run_command`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `wc -l nsh/workbench/App.tsx` | `0` | `555 nsh/workbench/App.tsx` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `127` | `/bin/sh: cargo: command not found`（`ls /Users/glow/.cargo/bin/` → `Operation not permitted`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BackendAuthState.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadStoragePanel.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

### 3. 四联图与截图说明
- `NSH-75` 属**非 UI 平台原生服务**只读盘点，无新增/改动 UI 组件，无对应 Flutter 页面基线图；按规则未伪造原图、四联图、`MAE` 或 `Match(<=12)`。
- 结论状态：**待宿主机（非沙箱 shell）复跑 `cargo test` 与 `nsh test`，本轮不宣称 `VERIFIED`**。

## 一、Flutter 原版非 UI 插件引用清单（实测）

检索 `vendor/rossi/lib/` 与 `vendor/ptilo/flutter/lib/` 对 8 个非 UI 平台插件（`gal`、`flutter_foreground_task`、`flutter_socks_proxy`、`battery_plus`、`device_info_plus`、`connectivity_plus`、`window_manager`、`tray_manager`）的直接引用：
- `vendor/ptilo/flutter/lib/`：**0 个文件**直接引用上述插件。
- `vendor/rossi/lib/`：**18 个文件**直接引用：
  - `main.dart`、`main_ui_demo.dart`
  - `page/comic_read/widgets/overlay/page_count.dart`
  - `page/comic_read/widgets/picker/reader_image_export_service.dart`（相册导出）
  - `page/setting/real_sr/service/real_sr_super_resolution.dart`
  - `platform/desktop/{desktop_window_io.dart,desktop_window_stub.dart,system_tray.dart,window_logic.dart}`（走 NSH `nsh/desktop` 标准模块）
  - `platform/eink/eink_device.dart`（设备信息）
  - `service/lifecycle/foreground_task/{foreground_task_handler.dart,foreground_task_service.dart}`（后台保活）
  - `service/reader/reader_desktop_fullscreen_service.dart`
  - `service/update/check_update.dart`
  - `util/network/proxy_setting.dart`（SOCKS5 代理）
  - `util/system/permission.dart`
  - `widgets/desktop/custom_title_bar.dart`、`widgets/full_screen_image_view.dart`

> 标准模块覆盖确认（承接 `r72`/`r87`）：`window_manager`、`tray_manager` → `nsh/desktop`；`shared_preferences` → `Storage`；`file_selector` → `Picker`；`slang` → `nsh-i18n`；系统通知 → `Notifications`。

## 二、NSH / `nshm` 现状与缺口矩阵（2026-12-31 实测）

| 服务域 | `core/` 已有能力 | `nsh/workbench/ext/` 现状（增量核对） | 实际缺口 |
| --- | --- | --- | --- |
| 1. 相册保存（`gal`） | `freya_core::paths::resolve_android_mediastore_relative_path`；`freya_download_core` `SharedMediaKind` + 原子发布 | `venire-freya-nshm` 已暴露 `FreyaStorageFacade::android_mediastore_target`（含单测）；`venire-ptilo-native/src/facades.rs` 支持 `androidMediaStore`/`androidSafTree` 与 `download.roots.set_android_unified` | **实际写入 0%**：缺 Android MediaStore `insert`/`openOutputStream` 与权限错误码；缺 macOS `~/Downloads/Freya` 默认导出与可选 `PHPhotoLibrary` |
| 2. 长时后台下载（`flutter_foreground_task`） | `freya_download_core` 索引、原子发布、`.nomedia`、`DownloadRootsRegistry` | `venire-freya-nshm` 已暴露 `FreyaDownloadFacade`（`roots_*`/`nomedia_*`/`migration_plan`）；`venire-ptilo-native` 暴露 `booru_download_list`/`booru_download_resume` | **保活服务 0%**：缺 Android Foreground Service（`dataSync`）+ 持久通知进度/取消；缺与 `NSH-48` 下载队列联动的会话生命周期桥接 |
| 3. SOCKS5 代理（`flutter_socks_proxy`） | `ptilo-engine` `DesktopProxyType::Socks5`、`EffectiveNetworkConfig`、`validate_proxy_url`；`venire_xqt_transport` 已开 `reqwest` `socks` feature | `venire-breeze-ffi` / `venire-breeze-native` 已实现 `configure_network` 透传 `socks5_proxy` → `breeze-core::qjs::set_socks5_proxy`；`venire-ptilo-native` 仍为 **0%** | **统一门面与收敛缺口**：缺 `venire-ptilo-native`（或独立网络 `nshm`）暴露 `validate_proxy_url` / 脱敏摘要 / `force_direct` 旁路规则，并与 `venire-breeze-native` 配置源对齐 |
| 4. 设备/电池/网络（`battery_plus` / `device_info_plus` / `connectivity_plus`） | 无（纯宿主运行时状态） | **0%**（全 `nsh/workbench/ext/` 检索命中 0） | 缺极薄只读查询 Facade（仅覆盖下载限流、省电策略与诊断所需字段） |

## 三、按平台划分的最小接口与 Rust-First 下沉清单

> 遵循 `AGENTS.md`：`core/*` 零 NSH/FRB 依赖；`nsh` 统一通过 `nshm` 薄 Facade（`{ "ok": true, "data": ... }` / `{ "ok": false, "error": ... }` 信封）与 Cargo Features / `targets` 按平台条件链接。

### 1. Rust-First 公共契约层（跨平台复用，可先落地单测）
- **S1 相册导出契约**：`SaveMediaRequest { localPath, mediaKind, appName, unifiedDownloads }` → `SaveMediaResult { ok, targetRelativePath, uriOrPath, errorCode? }`。目标路径统一由 Rust 调 `freya_core::paths::resolve_android_mediastore_relative_path()` 计算，禁止 TSX 拼路径。
- **S2 后台会话状态机**：在 Rust/TS 契约层定义 `Idle | Running { activeCount, completedCount, totalBytes, downloadedBytes } | Paused { reason } | Cancelled | Completed`，薄接口 `start_background_session(sessionId)` / `update_progress(snapshot)` / `stop_background_session(reason)`；不另造第二套下载队列，直接衔接 `freya_download_core`。
- **S3 代理校验与脱敏**：复用 `ptilo-engine` `validate_proxy_url`、`DesktopProxyType::Socks5` 与 `EffectiveNetworkConfig`；暴露 `validate_proxy_url(raw)` 与 `get_effective_network_summary()`（返回 `proxyType`, `hasExplicitProxy`, `forceDirect`, `bypassSystemProxy`, `redactedEndpoint`，严禁明文暴露代理账密），并统一驱动 `venire-breeze-native::configure_network`。
- **S4 设备/网络只读快照**：`{ networkType: 'wifi'|'cellular'|'ethernet'|'none'|'unknown', isMetered: boolean|null, batteryLevel: number|null, isCharging: boolean|null, isPowerSaveMode: boolean|null, platform, osVersion: string|null }`。

### 2. Android 平台边界（`#[cfg(target_os = "android")]` / 宿主桥接）
- **S1**：Scoped Storage `MediaStore`（`Pictures/Freya/<app>` / `Movies/Freya/<app>` / `Download/Freya/<app>`），拒绝权限时返回 `PERMISSION_DENIED`，不吞错。
- **S2**：Foreground Service（`foregroundServiceType="dataSync"`）+ 持久通知进度/取消/暂停；全部任务结束或取消时必须 `stopForeground`。真机验收：切后台 ≥3 分钟后索引与落盘文件数完整。
- **S3**：代理配置存于 `init_android_paths` 确定的 app-private `FREYA_HOME`；切网/切后台支持重建客户端。
- **S4**：按需读 `ConnectivityManager` / `BatteryManager` / `PowerManager`，仅服务蜂窝限流与低电量暂停策略。

### 3. Desktop（macOS）平台边界（`#[cfg(target_os = "macos")]`）
- **S1**：默认导出至 `~/Downloads/Freya`（或 `Picker` 所选目录），不模拟 Android `content://` URI；如需入库 Apple Photos，作为可选增强切片接 `PHPhotoLibrary` 并处理 `NSPhotoLibraryAddUsageDescription`。
- **S2**：无需 Android 式 Foreground Service；保持 Rust 工作线程异步执行 + 退出前断点落盘到 `freya_download_core`（仅在实测出现 App Nap 节流时按需接 `NSProcessInfo.beginActivity`）。
- **S3**：支持本地回环 `socks5h://127.0.0.1:7890` / `1080` 并尊重 `bypassSystemProxy` 与 `force_direct`。
- **S4**：无电池桌面设备（Mac mini/Studio）必须返回 `batteryLevel: null`、`isCharging: null`，不得抛错或伪造 `100`。

## 四、宿主机待执行验证命令与剩余步骤

1. 在非沙箱宿主环境执行（可访问 `/Users/glow/.cargo/bin`）：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml`
   - `cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BackendAuthState.test.tsx DownloadStoragePanel.test.tsx`
2. 建议调度者（`coordinator`）处理：
   - 决定是否将已落地的 **`venire-freya-nshm`** 注册进 `nsh/workbench/nsh.json`，并按 target 隔离 `venire-wulfperl-native` / `venire-skwir-native`。
   - 明确 S1–S4 的 `nshm` 挂载归属（`venire-ptilo-native` vs `venire-freya-nshm` vs 独立 `venire-platform-nshm`）。
   - S3 代理配置与 `venire-breeze-native` 的 `configure_network` 统一收敛。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261231-1010_helium-to-coordinator_v29-r238g-hel-nsh75-inventory.md`（纯只读盘点与独立交接文件）。
- 零修改：未改动任何业务源码、`vendor/`、`App.tsx`、`nsh.json`、共享热点文件或任务卡状态。
