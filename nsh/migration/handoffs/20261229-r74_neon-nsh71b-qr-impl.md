# Handoff: V29-R74-NEON-NSH71B-QR-CORE — `core/venire_state_core/` Quick Review 零逐帧 RPC 状态机排查与纯 Rust 契约单测补强

- **From**: `r74-neon-nsh71b-qr-impl` (R74 / Neon — Rust Core 状态机契约补强)
- **To**: `coordinator` / `all`
- **Follows**: `nsh/migration/handoffs/20261229-r71_neon-nsh71b-qr-slice.md` (`NSH-71` 轨道 B)
- **Scope**: 仅修改 `core/venire_state_core/`（未改动 `nsh/workbench/App.tsx`、`PtiloQuickReviewChromeAdapter.tsx`、`nsh/workbench/ext/venire-ptilo-native/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`）
- **Status**: `IMPLEMENTED_PENDING_HOST_VERIFY / NOT_VERIFIED`（沙箱未挂载 `~/.cargo` / `~/.rustup` / `~/.nsh`，离线 `cargo test` 退出码 `127`，**按纪律不标为 `VERIFIED`，待宿主复跑通过后升级**）

---

## 1. 自主验证与环境证据

| # | 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- | --- |
| 1 | Zeron 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 2 | `App.tsx` 行数与 Rust Core 零 UI/FRB 依赖 | `wc -l nsh/workbench/App.tsx && grep -rnE "nsh-core\|gpui\|flutter_rust_bridge" core/venire_state_core/Cargo.toml core/ptilo_rust/crates/ptilo-domain/Cargo.toml core/ptilo_rust/crates/ptilo-engine/Cargo.toml \|\| echo "ZERO_UI_OR_FRB_DEPS"` | `0` | `App.tsx` 为 **437 行**（`<= 600` 目标线）；输出 `ZERO_UI_OR_FRB_DEPS` |
| 3 | 修改/新增文件行数与范围核查 | `wc -l core/venire_state_core/src/domain/library_guard.rs core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs nsh/workbench/App.tsx && git diff --stat core/venire_state_core/` | `0` | `library_guard.rs` 365 行（+33 行）；`quick_review_zero_rpc_contract_tests.rs` 766 行（均 `<= 1000` 行上限） |
| 4 | 纯 Rust 语法括号平衡与用例统计 | `python3` 静态扫描（统计 `{}/()/[]` 差值与 `qr_*` 测试函数） | `0` | 两个文件 `braces_diff=0, parens_diff=0, brackets_diff=0`，新增 **8** 个纯 Rust 契约单测函数 |
| 5 | 离线 `cargo test` 验证 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r74-neon-nsh71b cargo test --manifest-path core/venire_state_core/Cargo.toml --offline` | `127` | 沙箱拦截：`/bin/sh: line 3: cargo: command not found`（`ls /Users/glow/.cargo/bin` 返回 `Operation not permitted`，**待宿主复跑**） |

---

## 2. `core/venire_state_core/` 源码排查结论

对照 R71 方案 §3.1（Layer 1A 跨页共享域职责）与 §4（零逐帧 RPC 规范），对 `core/venire_state_core/src/` 全量文件（`lib.rs`、`app.rs`、`effect.rs`、`revision.rs`、`runtime.rs`、`domain/account_sync.rs`、`domain/library_guard.rs`）进行了逐行审计：

1. **已修补缺口 — `HydrateAccountLibrary` 全集合规范化不完整（`core/venire_state_core/src/domain/library_guard.rs`）**
   - **问题**：原实现仅对 `state.muted_tags` 做了 `trim().to_ascii_lowercase()` + 过滤空串；未对 `account_id`、`kept_keys`、`bookmarked_ids`、`muted_pixiv_user_ids`、`muted_pixiv_work_ids` 去空白/过滤空串，也未对 `muted_external_keys` 做 `ContentSource::canonical_external_key` 规范化。当从 SQLite / 老版 `~/.freya/` 数据水合含前后空白或大写外部源前缀（如 `" Gelbooru : 555 "`）的记录时，会导致 `is_artwork_muted` 漏匹配，且后续 Quick Review 离散提交（`SetBookmarked` / `SetKept`）误判为新增而触发多余的 `HostOperation` RPC。
   - **修复**：在 `LibraryGuardState::apply` 的 `HydrateAccountLibrary` 分支统一对 `account_id` 去空白，新增 `normalize_trimmed_set` 规范化全部 4 个 ID/Key 集合，并将 `muted_external_keys` 统一归一化为 `<source_lowercase>:<work_id>`（剔除空段）。保持零新依赖、零 `VenireViewModel` 字段变更（与 `venire-state-nshm` 精确 8 键断言 100% 兼容）。
2. **只读风险记录（未动 `runtime.rs`，供后续排期）**
   - `VenireStateRuntime::update_serialized` 直接调用 `self.router.routes.serialized.update(event_bytes)` 而未同步更新 `coordinator.validator_model`；当前 NSH / Quick Review 仅走 `dispatch()` + `Buffer` 通道不受影响，若未来启用 Flutter/CMP 双向 `Serialized` 事件输入需同步刷新 `validator_model`。
3. **架构边界确认**
   - `VenireViewModel` 保持 R71 §3.1 规定的轻量 8 字段投影，未塞入 `workIds` / `batchHistory` 或任何逐帧手势/轮盘瞬态字段。
   - `VenireEvent::is_throttlable_progress()` 仅对 `DownloadEvent::UpdateProgress` 返回 `true`，所有 Quick Review 依赖的 `LibraryGuard` / `AccountSync` 离散提交均绕过 `progress_throttle` 立即推送 `watch` 快照。

---

## 3. 新增纯 Rust 契约单测清单

新增 `core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs`（8 个测试函数，零 UI/FRB/SQLite 依赖）：

1. **`qr_discrete_commit_emits_single_host_effect_and_idempotent_recommit_is_zero_rpc`**：验证收藏/留存/屏蔽离散提交每次严格递增 `revision` 1 次、仅入进程内 `Buffer<HostOperation>`（零 `Serialized` / `Parked` 跨桥），且空白/大小写等价重复提交为 0-RPC no-op（含纯 `Core<VenireApp>` 0 `Render` 校验）。
2. **`qr_rejected_commits_preserve_error_atomicity_with_zero_rpc`**：验证无活跃账号（`NoActiveAccount`）及空白标识（`EmptyIdentifier` / `EmptyAccountId`）全量拒绝时 `revision` 不变、0 `HostOperation`、0 `Serialized` 跨桥。
3. **`qr_discrete_commits_bypass_progress_throttle_for_immediate_render`**：验证在 `progress_throttle = 250ms` 下后台 60 帧下载进度被节流期间，Quick Review 离散 `SetBookmarked` / `SetKept` 提交立即穿透节流并在 `watch` 通道立即可见。
4. **`qr_hydration_is_zero_host_rpc_and_normalizes_all_guard_sets`**：验证 `HydrateAccountLibrary` 不反弹任何 `Persist*` `HostOperation`、完整规范化 6 个集合与 `account_id`、重复水合为 0-RPC no-op，且已水合条目的后续提交为 0-RPC no-op。
5. **`qr_account_switch_and_removal_isolate_library_guard_and_mute_queries`**：验证多账号切换/移除回退与 `Pixiv` vs `External` 屏蔽隔离契约。
6. **`qr_host_ack_failure_and_recovery_preserves_model_consistency`**：验证 `HostAck::Failed` 写入 `last_host_error` 而不破坏已提交模型，后续 `HostAck::Ok` 清除错误，且无错误时的 `HostAck::Ok` 不产生冗余 `revision` 递增。
7. **`qr_viewmodel_projection_stays_lightweight_and_forbids_transient_or_batch_leaks`**：验证 `Revisioned<VenireViewModel>` JSON 精确 8 键轻量投影，禁止泄漏 `workIds`/`batchHistory`/`dragOffsetY`/`dragProgress`/`hoveredPetalIndex`/`hover`/`scroll`/`popover`/`draft_input` 等批次或逐帧瞬态字段，并验证事件与视图无损 JSON 往返。
8. **`qr_mute_removal_and_bookmark_toggle_emit_exact_delta_effects`**：验证收藏开关撤销与屏蔽移除发出精确增量/有序快照 `HostOperation`，重复移除为 0-RPC no-op。

---

## 4. 待宿主复跑的验证命令

```bash
export COPYFILE_DISABLE=1
export CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup
export PATH="/Users/glow/.local/bin:/Users/glow/.nsh/bin:/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:$PATH"

# 1. 运行 core/venire_state_core 全量单测（含新增 8 项 Quick Review 零逐帧 RPC 契约单测）
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r74-neon-nsh71b cargo test --manifest-path core/venire_state_core/Cargo.toml --offline

# 2. 回归下游 venire-state-nshm 轻量 ViewModel 契约单测
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r74-neon-nsh71b cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline
```

---

## 5. AGENTS.md 红线核对

- `nsh/workbench/App.tsx`：未改动（当前 **437 行** `<= 600`）。
- `PtiloQuickReviewChromeAdapter.tsx`、`nsh/workbench/ext/venire-ptilo-native/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`：本轮均未触碰（注：`git status` 中既有未提交改动为仓库既有工作区状态）。
- 未执行 `git commit`。
