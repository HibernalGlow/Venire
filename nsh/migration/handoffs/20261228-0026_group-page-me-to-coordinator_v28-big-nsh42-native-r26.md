# V28-BIG-NSH42-NATIVE-R26 Handoff：`NSH-42` Android `FREYA_HOME`/`HOME` 初始化与 `BackendAuthState`

- **时间**：2026-12-28T00:26-08:00
- **任务卡**：`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
- **前置参考**：`.agents/skills/nsh-mobile-adaptation/SKILL.md`、R25 handoff `20261228-0022_group-page-me-to-coordinator_v28-mob-nsh42-freya-r25.md`

## 1. 改动文件

| 文件 | 操作 | 行数 | 说明 |
| --- | --- | --- | --- |
| `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` | 修改 | 284 → 493 | 新增 `validate_android_abs_dir`、`build_android_freya_env_plan`、`format_android_env_plan_json`、`#[cfg(target_os = "android")] apply_android_freya_env_if_unset`、`PtiloBackend::init_android_paths`（不破坏现有 API）与 3 个 Rust 单测 |
| `nsh/workbench/src/ptiloBackend.ts` | 修改 | 981 → 1131 | 新增 `BackendAuthStateKind`（`uninitialized` / `not_logged_in` / `expired` / `ready`）、`BackendAuthState`、`resolveBackendAuthState`、`formatBackendAuthStateLabel`、`initAndroidBackendPaths` |
| `nsh/workbench/BackendAuthState.test.tsx` | 新增 | 117 | 覆盖 4 种 `BackendAuthState` 边界、标签映射与 `initAndroidBackendPaths` 回退 |
| `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md` | 修改 | — | 追加 R26 记录，保持 AC #2 未勾选待宿主机验证 |

## 2. 关键实现细节

1. **Android 路径与环境变量初始化（`lib.rs`）**：
   - `build_android_freya_env_plan(files_dir, shared_root, has_storage_permission)` 校验 `files_dir` 为非空绝对路径、无 NUL 字节，默认生成应用私有 `HOME`/`FREYA_HOME`、`.config`、`.local/share` 与 `fallbackDbPath = <filesDir>/ptilo_rust.db`。
   - 仅当 `has_storage_permission == true` 且 `shared_root` 为合法非空绝对路径时，`freyaInitSpec` 才携带 `platformOverrideRoot`；否则严格保持 `"hasStoragePermission":false` 并留在私有沙盒。
   - `#[cfg(target_os = "android")] apply_android_freya_env_if_unset(...)` 通过 `OnceLock` 串行化一次初始化，仅在 env 未设置或为空时写入，不覆盖宿主机/调用方显式变量。
   - `PtiloBackend::init_android_paths(files_dir: String, shared_root: String, has_storage_permission: bool) -> String` 在非 Android 主机仅做参数校验并返回 `applied: false`，不污染桌面进程环境变量。
   - 现有 `backend_status`、`dispatch_json`、`dispatch_json_sync` 签名与行为完全不变。
2. **强类型认证状态判定（`ptiloBackend.ts`）**：
   - `resolveBackendAuthState()` 按优先级判定：`uninitialized`（后端 `!ok || !available`）→ `expired`（显式 `expired`/`sessionExpired`、错误含 `expired`/`invalid_grant`/`invalid_token`/`unauthorized`/`401`/`已过期`/`已失效`、或本地 `totalAccounts > 0 && !authenticated`）→ `ready`（`authenticated === true`）→ `not_logged_in`。
   - `initAndroidBackendPaths()` 采用运行时可选检测，在旧原生绑定尚未重新生成前安全返回 `{ ok: false, applied: false, error }`，避免阻断 `nsh check`。

## 3. 验证命令与退出码

- `which nsh cargo rustc; ls -la /Users/glow/.local/bin /Users/glow/.cargo/bin` → `exit 0`，输出 `Operation not permitted`（沙箱限制无法直接调用 `~/.cargo/bin` / `~/.local/bin`）。
- `python3` 静态与括号配平校验 → **`exit 0`**（`STATIC_CHECKS_OK`）：
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`: `lines=493`, `brace/paren/bracket=(0, 0, 0)`
  - `nsh/workbench/src/ptiloBackend.ts`: `lines=1131`, `brace/paren/bracket=(0, 0, 0)`
  - `nsh/workbench/BackendAuthState.test.tsx`: `lines=117`, `brace/paren/bracket=(0, 0, 0)`

## 4. 阻塞与后续建议

1. **宿主机待执行验证**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native
   cargo check && cargo test
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   nsh check --offline
   nsh test BackendAuthState.test.tsx
   ```
2. **行数提示**：`nsh/workbench/src/ptiloBackend.ts` 新增状态辅助后为 `1131` 行，超过 `1000` 行上限，建议后续单独按 auth / feed / workspace 职责拆分。
3. **边界核对**：未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
