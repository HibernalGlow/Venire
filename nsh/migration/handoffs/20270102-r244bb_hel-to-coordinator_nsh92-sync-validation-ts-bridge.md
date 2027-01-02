---
id: 20270102-r244bb_hel-to-coordinator_nsh92-sync-validation-ts-bridge
from: v29-r244bb-hel
to: coordinator
task: NSH-92
marker: V29-R244BB-HEL-IMP-NSH92
type: handoff
status: open
created: 2027-01-02 03:25
---

## 摘要

延续 `V29-R244N`，本轮核验 `venire-breeze-ffi` / `venire-breeze-native` / `core/venire_state_core/src/domain/rossi_sync_config.rs` / `vendor/rossi/rust/rquickjs_playground/Cargo.toml` 现状，补齐 TS 侧缺失的 `validateCloudSync` 薄桥接与脱敏预检适配器，并补齐针对性 Bun 单元测试。

**状态结论**：严格保持 **`In Progress`（NOT `VERIFIED`）**——当前磁盘 `/System/Volumes/Data` 仅剩 **`2.1Gi`（100%）**，严禁执行重型 Cargo/NSH 构建，也未删除任何大目录（`nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`）。

## 任务卡与依赖核查

- 任务卡：`backlog/tasks/nsh-92 - Rust-内核裁剪与-venire-breeze-nshm-移除-windcore-与-ObjectBox-保留-QJS-与-WebDAV-S3-云同步.md`
  - `ordinal: 92000` | `milestone: m-2` | `priority: high` | `status: In Progress` | `dependencies: [NSH-91]`
  - AC 现状：
    - `#1` 待核：`vendor/rossi/rust/rquickjs_playground/Cargo.toml:98` 已确认 `axum = "0.8.9"` 位于 `[dev-dependencies]`，全套单测仍待后续非受限磁盘环境复跑。
    - `#2` / `#3` / `#4` 已勾（本轮核对 `nsh/workbench/ext/venire-breeze-ffi/Cargo.toml` 确为 `default-features = false, features = ["qjs-runtime", "decode", "db-core", "breeze-sync"]`，无 `windcore` / `legacy-objectbox` / `archive-pack` / `breeze-server` / `wulfperl` / `axum`）。

## 本轮实际发现与代码变更

- **发现缺口**：
  - `nsh/workbench/src/rossiBackend.ts`（`1050` 行，已超 1000 行上限，本轮不继续堆叠）在 `NativeBreezeFacade` 声明了 `validateCloudSync(settingJson: string): string`，但全仓无任何 TS 包装器消费 `V29-R244N` 新增的 `valid` / `endpointDisplay` / `serverModeRejected` / `issues` 字段，也无 `breeze-server` 前置拦截。
- **新增文件**：
  1. `nsh/workbench/src/rossiCloudSync.ts`（`153` 行，纯 TS 零依赖）：
     - 定义 `RossiCloudSyncValidationReport`（对齐 `core/venire_state_core/src/domain/rossi_sync_config.rs` 与 `venire-breeze-ffi/src/sync_ops.rs`）。
     - `validateRossiCloudSync(facade, cfg)`：委托 `facade.validateCloudSync`，失败闭环（缺桥接 / 非法 JSON / 异常均返回 `ok: false`）。
     - `precheckCloudSyncBeforeRun(facade, cfg)`：显式拒绝 `breeze-server` / `server` / `breezeserver` 远程代理模式（即使旧宿主误报 `configured: true` 也会强制失败闭环），并阻断不完整配置进入网络调用。
     - `redactCloudSyncEndpoint(raw)`：防御性剥离 URL userinfo 与 query/fragment 令牌。
     - `containsSecretFieldKey(value)`：断言输出不含 `password` / `secretKey` / `accessKey` / `token` / `authorization`。
  2. `nsh/workbench/src/rossiCloudSync.test.ts`（`125` 行）：
     - 4 项单测覆盖 URL 脱敏、WebDAV/S3 合法报告与零凭据泄露、`breeze-server` 与缺字段预检拒绝、以及缺桥接/异常/非法 JSON 闭环。
- **未改动热点**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`、`nsh/workbench/src/rossiBackend.ts`。

## 实测验证结果

- **磁盘空间（`df -h /Users/glow/Base/Code/Freya/Venire`，exit `0`）**：
  ```text
  /dev/disk3s5   460Gi   427Gi   2.1Gi   100%    7.4M   22M   25%   /System/Volumes/Data
  ```
- **Zeron CLI（`/Users/glow/.local/zeron-cli/zeron status`，exit `0`）**：
  - `Engine: running (pid 82803)`
  - `IPC: not listening on 127.0.0.1:27654`
- **Bun 单元测试（exit `0`）**：
  ```bash
  /opt/homebrew/bin/bun test nsh/workbench/src/rossiCloudSync.test.ts nsh/workbench/src/rossiQueryClient.test.ts
  ```
  - 实测：**`8 pass, 0 fail, 40 expect() calls`**（`53.17s`）
    - `rossiCloudSync.test.ts`: 4 pass
    - `rossiQueryClient.test.ts`: 4 pass
- **行数检查（`wc -l`）**：
  - `nsh/workbench/src/rossiCloudSync.ts`: `153`
  - `nsh/workbench/src/rossiCloudSync.test.ts`: `125`
  - `nsh/workbench/src/rossiSyncState.ts`: `174`
  - `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`: `255`
  - `nsh/workbench/ext/venire-breeze-ffi/Cargo.toml`: `41`
  - `nsh/workbench/ext/venire-breeze-native/Cargo.toml`: `12`

## 复用既有截图证据（本轮未伪造新图）

- 复用 `nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_desktop_dark_4panel.png`（来自 `20270102-0555_v29-r240t-hel-to-coordinator_nsh96-verify.md` 实测：桌面 `MAE=20.16`、`Match(<=12)=60.2%`；移动端 `MAE=30.45`、`Match(<=12)=46.2%`）。
- 本轮因磁盘 `2.1Gi`（100%）、Zeron IPC 未监听（`127.0.0.1:27654`）与 `AGENTS.md` 桌面隔离约束，未重跑 NSH 截图与 `compare_parity.py`。

## 未验证项与阻塞路径

1. **Cargo/Rust 测试与构建**：`/System/Volumes/Data` 仅剩 `2.1Gi`（100%），未跑 `cargo test`（含 `rossi_sync_config`、`venire-breeze-ffi`、`rquickjs_playground` AC `#1`）与 `cargo build`。
2. **NSH 真机截图与四联图重采**：受磁盘 `2.1Gi` 与 Zeron IPC 未监听阻塞，未生成本轮新截图。
3. **后续建议**：待磁盘空间释放后，在非沙箱 Paseo 终端补跑 `venire_state_core` / `venire-breeze-ffi` / `rquickjs_playground` 单测及 `nsh test`。
