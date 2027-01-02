---
id: 20270101-2222_helium-to-coordinator_v29-r244n-hel-imp-nsh75
from: helium
to: coordinator
task: NSH-75
type: handoff
status: open
created: 2027-01-01 22:22
marker: V29-R244N-HEL-IMP-NSH75
---

## 摘要

承接 `V29-R242A-HEL-FEAT-NSH75`，按架构铁律完成 `NSH-75`（非 UI 平台原生服务补齐：相册保存、后台下载、SOCKS5 代理与设备信息）的 **单源收敛（消除 `nshm` 重复逻辑）+ TypeScript 薄契约层 + `nsh/test` 针对性单测闭环**：

1. **`venire-freya-nshm` 单源收敛至 `core/venire_state_core`（消除重复实现）**：
   - `nsh/workbench/ext/venire-freya-nshm/Cargo.toml`：新增依赖 `venire_state_core = { path = "../../../../core/venire_state_core" }`。
   - `nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs`：由 **828 行**（原重复实现了 `BackgroundSnapshot`、`reduce_session`、`validate_proxy` 与下载限流策略）瘦身为 **396 行薄适配层**，100% 委托调用 `venire_state_core::domain::platform_services::{reduce_background_session, validate_proxy_url, evaluate_proxy_config, evaluate_download_policy}`，仅保留 JSON 信封适配、`freya_core::resolve_android_mediastore_relative_path` 路径复用与桌面端原子导出（`tmp -> rename`）。
2. **新增 NSH/TS 薄契约与适配器** `nsh/workbench/src/platformServicesContract.ts`（**245 行**）：
   - 完整对齐 `FreyaPlatformFacade` 6 个方法的输入/输出类型（`GallerySavePlan`、`GalleryExportResult`、`BackgroundSessionSnapshot`、`BackgroundSessionEvent`、`ProxyValidationResult`、`EffectiveProxySummary`、`DeviceRuntimeSnapshot`、`DeviceDownloadPolicyResult`）。
   - 提供 `parseEnvelope`、`createIdleBackgroundSession`、`requiresForegroundService`、`createPlatformServicesClient`；零 DOM/Node API 依赖。
3. **新增针对性 `nsh/test` 单元测试** `nsh/workbench/PlatformServices.test.ts`（**285 行**）：
   - 仅从 `nsh/test` 导入 `expect`/`test`，零 `node:*` 导入。
   - 覆盖 5 组用例：信封解析与畸形 JSON 容错、S1 相册导出规划与桌面路径逃逸拒绝、S2 后台会话 `revision` 单调递增与前景服务启停、S3 代理账密脱敏与 `forceDirect` 旁路优先级、S4 桌面无电池 `null` 安全与 Android 计费/低电量限流。
4. **未修改任何共享热点或边界文件**：
   - 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（实测 **755 行**，原状未动）、`nsh/workbench/nsh.json`、`vendor/`、`backlog/tasks/`。

## 实测证据与阻塞说明（严格不标 `VERIFIED`）

### 磁盘空间告警
```text
Filesystem        Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s1s1   460Gi    13Gi    13Gi    51%    487k  131M    0%   /
/dev/disk3s5     460Gi   416Gi    13Gi    98%    7.3M  131M    5%   /System/Volumes/Data
```
`/System/Volumes/Data` 当前可用空间为 **13Gi（98%）**。

### 命令与退出码记录（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（分别跑 `venire_state_core` 与 `venire-freya-nshm` `cargo test`） | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/.../run): No such file or directory (os error 2)` |
| `paseo --host 127.0.0.1:6767 workspace ls --json` / `workspace create` | `0`（stderr 报错） | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`（沙箱拦截） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::platform_services` | `0`（stdout 报错） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /opt/homebrew/opt/rustup/bin/cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `0`（stdout 报错） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PlatformServices.test.ts` | `0`（stdout 报错） | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesFacadeContract.test.ts` | `0`（stdout 报错） | 同上（`nsh 0.11.1` vs `nsh-core 0.12.0`） |
| `wc -l core/venire_state_core/src/domain/platform_services.rs nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs nsh/workbench/src/platformServicesContract.ts nsh/workbench/PlatformServices.test.ts nsh/workbench/App.tsx` | `0` | `998` / `396` / `245` / `285` / `755` 行 |

### 截图与四联图说明
- `NSH-75` 为**非 UI 平台原生服务**（无页面/组件 UI 改动，无对应 Flutter 页面基线图），本轮未伪造原图、四联图、`MAE` 或 `Match(<=12)`。

## 涉及改动文件

- 修改：`nsh/workbench/ext/venire-freya-nshm/Cargo.toml`（+1 行：依赖 `venire_state_core`）
- 重构：`nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs`（828 行 → 396 行薄适配层，单源委托 `venire_state_core::domain::platform_services`）
- 新增：`nsh/workbench/src/platformServicesContract.ts`（245 行）
- 新增：`nsh/workbench/PlatformServices.test.ts`（285 行）
- 保留（上轮已落地）：`core/venire_state_core/src/domain/platform_services.rs`（998 行）
- 新增：`nsh/migration/handoffs/20270101-2222_helium-to-coordinator_v29-r244n-hel-imp-nsh75.md`（本交接文件）

## 宿主机待执行验证命令

请在无沙箱限制且具备 `nsh 0.12.0` 的宿主机终端执行（并留意当前 `/System/Volumes/Data` 仅余 `13Gi` / `98%`）：

```bash
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::platform_services

CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml

nsh test --target macos --offline PlatformServices.test.ts
```

待 `coordinator` 统筹：
1. 升级 `build/nsh/nsh-latest` 至 `0.12.0`（或统一指向 `~/.nsh/bin/nsh`），解决 `nsh-core 0.12.0` 版本错配。
2. 决定是否将 `venire-freya-nshm` 注册进共享热点 `nsh/workbench/nsh.json`。
3. 真机切片收口：Android MediaStore `insert`/`openOutputStream`、Foreground Service（`dataSync`）切后台 ≥3 分钟保活验证、以及 `venire-breeze-native` 代理源收敛。
