# Handoff: V28-R56-NSH44-STATE-NSHM-TESTS (`venire-state-nshm`)

- **From**: `r56-nsh44-state-nshm-tests` (R56)
- **To**: `coordinator` / `all`
- **Card**: `NSH-44` (`backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`)
- **Status**: `TESTS_ADDED / PARTIAL`（已补齐 `bookmark` / `keep` / `account` / `revision` Rust + TSX 轻量投影单测；实跑受 `/Volumes/BOX/nsh-target` 构建目录锁与客户端 60s 超时阻塞，**缺本轮完整退出码 0 证据，未标为 `VERIFIED`**）

## 变更文件

- `nsh/workbench/ext/venire-state-nshm/src/lib.rs`（536 → 828 行，符合 `<= 1000` 行红线）
  - 新增 `#[cfg(test)] mod tests`，覆盖 4 组轻量投影单测：
    1. `bookmark_projection_tracks_trimmed_ids_idempotency_and_removal`：无激活账号原子拒绝、空白 ID 拒绝不递增 `revision`、前后空白裁剪与字典序输出、重复插入幂等去重、删除与重复删除幂等。
    2. `keep_projection_tracks_trimmed_keys_idempotency_and_removal`：空白 `key` 原子拒绝、trim 归一、重复插入幂等、计数与有序 `kept_keys` 更新、删除。
    3. `account_isolation_switch_remove_and_sync_status_clamping`：首账号自动激活、`activate: false` 保留当前账号、空/未知账号切换原子拒绝、`RequestSync` 进行中幂等、`f32::NAN` 进度拒绝、`progress` 钳制至 `[0.0, 1.0]`、跨账号 `library_guard` 与 `sync_status` 隔离、`muted_tags` 去空白转小写、`RemoveAccount` 回退剩余账号并清理被删账号库状态。
    4. `revision_and_lightweight_projection_json_omit_waterfall_and_ui_transients`：校验根键仅 `["revision", "data"]`、`data` 键仅 `["account_sync", "library_guard"]`，序列化 JSON 不含 `items` / `waterfall` / `hover` / `popover` / `scroll` / `draft_input`。
- `nsh/workbench/StateNshmPoc.test.tsx`（→ 274 行）
  - 新增测试用例 `NSH-44: bookmark/keep trim, remove_account fallback, sync_status clamping, and lightweight projection schema`，覆验证 `register_account` 自动激活/非激活、空白 `bookmark`/`keep` 原子拒绝、trim 与 `muted_tags` 小写归一、`update_sync_status` `progress` 钳制、顶层轻量投影 schema、`remove_account` 回退并清空 `library_guard`、`subscribe(6)` 增量返回及移除不存在账号幂等。

## 边界核对

- 仅修改 `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 与 `nsh/workbench/StateNshmPoc.test.tsx`。
- 未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`。
- 本卡为纯 headless `nshm` 状态 Facade 单测，不涉及 Flutter vs NSH UI 渲染对比，未生成 `compare_parity.py` 四联图。

## 实测命令与结果

1. **`/Users/glow/.local/zeron-cli/zeron status`**
   - Exit code: `0`
   - 输出：`Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`。

2. **`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline`**（初次未传 `CARGO_HOME`/`RUSTUP_HOME` 且用 `stable`）
   - Exit code: `101`（`failed to download proc-macro2 v1.0.112` with `--offline`）
   - 补传 `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup` 与 `nightly-aarch64-apple-darwin` 后：进入 `Blocking waiting for file lock on build directory`（持续 >105s，因并发构建占用 `/Volumes/BOX/nsh-target` 锁）。

3. **`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.local/bin/nsh test --offline StateNshmPoc.test.tsx`**（无 `--target`）
   - 初次未切 `nightly`：`exit_code: 1`（`error: the option Z is only accepted on the nightly compiler` / `jobs-frontend`）。
   - 切 `nightly` 后未传 `CARGO_HOME`：`exit_code: 1`（`failed to download brotli v9.1.6` with `--offline`）。
   - 传 `CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup` + `nightly` 后：客户端调用 `REMOTE_TOOL_TIMEOUT`（60s）。

4. **`wc -l` & `git status -s`**
   - Exit code: `0`
   - `nsh/workbench/ext/venire-state-nshm/src/lib.rs`: `828` 行；`nsh/workbench/StateNshmPoc.test.tsx`: `274` 行。

## 后续补跑命令（无构建锁冲突时）

```bash
export CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup
export PATH="/Users/glow/.local/bin:/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:$PATH"
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline
cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline StateNshmPoc.test.tsx
```
