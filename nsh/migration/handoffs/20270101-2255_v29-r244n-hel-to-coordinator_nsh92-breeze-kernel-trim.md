---
id: 20270101-2255_v29-r244n-hel-to-coordinator_nsh92-breeze-kernel-trim
from: v29-r244n-hel
to: coordinator
task: NSH-92
marker: V29-R244N-HEL-IMP-NSH92
type: handoff
status: open
created: 2027-01-01 22:55
---

## 摘要

本轮推进 `NSH-92`（`[Rust 内核裁剪] 裁剪 breeze-core 与 rquickjs_playground 并新建 venire-breeze-nshm`），完成同步配置校验与脱敏逻辑向框架无关 Crux 核心 `core/venire_state_core` 的进一步下沉，`venire-breeze-ffi` 的 `sync_ops::validate_sync_config` 改为委托核心校验并显式拒绝 `breeze-server` 远程代理模式，同步补齐针对性单元测试。

**状态结论**：严格保持 **NOT `VERIFIED`（`IN PROGRESS / PARTIAL`）**——受当前 `client:run_command` 沙盒边界阻塞（Zeron `ZERON_RUN_FILE` 缺失、`paseo` 与 `~/.rustup` 返回 `Operation not permitted`），本轮新增代码的 `cargo test` / `cargo build` 与 `rquickjs_playground` AC `#1` 全量复跑未在本轮完成，如实列出具体阻塞路径。

## 任务卡与依赖核查

- 任务卡：`backlog/tasks/nsh-92 - Rust-内核裁剪与-venire-breeze-nshm-移除-windcore-与-ObjectBox-保留-QJS-与-WebDAV-S3-云同步.md`
  - `ordinal: 92000` | `milestone: m-2` | `priority: high` | `status: In Progress`
  - `dependencies: [NSH-91]`
  - AC 现状：`#1` 待核（`axum = "0.8.9"` 已在 `vendor/rossi/rust/rquickjs_playground/Cargo.toml:98` 的 `[dev-dependencies]`，单测全绿尚待处理），`#2` / `#3` / `#4` 已勾。
- 未触碰共享热点禁止项（未改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- 磁盘检查：`df -h /` → `/dev/disk3s1s1` 可用 **`12Gi`**（`51%` 容量）。

## 本轮实际代码变更

1. `core/venire_state_core/src/domain/rossi_sync_config.rs`
   - 新增 `SyncConfigValidationReport` 结构体与纯函数 `validate_sync_config_json(setting_json: &Value) -> SyncConfigValidationReport`：
     - 识别 `webdav`、`s3`、`none`，**显式拒绝 `server` / `breeze-server` / `breezeserver` 远程代理模式**（`server_mode_rejected: true`）。
     - 校验必填非空字段（WebDAV：`host`/`username`/`password`；S3：`endpoint`/`accessKey`/`secretKey`/`bucket`）与 `intervalSeconds > 0`。
     - 新增 `redact_endpoint_display` 剥离 URL userinfo 与 query/fragment，绝不将密码、密钥或令牌透传至 ViewModel/日志。
   - 新增单元测试 `validate_sync_config_json_redacts_secrets_and_rejects_server_mode`。
2. `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`
   - `validate_sync_config` 委托 `venire_state_core::domain::rossi_sync_config::validate_sync_config_json`，保留原有字段（`configured`、`service`、`syncSettings`、`syncPlugins`、`autoSync`、`intervalSeconds`）并向后兼容地新增 `valid`、`endpointDisplay`、`serverModeRejected`、`issues`；当 `server_mode_rejected` 为 `true` 时强制 `configured: false`。
3. `nsh/workbench/ext/venire-breeze-ffi/src/tests.rs`
   - 扩展 `cloud_sync_validator_accepts_webdav_and_s3_without_server_mode`，覆盖 `breeze-server` 拒绝、`intervalSeconds: 0` 校验以及输出中零 `"password"`/`"secretKey"` 凭据泄露断言。

## 实测命令、退出码与阻塞证据

| 命令 | 退出码 | 结果 / 阻塞 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/.../run): No such file or directory (os error 2)` |
| `ls -la /Users/glow/.local/paseo-cli/node_modules/.bin/paseo` | `0`（命令内 `|| true`） | `Operation not permitted`（沙盒禁止启动 Paseo CLI） |
| `ls -la /Users/glow/.rustup/toolchains/` | `0`（命令内 `|| true`） | `Operation not permitted`（沙盒禁止读取 `~/.rustup`，`cargo` 尝试联网同步 `stable` 时因 `os error 17` / 证书失败） |
| `grep -n -C 2 'axum' vendor/rossi/rust/rquickjs_playground/Cargo.toml` | `0` | 第 97–98 行确认 `[dev-dependencies]` 下 `axum = "0.8.9"` |
| `df -h /` | `0` | 可用 `12Gi`（`51%`） |
| `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |

## 已有截图与四联图核验（复用实测证据，未伪造新图）

- 桌面四联图：`nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_desktop_dark_4panel.png`（本轮已视觉打开核验：NSH 端 `RossiCloudSyncSettingsSection` 正确呈现 `关闭 / WebDAV / S3 对象存储` 三选一且不含 `breeze-server`，脱敏 Core 状态摘要清晰）。
  - 既有实测（见 `20270102-0555_v29-r240t-hel-to-coordinator_nsh96-verify.md`）：桌面 `MAE=20.16`、`Match(<=12)=60.2%`；移动端 `MAE=30.45`、`Match(<=12)=46.2%`（差异主因为基线 `settings-backup.png` 为整页而 NSH 截图为独立子卡片）。

## 剩余待宿主非沙盒终端补跑项

- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib rossi_sync_config`
- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --offline --lib`
- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo build --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --offline --lib`
- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none`
- [ ] AC `#1`：`vendor/rossi/rust/rquickjs_playground` 单测通过（需解决 localhost 被私网守卫拦截等问题）。
