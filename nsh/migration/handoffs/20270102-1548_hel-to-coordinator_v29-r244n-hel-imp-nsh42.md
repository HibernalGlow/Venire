# [V29-R244N-HEL-IMP-NSH42] Handoff — NSH-42 移动端适配闭环（代码落地 + 磁盘满阻塞记录）

- **From**: `hel`
- **To**: `coordinator`
- **Date**: `2027-01-02 15:48`
- **Task Tag**: `[V29-R244N-HEL-IMP-NSH42]`
- **Card**: `NSH-42` (`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`)
- **Status**: **BLOCKED — NOT VERIFIED**（构建因 `No space left on device (os error 28)` 失败，按磁盘告警要求停止等待处理）

## 1. 实际落地代码改动（未提交）

1. `core/venire_state_core/src/domain/mobile_adapt.rs`
   - 在 `AndroidFreyaEnvPlan` 中新增 `pub fallback_db_path: String`。
   - 对齐 `backlog/docs/specs/shared-data.md` (`doc-12`) 与 `venire-ptilo-native` 约定更新 `build_android_freya_env_plan()`：
     - `home = private_dir`
     - `fallback_db_path = "{private_dir}/ptilo_rust.db"`
     - `xdg_config_home = "{private_dir}/.config"`
     - `xdg_data_home = "{private_dir}/.local/share"`
     - 当 `has_storage_permission && !shared_root.trim().is_empty()` 时，`freya_home = valid_shared`、`storage_mode = SharedAuthorized`、`platform_override_root = Some(valid_shared)`；否则 `freya_home = private_dir`、`storage_mode = PrivateSandbox`、`platform_override_root = None`。
   - 同步更新单测 `android_env_plan_enforces_sandbox_and_rejects_invalid_paths` 断言。
2. `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`
   - 移除重复的 `build_android_freya_env_plan` 与 `validate_android_abs_dir` 实现，改为直接委托 `venire_state_core::domain::mobile_adapt::build_android_freya_env_plan`，保留本地薄封装（`freya_init_spec`、`fallback_db_path`、JSON 序列化）。
3. `nsh/workbench/ext/venire-state-nshm/src/mobile_adapt.rs`（新增）
   - 基于 `SessionRegistry<MobileAdaptState>` 封装 `mobile_adapt` 切片适配层（`create` / `dispose` / `dispatch` / `view` / `filter_tabs` / `normalize_tab` / `resolve_startup_tab_json`）及单测 `mobile_adapt_facade_isolates_sessions_and_tracks_revision`。
   - 已修复首轮编译中的 3 处 `Option<String>` 与 2 处多余外层 `.unwrap_or_default()` 问题（因磁盘满未重跑）。
4. `nsh/workbench/ext/venire-state-nshm/src/lib.rs`
   - 新增 `mod mobile_adapt;`。
5. `nsh/workbench/ext/venire-state-nshm/src/facade.rs`
   - 暴露 7 个 `StateFacade` 方法：`mobile_adapt_create`、`mobile_adapt_dispose`、`mobile_adapt_dispatch`、`mobile_adapt_view`、`mobile_adapt_filter_tabs`、`mobile_adapt_normalize_tab`、`mobile_adapt_resolve_startup_tab`。

## 2. 执行环境与真实命令结果

- Zeron CLI 状态：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`；`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- NSH 版本：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `nsh 0.11.1`（不兼容 `nsh-m3` 所需的 `0.12.0`）。
  - `/Users/glow/.nsh/bin/nsh` 为 `nsh 0.12.0 (7b4d3a7)`。
- 因 Zeron IPC 未监听，已创建独立 Paseo 工作区 `NSH-42 移动端适配闭环验证 (R244N)` 并运行以下验证（均显式指定 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `cargo test --manifest-path core/venire_state_core/Cargo.toml mobile_adapt --offline` | `101` | 未报错于 `mobile_adapt.rs`；被并行任务既有文件 `src/domain/bubbles/tests.rs:436:9` (`error[E0515]: cannot return value referencing temporary value`) 阻断 |
| `cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml android_ --offline` | `0` | **`test result: ok. 5 passed; 0 failed; 0 ignored; 0 measured; 31 filtered out; finished in 0.00s`** |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml mobile_adapt --offline`（首轮） | `101` | `src/mobile_adapt.rs` lines 80/90/96 `E0308`（已改为 `Some(...)`） |
| `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml mobile_adapt --offline`（次轮） | `101` | `src/mobile_adapt.rs` lines 94/102 `E0599`（多余外层 `.unwrap_or_default()`，**已修复但因磁盘满未重跑**） |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh42MobileParity.test.ts` | `1` | `Compiling quickjs-jit-sys v0.15.5` 报 **`No space left on device (os error 28)`** |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh42SafeArea.test.tsx` | `1` | 同上：`No space left on device (os error 28)` |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh42ShellContract.test.tsx` | `1` | 同上：`No space left on device (os error 28)` |

（`Nsh42EdgeCases.test.ts` 同样在构建 10 个 Rust crates 阶段被滚动输出覆盖，随后均因 `No space left on device (os error 28)` 失败。）

## 3. 磁盘空间告警（`df -h` 原始输出）

```text
Filesystem                                                                                       Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s1s1                                                                                  460Gi    13Gi   1.9Gi    88%    487k   20M    2%   /
devfs                                                                                           311Ki   311Ki     0Bi   100%    1.1k     0  100%   /dev
/dev/disk3s6                                                                                    460Gi   5.0Gi   1.9Gi    73%       5   20M    0%   /System/Volumes/VM
/dev/disk3s2                                                                                    460Gi   9.0Gi   1.9Gi    83%    1.1k   20M    0%   /System/Volumes/Preboot
/dev/disk3s4                                                                                    460Gi    84Mi   1.9Gi     5%     132   20M    0%   /System/Volumes/Update
/dev/disk1s2                                                                                    500Mi   6.0Mi   477Mi     2%       1  4.9M    0%   /System/Volumes/xarts
/dev/disk1s1                                                                                    500Mi   6.0Mi   477Mi     2%      40  4.9M    0%   /System/Volumes/iSCPreboot
/dev/disk1s3                                                                                    500Mi   3.3Mi   477Mi     1%     101  4.9M    0%   /System/Volumes/Hardware
/dev/disk3s5                                                                                    460Gi   427Gi   1.9Gi   100%    7.3M   20M   27%   /System/Volumes/Data
map auto_home                                                                                     0Bi     0Bi     0Bi   100%       0     0     -   /System/Volumes/Data/home
/dev/disk3s3                                                                                    460Gi   459Gi   1.9Gi   100%      68   20M    0%   /Volumes/Recovery
/dev/disk7s1                                                                                    3.1Gi   3.0Gi   105Mi    97%     574  1.1M    0%   /private/var/run/com.apple.security.cryptexd/mnt/com.apple.MobileAsset.MetalToolchain-v27.3.47.0.ZYzaXy
/dev/disk8s2                                                                                    1.9Ti   1.7Ti   131Gi    94%    1.4M  139M    1%   /Volumes/BOX
/dev/disk5s1                                                                                    160Gi    29Gi   131Gi    19%     71k  1.4G    0%   /Volumes/VenireBuild
devices -- file:///Users/glow/Library/Containers/com.apple.CoreDevice.CoreDeviceService/Data/   1.0Ti   1.7Gi   1.0Ti     1%       0  9.2E    0%   /Users/glow/Library/Developer/CoreDevice/DeviceFS
/dev/disk9s1                                                                                     98Mi    95Mi   3.1Mi    97%      27  4.3G    0%   /Volumes/NeriPlayer
/dev/disk10s2                                                                                   765Mi   765Mi     0Bi   100%    1.5k  4.3G    0%   /Volumes/QuarkCloudDrive
```

## 4. 未验证项与后续恢复步骤

- **未完成（阻塞于磁盘空间）**：
  1. 重跑 `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml mobile_adapt --offline`（外层 `.unwrap_or_default()` 已修）。
  2. 待并行任务修复 `core/venire_state_core/src/domain/bubbles/tests.rs:436:9` 后，重跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml mobile_adapt --offline`。
  3. 重跑 `/Users/glow/.nsh/bin/nsh test --target macos --offline`：`Nsh42EdgeCases.test.ts`、`Nsh42MobileParity.test.ts`、`Nsh42SafeArea.test.tsx`、`Nsh42ShellContract.test.tsx`。
  4. 采集任务隔离目录 `nsh/migration/screenshots/r244n_nsh42/` 下的移动端 NSH 截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 与 `nsh/migration/screenshots/flutter_latest/ptilo/mobile/` 基线生成四联对照图并记录实测 `MAE` / `Match(<=12)`。
- **未修改共享热点文件**：未动 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及 `App.tsx`。
- **备注**：外接卷 `/Volumes/VenireBuild` 当前有 `131Gi` 可用空间，如需迁移目标目录或清理 `/System/Volumes/Data`（仅剩 `1.9Gi`）请由调度者决定。
