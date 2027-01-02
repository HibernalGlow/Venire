# Handoff: V29-R243Y-HEL-GIT-COMMIT — Venire 工作区分类提交

- **Date**: 2027-01-01 20:18 PST
- **Unique Marker**: `[V29-R243Y-HEL-GIT-COMMIT]`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（沿用仓库既有提交作者身份；当前沙箱环境 `~/.gitconfig` 不可读，通过 `-c user.name` / `-c user.email` 显式对齐，未添加任何 Agent/AI 署名）
- **Disk Space (`df -h`)**:
  - `/dev/disk3s1s1` (`/`): 总量 `460Gi`，已用 `13Gi`，可用 `3.5Gi`（`79%`）
  - `/dev/disk3s5` (`/System/Volumes/Data`): 总量 `460Gi`，已用 `427Gi`，可用 `3.5Gi`（`100%`）
  - 严格遵守低磁盘约束，未触发任何 Cargo/nsh 构建或截图采样。
- **Zeron Status**: `Engine: running (pid 69143)`，`Mode: synced`，`Auth: signed in as 3090253564@qq.com`，`IPC: listening on 127.0.0.1:27654`。

## 1. 本轮已提交清单（7 个最小内聚提交，共 22 个文件）

1. **`87d5cdafc7af5289d231b72882db0fa0cc611c49`** (`87d5cdaf`) — `feat(state-core): add HostAck::Delegated variant for shell-owned adapters`
   - 范围（2 files, +3）：`core/venire_state_core/src/effect.rs`, `core/venire_state_core/src/app.rs`
2. **`377b419d9c4e0de875c9b399eb31e01ee4dad8ed`** (`377b419d`) — `feat(breeze-ffi): add rossi backup export and restore ops`
   - 范围（2 files, +54）：`nsh/workbench/ext/venire-breeze-ffi/src/lib.rs`, `nsh/workbench/ext/venire-breeze-ffi/src/backup_ops.rs`
3. **`7b32a66a76125f9a55373b76fdcf8d31d63ddd7b`** (`7b32a66a`) — `refactor(state-nshm): split facade, host, state, backup, and session registry modules`
   - 范围（14 files, +634 / -564）：
     - 修改：`Cargo.toml`, `Cargo.lock`, `src/lib.rs`, `src/detail_gesture.rs`, `src/scroll_chrome.rs`, `src/titlebar_gesture.rs`, `src/widget_board.rs`, `src/tests.rs`
     - 新增：`src/backup.rs`, `src/facade.rs`, `src/host.rs`, `src/sessions.rs`, `src/state.rs`, `src/wire.rs`
   - 说明：以上 14 个文件存在直接编译依赖（`lib.rs` 声明全部 6 个新模块，`Cargo.toml` 引入 `crux_core`/`futures-channel`/`venire-breeze-native`/`zip`/`tempfile`，各手势模块共用 `SessionRegistry`），作为一个最小可编译内聚单元整体提交。
4. **`bcf0cddc2170ab1277b4045b0cb346c92cc9b3e3`** (`bcf0cddc`) — `docs(handoffs): archive V29-R243W git commit handoff report`
   - 范围（1 file, +62）：`nsh/migration/handoffs/20270101-2009_gemini-git-commit-to-coordinator_v29-r243w-hel-git-commit.md`
5. **`7fcdc1b226d34e5a3a398460233959899c1af4b2`** (`7fcdc1b2`) — `docs(handoffs): archive V29-R243V NSH-123 readonly inventory handoff`
   - 范围（1 file, +97）：`nsh/migration/handoffs/20270101-2012_hel-verify-nsh123-to-coordinator_v29-r243v-readonly-inventory.md`
6. **`d3c1aa5296ea19efbe06e6315696b1d38f0989eb`** (`d3c1aa52`) — `docs(handoffs): archive V29-R243W NSH-42 readonly inventory handoff`
   - 范围（1 file, +118）：`nsh/migration/handoffs/20270101-2015_hel-to-coordinator_v29-r243w-hel-verify-nsh42-readonly-inventory.md`
7. **`0fd2dd1c83ec30593c8c65d2b027ac866a889d81`** (`0fd2dd1c`) — `docs(handoffs): archive V29-R243W NSH-65 readonly inventory handoff`
   - 范围（1 file, +124）：`nsh/migration/handoffs/20270101-r243w_hel-verify-nsh65.md`

每次提交前均显式 `git add -- <paths>` 并核对 `git diff --cached --stat`，未使用 `git add .`，最终暂存区为空。

## 2. 明确排除 / 未提交项

- **`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`**：发现语法错误（第 151–152 行在 `</ThemeProvider>` 后存在重复的 `);`）。本任务约束为只读盘点不改代码，故未修改且未提交。
- **`vendor/ptilo`（`?`）、`vendor/rossi`（`m`）**：未授权子模块/vendor 改动，保持原状不动。
- **环境/并行杂项**：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`、`nsh/downloads_shell_*.png`、`nsh/migration/screenshots/r242a_hel_nsh67_detail/`，均未暂存或提交。
- **提交期间并行 worker 新产生的文件改动**（未纳入本轮快照）：
  - `core/venire_state_core/src/domain/{rossi_detail_layout,rossi_download,rossi_policy,rossi_reader_session,rossi_shelf,rossi_sync_config,skwir_session}.rs`
  - `nsh/workbench/ext/venire-state-nshm/src/{host,lib,rossi,sessions}.rs`
  - `nsh/migration/handoffs/20270101-2015_hel-verify-nsh68-to-coordinator_v29-r243x-nsh68-recheck.md`
  - `nsh/migration/handoffs/20270102-1230_hel-to-coordinator_r243w-verify-nsh107.md`

## 3. 未验证项说明

- 按本任务指令，因本机磁盘极度紧张（`/System/Volumes/Data` 实测可用 `3.5Gi` / `100%`），严禁执行 Cargo/nsh 构建或截图采样。本轮仅完成 Git 分类提交与交接归档，未运行 `cargo check`、`nsh test` 或 `compare_parity.py`，未生成四联对照图，不标为 `VERIFIED`。
