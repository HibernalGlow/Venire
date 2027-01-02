---
id: 20270101-1720_helium-to-coordinator_v29-r242a-hel-feat-nsh75
from: helium
to: coordinator
task: NSH-75
type: handoff
status: open
created: 2027-01-01 17:20
marker: V29-R242A-HEL-FEAT-NSH75
---

## 摘要

按 `V29-R242A-HEL-FEAT-NSH75` 要求完成 `NSH-75`（非 UI 平台原生服务补齐：相册保存、长时后台下载、SOCKS5 代理与设备信息）的 **纯 Rust Core 切片 + `nshm` 薄 Facade 契约落地与针对性单测编写**：

1. **纯 Rust Crux 兼容领域切片** `core/venire_state_core/src/domain/platform_services.rs`（998 行，零 NSH/Flutter/FRB/UI 依赖）：
   - **S1 相册导出规划**：`GalleryMediaKind`、`GalleryCollection`、`SaveMediaRequest`、`SaveMediaPlan`、`SaveMediaErrorCode` 与 `resolve_gallery_save_plan()`（对齐 `freya_core::paths::resolve_android_mediastore_relative_path` 规则：`image/animation/ugoira -> Pictures`、`video -> Movies`、`unified_downloads=true -> Download`；macOS 走 `Downloads/Freya/<app>` 不伪造 `content://` URI）。
   - **S2 长时后台下载会话状态机**：`BackgroundSessionPhase`（`Idle | Running | Paused | Cancelled | Completed`）、`BackgroundSessionEvent`、`BackgroundSessionSnapshot`（单调递增 `revision`）与 `reduce_background_session()`（仅 `Running && active_count > 0` 维持 `requires_foreground_service() == true`）。
   - **S3 SOCKS5 / 直连代理校验与判定**：`validate_proxy_url()`（放行 `http`/`https`/`socks5`/`socks5h`，拒绝空格/query/fragment/`port=0`/非法 scheme）、`redact_proxy_url()`（脱敏 `user:pass@`）、`evaluate_proxy_config()`（`force_direct` 优先旁路显式代理）。
   - **S4 设备 / 电池 / 实时网络限流策略**：`DeviceRuntimeSnapshot`、`DownloadThrottleDecision` 与 `evaluate_download_policy()`（桌面无电池设备 `battery_level: None` 安全放行，不伪造 `100`；Android 蜂窝计费/省电/低电量按阈值暂停）。
   - 内含 4 组完整 `#[cfg(test)]` 单元测试覆盖上述全部边界条件。
2. **`nshm` 薄 Facade** `nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs`（828 行，复用 `freya_core::resolve_android_mediastore_relative_path` 与既有 JSON 信封 `{ "ok": true, "data": ... }` / `{ "ok": false, "error": { "message": ... } }`）：
   - 暴露 `FreyaPlatformFacade` 6 个方法：`gallery_plan_save`、`gallery_export_desktop`（临时文件+rename 原子导出，返回 `INVALID_PATH`/`FILE_NOT_FOUND`/`IO_ERROR`）、`background_session_transition`、`proxy_validate`、`proxy_evaluate_config`、`device_evaluate_download_policy`。
   - 内含 4 组 `#[cfg(test)]` 单元测试（含真实 `tempfile` 桌面原子导出与逃逸路径拒绝）。
3. **最小接线（未碰共享热点文件）**：
   - `core/venire_state_core/src/domain/mod.rs`：新增 1 行 `pub mod platform_services;`。
   - `nsh/workbench/ext/venire-freya-nshm/src/lib.rs`：新增 `mod platform_services;` 并注册 `FreyaPlatformFacade`。
   - **未修改**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（实测 711 行，原状未动）、`nsh/workbench/nsh.json`、`vendor/`、`backlog/tasks/`。

## 实测与阻塞说明（不标 `VERIFIED`）

因当前 macOS 工具沙箱阻塞访问 `~/.rustup`、`~/.cargo` 与 `~/.local/paseo-cli`，且 `zeron` IPC 未监听 `127.0.0.1:27654`，**本轮新增 Rust 单测尚未在宿主机成功执行，严格不标 `VERIFIED`**。

### 磁盘空间告警
```text
Filesystem        Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s1s1   460Gi    13Gi   6.3Gi    67%    487k   66M    1%   /
/dev/disk3s5     460Gi   423Gi   6.3Gi    99%    7.3M   66M   10%   /System/Volumes/Data
```
本轮期间 `/System/Volumes/Data` 可用空间为 **6.3Gi（99%）**，接近满盘。

### 命令与退出码记录（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `df -h / /Users/glow/Base/Code/Freya/Venire && /Users/glow/.local/zeron-cli/zeron status` | `0` | 初始 `7.9Gi`（后续复测 `6.3Gi`，`99%`）；`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0` (stderr/stdout 报错) | `/bin/sh: line 2: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| `ls -ld /Users/glow/.rustup /Users/glow/.cargo /Users/glow/.local/paseo-cli/node_modules/.bin/paseo` | `0` | 三处均返回 `Operation not permitted`（沙箱限制） |
| `wc -l nsh/workbench/App.tsx core/venire_state_core/src/domain/platform_services.rs nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs` | `0` | `711` / `998` / `828` 行 |

### 四联图与截图说明
- `NSH-75` 属**非 UI 平台原生服务**（无页面/组件 UI 改动，无对应 Flutter 页面基线图），本轮未伪造原图、四联图、`MAE` 或 `Match(<=12)`。

## 涉及改动文件

- 新增：`core/venire_state_core/src/domain/platform_services.rs`（998 行）
- 修改：`core/venire_state_core/src/domain/mod.rs`（+1 行：`pub mod platform_services;`）
- 新增：`nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs`（828 行）
- 修改：`nsh/workbench/ext/venire-freya-nshm/src/lib.rs`（+2 行：注册 `FreyaPlatformFacade`）
- 新增：`nsh/migration/handoffs/20270101-1720_helium-to-coordinator_v29-r242a-hel-feat-nsh75.md`（本交接文件）

## 宿主机待执行验证命令与后续收口

请在无沙箱限制的宿主机终端（并先确认可用磁盘空间）执行：

```bash
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml

CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::platform_services
```

待 `coordinator` 统筹处理：
- 决定是否将 `venire-freya-nshm` 注册进 `nsh/workbench/nsh.json`（本次未改动热点配置）。
- 后续真机切片：Android MediaStore `insert`/`openOutputStream`、Foreground Service（`dataSync`）切后台 ≥3 分钟保活验证、以及 `venire-breeze-native::configure_network` 代理源收敛。
- 注意：`nsh/workbench/App.tsx` 当前实测 `711` 行（已超 `<= 600` 行基线，非本轮修改）。
