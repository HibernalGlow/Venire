# Handoff: V28-R63-NSH57-TRANS-PROVIDER-TEST

- **日期**：2026-12-28
- **任务**：`V28-R63-NSH57-TRANS-PROVIDER-TEST`（对应 `backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`，依赖 `NSH-48`）
- **状态**：`AUDIT_AND_TESTS_ADDED_PENDING_CARGO_NSH_RUN`（代码核查、零日志审计与契约单测已落盘并通过静态核查；因当前会话环境无 `cargo` / `rustc` / `nsh` 且 `/Volumes/BOX/rossi-target` 返回 `Operation not permitted`，未标为 `VERIFIED`）
- **Git 提交**：未执行 `git commit`

## 1. 核查范围

- **Rust 核心层**：`core/venire_translation_core/src/{lib.rs,cloud.rs,plan.rs,gguf.rs,tests.rs,plan/tests.rs}`（共 6 个源码/测试文件）
- **NSH UI 层**：`nsh/packages/venire-ui/src/components/detail/translation/`（复核零明文凭据日志与存储；与 `20261228-r60_nsh57-trans-sec.md` 衔接）
- **跨层引用现状**：`grep` 确认 `core/` 中仅 `venire_translation_core` 自身定义/调用 `TranslationPlan` / `translate_plan`，尚未在 `nsh/` 或 `venire_state_core`（Crux）完成直连。

## 2. 四项核心逻辑核查结论

### 2.1 多提供商切换（`core/venire_translation_core/src/plan.rs`）
- 支持 6 种提供商：`Google`、`Baidu`、`IndexTranslate`、`Microsoft`、`LocalModel`、`Gguf`。
- `providers` 上限 1..=8，`concurrency` 限制 1..=8，`segmentChars` 为 `0` 或 `64..=2000`。
- 当 `parallelProviders` 非空且 `concurrency > 1` 时，按 `job % parallel_providers.len()` 轮询分配主引擎；`concurrency == 1` 或为空时固定从 index 0 启动。
- 对 `LocalModel` / `Gguf` / `Baidu` 使用独立 `Semaphore::new(1)` 串行限流，避免本地推理过载或签名 API 并发限流。

### 2.2 超时与重试（`src/lib.rs`, `src/cloud.rs`, `src/plan.rs`）
- **连接/请求超时**：
  - `Translator::client`：`connect_timeout = 10s`；Google / Microsoft 默认 `timeout = 20s`；`LocalModel` 为 `120s`，且 `.no_proxy()`；全部禁用重定向（`Policy::none()`）。
  - `cloud.rs` 单次请求覆盖：`Baidu = 15s`，`IndexTranslate = 120s`。
- **响应体大小上限**：Google / Microsoft / LocalModel `1 MiB`；Baidu / IndexTranslate `256 KiB`（流式分块防 OOM）。
- **缺口记录（无退避重试）**：当前 `TranslationPlan::run` 仅做「失败即切换下一个提供商」的降级，**没有**针对 `Error::Transport`（超时/瞬断）或 `Error::Http(500..=599)` 的退避重试逻辑；单提供商配置下遇到瞬断会直接失败。若产品需要同引擎重试，建议在 Rust `plan.rs` 统一补齐有界退避重试。

### 2.3 缓存命中逻辑
- **缺口记录（未实现）**：`core/venire_translation_core` 是无状态执行层（`Translator` 仅持有 `OnceLock<Client>`），无内存或磁盘翻译缓存；`nsh/packages/venire-ui/src/components/detail/translation/` 亦无缓存层。
- 按 `AGENTS.md` 边界铁律，后续缓存命中/去重与 TTL/失效键（provider + source + target + text）应下沉到 `core/venire_state_core`（Crux）或共享 Rust 层，严禁在 NSH/TS 侧分散实现。

### 2.4 失败降级逻辑（`src/plan.rs`）
- 单个 segment 失败时按 `[primary, (0..len).filter(|i| i != primary)]` 顺序降级尝试其余提供商。
- 提供商返回 `Credentials`、`UnsupportedLanguage`、`RateLimited` 或 `Http(401 | 403 | 429)` 时置 `disabled[index] = true`，后续 segment 自动跳过该提供商（熔断）。
- 提供商返回 `Transport`、`Http(5xx)` 等瞬态错误时**不**熔断，仅当前 segment 降级，后续 segment 仍可继续尝试。
- 提供商返回空白译文视作 `Error::InvalidResponse` 并触发降级。
- 部分字段失败仅将对应槽位置 `None`；全部非空字段失败时返回 `Err(first_error)`。

### 2.5 零明文凭据日志审计
- **Rust 核心层**：
  - `Secret` 自定义 `impl fmt::Debug` 输出 `[redacted]`。
  - Microsoft `Ocp-Apim-Subscription-Key` header 已调用 `key.set_sensitive(true)`。
  - 全目录 `src/` 扫描 `println!` / `eprintln!` / `dbg!` / `tracing::` / `log::` 均为 **0 命中**。
  - `Error` 枚举不携带原始响应体、请求 URL 或凭据。
- **NSH TSX 层**：
  - `nsh/packages/venire-ui/src/components/detail/translation/` 下 6 个业务组件扫描 `console.*`、`localStorage`、`sessionStorage`、`indexedDB`、`writeFile*`、`appendFile*`、`fs.*`、`JSON.stringify`、`fetch(`、`XMLHttpRequest` 均为 **0 命中**。

## 3. 本轮改动（补齐契约单测）

仅修改 1 个文件：`core/venire_translation_core/src/plan/tests.rs`（+174 行，总计 282 行 / 9 个单测）：

1. `disables_provider_on_auth_quota_and_language_errors`：验证 `Credentials`、`UnsupportedLanguage`、`Http(401/403/429)` 均触发熔断并跳过后续 segment。
2. `keeps_provider_enabled_after_transient_transport_or_5xx_error`：验证 `Transport` 与 `Http(503)` 仅降级当前 segment、不熔断提供商。
3. `treats_blank_translation_as_invalid_response_and_falls_back`：验证空白译文视为无效响应并降级至下一提供商。
4. `returns_first_error_when_all_non_blank_fields_fail`：验证全部非空字段失败时返回首个错误 `Err(first_error)`。
5. `rejects_invalid_plan_parameters`：覆盖空 `providers`、`concurrency` 越界（0/9）、`segmentChars` 越界（10/2001）、越界/重复 `parallelProviders`。
6. `debug_and_error_output_never_expose_provider_credentials`：验证 `Baidu` / `Microsoft` 的 `Debug` 输出与 `Error::to_string()` 绝不含明文凭据（含 `[redacted]`）。

## 4. 验证命令、退出码与阻塞项

1. **Zeron CLI 状态检查**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
2. **工具链与编译缓存检查**：
   - 命令：`which cargo rustc nsh bun node python3 uv 2>&1` / `ls -la /Volumes/BOX/rossi-target 2>&1`
   - 退出码：`0`
   - 结果：仅 `python3` 可用（`cargo`/`rustc`/`nsh`/`bun`/`node`/`uv` 未在 `PATH`）；`/Volumes/BOX/rossi-target` 为 `Operation not permitted`。
3. **Rust 与 TSX 静态契约核查（Python 3）**：
   - 退出码：`0`
   - 输出：`RUST_LOG_HITS=[]`, `PLAN_TESTS_LINES=282 TEST_COUNT=9 BRACE_DIFF=0 PAREN_DIFF=0`, `TSX_FORBIDDEN_HITS=[]`, `STATIC_AUDIT=PASS`。
4. **Git 变更范围检查**：
   - 命令：`git status --short core/venire_translation_core nsh/packages/venire-ui/src/components/detail/translation/ && git diff --stat core/venire_translation_core`
   - 退出码：`0`
   - 结果：`M core/venire_translation_core/src/plan/tests.rs`（`1 file changed, 174 insertions(+)`）。

### 剩余待宿主机补跑项（未标 `VERIFIED`）
1. 在具备 Rust 工具链及 `/Volumes/BOX/rossi-target` 写权限的宿主机执行：
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_translation_core/Cargo.toml
   ```
2. 在具备 `nsh` CLI 的宿主机执行：
   ```bash
   nsh test nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx
   nsh check --offline
   ```
3. 待 `venire_state_core`（Crux）接入翻译缓存、按需重试及安全存储直连后，补齐桌面/移动端真实 Flutter 与 NSH 四联图（`nsh/migration/tools/compare_parity.py`）并回报 `MAE`、`Match(<=12)`，再更新账本为 `VERIFIED`。

## 5. 约束遵守

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 与老版 Flutter 代码。
- 未执行 `git commit`。
