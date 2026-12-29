---
id: 20261229-r87_hel-nsh75-platform-slice
from: helium
to: coordinator
task: NSH-75
type: handoff
status: open
created: 2026-12-29 07:45
---

## 摘要

承接 `20261229-r72_hel-nsh73-75-audit.md`，以纯只读方式复核 `NSH-75` 四项非 UI 平台原生服务（相册保存、后台下载、SOCKS5 代理、设备信息）在 `core/` 与 `nsh/` 侧的真实代码缺口，并按 **跨平台 Rust / `nshm` 公共层、Android 边界、macOS 边界** 拆出最小可执行切片。**结论**：`freya_core`（`AndroidMediaStoreTarget`）、`freya_download_core`（下载索引与原子文件发布）与 `ptilo-engine` / `venire_xqt_transport`（`DesktopProxyType::Socks5`、`validate_proxy_url`、`reqwest` `socks` feature）均已有可复用内核；而 `nsh/workbench/ext/`（含 `venire-ptilo-native`）对以上四项均仍为 **0% 桥接**。本次未改动任何源码、`vendor/`、`App.tsx` 或共享热点文件，未执行 `git commit`。

## 实测与验收证据

- **Zeron CLI 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出摘要：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **`AGENTS.md` / 约束检查**：
  - `nsh/workbench/App.tsx` 行数：`437` 行（满足 `<= 600` 行红线）。
  - `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`：均未修改。
  - `git commit`：未执行。
- **只读检索核验范围**：
  - `core/freya_core/src/paths.rs`：已确认 `AndroidMediaStoreCollection`、`AndroidMediaStoreTarget`、`resolve_android_mediastore_relative_path()`。
  - `core/freya_download_core/src/lib.rs`：已确认 `SharedMediaKind`、`SharedAssetEntry`、`SharedWorkDownloadIndex`、`roots`、`migration`、`nomedia`、`fs_ops`、`index`。
  - `core/ptilo_rust/crates/ptilo-engine/src/direct_config.rs`：已确认 `DesktopProxyType::Socks5`、`EffectiveNetworkConfig::explicit_proxy_url()` / `active_proxy_url()`（`force_direct()` 时主动旁路桌面代理，避免残留 `127.0.0.1:7890` 导致请求失败）。
  - `core/ptilo_rust/crates/ptilo-engine/src/network_diag.rs`：已确认 `validate_proxy_url()` 仅接受 `http` / `https` / `socks5` / `socks5h`，且校验非空 host、port > 0、无 whitespace / query / fragment。
  - `core/venire_xqt_transport/Cargo.toml`：第 13 行已开启 `reqwest` 的 `socks` feature。
  - `nsh/workbench/ext/`：目前含 `venire-bubbles-nshm`、`venire-novel-nshm`、`venire-ptilo-native`、`venire-reader`、`venire-skwir-native`、`venire-state-nshm`、`venire-wulfperl-ffi`、`venire-wulfperl-native`。检索 `socks5`、`foreground`、`battery`、`device_info`、`connectivity` 均命中 `0`。
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 与 `facades.rs`：已注册 `PtiloBackend`、`PtiloSearchFacade`、`PtiloArtworkFacade`、`PtiloDownloadFacade`（仅 `booru_download_list` / `booru_download_resume`）、`PtiloSystemFacade`（仅 `system_capabilities` / `dictionary_presets`），且已具备 `init_android_paths` / `android_path_status` 权限降级范式（`private_sandbox` ↔ `shared_authorized`）。
  - `nsh/packages/venire-ui/src/components/detail/.nsh/types/nsh/index.d.ts`：检索 `saveToPhotos` 命中 `0`（与 R72 一致，NSH `Photos` 仅用于读取，缺写入系统相册能力）。
- **未运行项 / 宿主待复跑**：本轮为纯只读核对与切片设计，未改动代码，未运行 `nsh check --offline` 或 cargo/单测；不标 `VERIFIED`。注：在执行对 `nsh/` 全目录的 `MediaStore` 递归检索时曾发生 25s 客户端超时（已改用 `nsh/workbench/ext/` 精确目录检索完成核对）。

## 一、四项缺口核对（`core/` vs `nsh/`）

| 能力域（对应 Flutter 插件） | `core/` 现有能力 | `nsh/` 现有能力 | 实际缺口 |
| --- | --- | --- | --- |
| 1. 相册保存（`gal`） | `freya_core::paths::resolve_android_mediastore_relative_path()` 已定义 `Pictures` / `Movies` / `Download` 分流规则（`image`/`animation`/`ugoira` → `Pictures`，`video` → `Movies`，其余或 `unified_downloads=true` → `Download`）；`freya_download_core` 有 `SharedMediaKind` 与 `atomic_copy_file` | `nsh/workbench/ext/` 无相册写入桥接；NSH 标准类型声明无 `saveToPhotos` | 缺平台原生写入通道（Android MediaStore `insert`/`openOutputStream`；macOS PhotoKit / `~/Downloads/Freya` 导出边界）、权限探测与批量结果回传 |
| 2. 后台下载（`flutter_foreground_task`） | `freya_download_core` 已实现索引、原子文件发布、`.nomedia` 保护与 `DownloadRootsRegistry`；`venire-ptilo-native` 已有 `booru_download_list` / `booru_download_resume` | 无保活/前景服务模块，无下载进度通知绑定 | 缺 Android Foreground Service（`dataSync` 类型）+ 持久通知进度更新/取消；macOS 无需 Android 式前景服务，只需明确进程后台节流与退出前断点落盘 |
| 3. SOCKS5 代理（`flutter_socks_proxy`） | `ptilo-engine/src/direct_config.rs` 已实现 `DesktopProxyType::Socks5`（`socks5h://{host}:{port}`）与 `active_proxy_url()`；`network_diag.rs` 已有 `validate_proxy_url()`；`venire_xqt_transport` 已开启 `reqwest` `socks` feature | `venire-ptilo-native` 未暴露代理配置/校验/诊断 Facade（命中 `0`） | 缺 `nshm` 薄 Facade（读取/更新/校验/诊断脱敏）、以及下载/同步链路是否统一走同一套 `EffectiveNetworkConfig` 的收敛门禁 |
| 4. 设备信息（`battery_plus` / `device_info_plus` / `connectivity_plus`） | 无（纯宿主运行时状态） | `nsh/workbench/ext/` 无相关模块（命中 `0`） | 缺极薄只读查询 Facade（仅限下载限流、省电策略与诊断日志所需字段，避免重型插件全量搬迁） |

## 二、按平台分层的最小可执行切片

> 架构铁律：遵循 `AGENTS.md` —— `core/*` 零 NSH 依赖；`nsh/` 通过薄 `nshm` Facade 暴露能力，复用 `venire-ptilo-native/src/lib.rs` 中已验证的 `init_android_paths` 权限降级与 `facades.rs` 的 `{ "ok": true/false, ... }` 统一信封规范。

### 切片 S1：相册保存（Gallery Save）

- **公共契约层（Rust / `nshm`）**：
  - 定义最小请求/响应契约：`SaveMediaToGalleryRequest { localPath, mediaKind, appName, unifiedDownloads }` → `SaveMediaToGalleryResult { ok, targetRelativePath, uriOrPath, errorCode? }`（复用 `freya_core::paths::resolve_android_mediastore_relative_path()` 计算目标目录，严禁 TSX 自行拼接路径）。
- **Android 边界**：
  - 使用 Scoped Storage `MediaStore` 写入（无需传统 `WRITE_EXTERNAL_STORAGE`）；`mediaKind` 经 `freya_core` 映射至 `Pictures/Freya/<app>`、`Movies/Freya/<app>` 或 `Download/Freya/<app>`。
  - 写入失败或拒绝权限时，返回结构化错误码（如 `PERMISSION_DENIED` / `FILE_NOT_FOUND` / `IO_ERROR`），不降级静默吞错。
  - 真机验收需覆盖 Android 10+（无权限写入自身条目）与批量导出失败项汇总。
- **macOS 边界**：
  - **最小可用方案**：默认导出到 `freya_core::paths::resolve_default_downloads_root()`（`~/Downloads/Freya`）或用户经 NSH `Picker` 选定目录；若需真正入库 Apple Photos，作为可选增强切片通过原生 `PHPhotoLibrary` 实现并处理 `NSPhotoLibraryAddUsageDescription` 权限弹窗，未授权时明确返回 `PERMISSION_DENIED`。
  - 桌面端不模拟 Android MediaStore `content://` URI。

### 切片 S2：长时后台下载与保活（Background Download）

- **依赖前提**：衔接 `NSH-48` 下载队列（`freya_download_core` 索引 + 原子发布）；`NSH-75` 本身不另造第二套下载队列。
- **公共契约层（Rust / `nshm`）**：
  - 最小生命周期状态机：`Idle | Running { activeCount, completedCount, totalBytes, downloadedBytes } | Paused { reason } | Cancelled | Completed`。
  - 控制接口只暴露极薄信号：`start_background_session(sessionId)`、`update_progress(snapshot)`、`stop_background_session(reason)`。
- **Android 边界**：
  - 仅在有活跃下载任务时启动 Foreground Service（`foregroundServiceType="dataSync"`），绑定 NSH/系统通知显示进度与「取消/暂停」动作。
  - 遵循 `NSH-42` 移动端约束：用户授权后不因切后台被系统立即回收；任务全部结束/取消时必须 `stopForeground` 释放常驻通知。
  - 真机验证口径：切后台 ≥3 分钟后回来校验 `freya_download_core` 索引完整性与已落盘文件数。
- **macOS 边界**：
  - macOS 不需要 Android 式 Foreground Service；最小边界为保持 Rust 工作线程异步执行 + 防止 App Nap（如后续实测出现节流再按需接入 `NSProcessInfo.beginActivity`）+ 应用退出前将未完成任务状态持久化到 `freya_download_core`。

### 切片 S3：自定义 SOCKS5 / 直连代理收敛（SOCKS5 Proxy）

- **公共契约层（Rust / `nshm`）**（**建议最优先启动，不依赖真机权限**）：
  - 直接复用 `ptilo-engine/src/direct_config.rs` 的 `DesktopProxyType::Socks5`、`EffectiveNetworkConfig` 与 `network_diag::validate_proxy_url()`。
  - 在 `venire-ptilo-native` 侧暴露极薄只读/校验 Facade（对齐 `facades.rs` 信封）：
    - `validate_proxy_url(raw)`：返回标准化结果与错误原因（拒绝 whitespace、query、fragment、非法 scheme 或 port=0）。
    - `get_effective_network_summary()`：返回脱敏摘要（`proxyType`、`hasExplicitProxy`、`forceDirect`、`bypassSystemProxy`、`redactedEndpoint`，**禁止在诊断日志或摘要中明文暴露代理账密**）。
    - `run_network_diagnostics(params_json)`：透传至既有 `ptilo-engine` 诊断入口（后续由 `Neon` 对齐 `venire_xqt_transport` 与下载链路）。
- **Android 边界**：
  - 代理配置写入 app-private `FREYA_HOME` 下的既有配置库（复用 `init_android_paths` 确定的隔离路径）；切后台/切网后支持重新构建/刷新代理客户端。
  - 注意：`force_direct() == true` 时桌面/显式 SOCKS5 代理不生效（与 `direct_config.rs` 第 413 行一致），UI 需明示生效优先级。
- **macOS 边界**：
  - 支持读取本地回环代理（如 `socks5h://127.0.0.1:7890` / `1080`），并尊重 `bypassSystemProxy`；无系统级权限依赖，可在宿主单测直接覆盖参数校验、脱敏与 `force_direct` 旁路逻辑。

### 切片 S4：设备 / 电池 / 实时网络状态（Device / Battery / Connectivity）

- **最小字段集（只读、按需查询，不做全量设备指纹采集）**：
  - `networkType`: `'wifi' | 'cellular' | 'ethernet' | 'none' | 'unknown'`
  - `isMetered`: `boolean | null`
  - `batteryLevel`: `number | null`（0–100）
  - `isCharging`: `boolean | null`
  - `isPowerSaveMode`: `boolean | null`
  - `platform`: `'android' | 'macos' | 'ios' | 'windows' | 'linux' | 'unknown'`
  - `osVersion`: `string | null`
- **Android 边界**：
  - 通过 `ConnectivityManager` / `BatteryManager` / `PowerManager` 读取只读状态，仅用于下载限流（如蜂窝网暂停大图批量下载）与低电量策略。
- **macOS 边界**：
  - `isMetered` 默认 `false`（或 `null`）；桌面无电池设备（Mac mini / Studio 等）必须返回 `batteryLevel: null`、`isCharging: null`，不得抛异常或伪造 100%。

## 三、推荐执行顺序与风险边界（`Helium` vs `Neon`）

1. **P0（纯契约/零真机阻塞，可由 `Helium` 先做）**：
   - **S3 参数校验与脱敏边界单测 + TS 契约**：补齐 `DesktopProxyType::Socks5` / `validate_proxy_url` / `force_direct` 旁路规则的 TS 契约与 `nsh/test` 单测。
   - **S4 极薄只读查询契约与 mock 单测**：覆盖桌面无电池（`null`）、未知网络、计费网络判定。
   - **S1/S2 契约定义**：与 `freya_core::paths::AndroidMediaStoreTarget`、`freya_download_core::SharedMediaKind` 对齐。
2. **P1（需 `NSH-60` 规范确认 + 原生/跨层能力，交由 `Neon`）**：
   - **S3 统一代理收敛**：将 `venire-ptilo-native` 薄 Facade 与 `venire_xqt_transport` / `ptilo-network` 收敛为同一真源。
   - **S1 原生相册写入**：Android `MediaStore` + macOS `Downloads/Freya` / 可选 PhotoKit。
   - **S2 Android Foreground Service**：衔接 `NSH-48` 下载队列并做真机切后台验证。
3. **关键风险与约束**：
   - **严禁违反 `AGENTS.md`**：不改 `vendor/`、不扩 `App.tsx`（保持 `<= 600` 行，当前 `437` 行）、不碰共享热点 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
   - **不要把桌面端强行模拟 Android API**：MediaStore 与 Foreground Service 是 Android 特有机制，macOS 端保持轻量原生边界。

## 四、单测与验收口径

- **单测约束**：NSH/TS 单测**严禁任何 `node:*` 导入**，统一只从 `nsh/test` 导入 `test` 与 `expect`。
- **宿主待跑命令**（后续落地实现切片时由宿主或 Zeron 执行）：
  - `nsh check --offline`
  - 对应 `nsh/workbench/*Nsh75*.test.ts`（`nsh/test`）
  - 涉及 Rust 桥接改动时：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test`
- **最小覆盖用例清单**：
  - S1：`image`/`animation`/`ugoira` → `Pictures`、`video` → `Movies`、`unifiedDownloads=true` → `Download`；权限拒绝返回明确错误码。
  - S2：后台会话状态机合法迁移、全部任务完成/取消后必须停止前景通知。
  - S3：`socks5://`、`socks5h://`、`http://`、`https://` 合法放行；空格/query/fragment/`port=0`/`ftp://` 拒绝；`force_direct=true` 旁路显式代理；含账密 URL 脱敏。
  - S4：macOS 无电池返回 `null`、Android 计费网络/低电量策略阈值判断。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r87_hel-nsh75-platform-slice.md`（纯只读核对与平台切片 handoff，未改动任何业务源码、测试或共享热点文件）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待 `coordinator` 确认 `NSH-60` 的统一 `nshm` 模块命名约定（决定 S1–S4 是挂载在 `venire-ptilo-native` 还是独立 `venire-platform-nshm`）。
- [ ] 待 `coordinator` 安排 `Helium` 优先认领 S3/S4 纯契约与 `nsh/test` 单测切片，`Neon` 承接 S1/S2/S3 原生与跨层收敛切片。
- [ ] 若后续需要更新 `NSH-75` 任务卡或 `nsh/migration/ledger/`，请由 `coordinator` 统一合入。
