# Handoff: R52 — NSH-44 `venire-state-nshm` 薄 Facade 起草与单测

- **日期**: 2026-12-28
- **轮次/任务**: `V28-NEW-NSH44-STATE-NSHM-R52` / `backlog/tasks/nsh-44`
- **参考模式**: `NSH-60` (`nsh/workbench/ext/venire-novel-nshm/`)
- **状态**: **DRAFTED / PARTIAL（待本地 `cargo` / `nsh` 跑通测试并生成 `.d.ts` 后再标 `VERIFIED`）**

## 1. 交付内容

1. **新增独立 NSH Native Module crate**：`nsh/workbench/ext/venire-state-nshm/`
   - `Cargo.toml`：独立 `[workspace]`（与 `venire-novel-nshm` 一致），依赖 `nsh-core = "0.11.1"`、`serde`、`serde_json`、`tokio`、`venire_state_core = { path = "../../../../core/venire_state_core" }`，**零 FRB / 零 UniFFI**。
   - `src/lib.rs`（`<= 1000` 行）：使用 `#[native_module("venire-state-nshm")]` 与 `#[module] pub struct StateFacade`，**严格仅暴露 4 个稳定 UI Facade 接口**（NSH 自动驼峰生成 `.d.ts`）：
     - `dispatch(event_json: String) -> String`
     - `subscribe(since_revision: u64, timeout_ms: u32) -> Promise<String>`
     - `get_view_model(since_revision: u64) -> String`
     - `execute(command_json: String) -> Promise<String>`
2. **反瀑布流与性能/安全边界**：
   - 使用 `VenireStateRuntime::buffered()` 嵌入式同进程运行，无需独立 HTTP 服务，也避免在同步 `dispatch` 线程上触发无 Tokio runtime 的 `tokio::spawn` panic。
   - `get_view_model(since_revision)` 与 `subscribe(since_revision, timeout_ms)` 在 `revision` 未变化时返回 `{ revision, changed: false }`，省略 `view_model` 字段（O(1) 去重，零冗余序列化）。
   - 设置 `MAX_VIEW_MODEL_BYTES = 128 * 1024` 守卫，严禁全量序列化作品瀑布流。
   - `execute` 支持 `flush_deferred_render`、`process_host_buffer`（在 Rust 进程内 drain 并 resolve Crux `Buffer<HostOperation>`）、`runtime_stats`。
   - 前端视觉瞬态（Popover、hover、scroll、动画进度、未提交输入）明确留在 NSH TSX，不跨 Facade。
3. **单测与集成测试**：
   - Rust 单元/异步测试（`nsh/workbench/ext/venire-state-nshm/src/lib.rs` `#[cfg(test)] mod tests`）：
     - `initial_view_model_is_compact_and_skips_unchanged_revision`
     - `dispatch_account_switch_and_library_guard_isolation`
     - `invalid_event_preserves_atomic_revision`
     - `execute_drains_and_resolves_host_buffer_in_process`
     - `subscribe_returns_immediately_on_new_revision_and_times_out_cleanly`
   - TSX 集成测试：`nsh/workbench/StateNshmPoc.test.tsx`（参照 `NovelNshmPoc.test.tsx` 风格）。
4. **扩展注册**：
   - 在 `nsh/workbench/nsh.json` 新增 `"venire-state-nshm": { "path": "ext/venire-state-nshm" }`。
5. **兼容性与边界**：
   - `core/venire_state_core/` **零改动**，保持零 NSH / 零 FRB 依赖与老版 Flutter 完全兼容。
   - `vendor/`、`flutter/` 与 `nsh/workbench/App.tsx` **零改动**；未执行 `git commit`。

## 2. 本轮实测与阻塞说明（缺证据不标 `VERIFIED`）

- **`/Users/glow/.local/zeron-cli/zeron status`**（`exit_code: 0`）：
  - `Engine: running (pid 47117)`
  - `IPC: not listening on 127.0.0.1:27654`
- **沙盒路径限制**：
  - 当前会话仅新关联了 `Venire`、`.local/zeron-cli`、`.zeron`，`run_command` 访问 `/Users/glow/.cargo/bin`、`/Users/glow/.rustup/toolchains`、`/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`。
  - 因此本轮**尚未实跑** `cargo test`、`nsh test` 与自动生成 `.d.ts` 产物校验，**未标为 `VERIFIED`**。

## 3. 待协调者 / 本地终端补跑命令

```bash
# 1. 验证纯 Core 与新 Facade 单测（外置 SSD target）
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_state_core/Cargo.toml
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml

# 2. 通过 nsh 生成 .d.ts 并跑 TSX 集成测试
cd nsh/workbench
nsh test StateNshmPoc.test.tsx
# 核对自动生成文件：.nsh/types/venire-state-nshm.d.ts
```

## 4. 风险与后续建议

- `nsh-core` 解析 `#[module]` 时会自动把 `get_view_model` 映射为 `getViewModel`；待 `nsh test StateNshmPoc.test.tsx` 生成 `.nsh/types/venire-state-nshm.d.ts` 后请核对签名。
- 如需后续在 `App.tsx` 或页面层接入真实事件流，建议仅引入 `StateFacade` 的薄订阅 hook，保持 `App.tsx` 只做壳层装配。
