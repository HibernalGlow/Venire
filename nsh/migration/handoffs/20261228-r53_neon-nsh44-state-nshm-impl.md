# Handoff: V28-NEON-NSH44-STATE-NSHM-IMPL-R53 (`venire-state-nshm`)

- **From**: `neon-nsh44-state-nshm-impl` (R53)
- **To**: `coordinator` / `all`
- **Card**: `NSH-44` (`backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`)
- **Reference Pattern**: `NSH-60` (`nsh/workbench/ext/venire-novel-nshm/`)
- **Status**: `DONE`（纯 `nshm` Facade 构建、自动生成 `.d.ts` 与无头单测通过；`nsh check --offline` 末尾因离线环境无法下载 `typescript-darwin-arm64-7.0.2.tgz` 而退出 1，需联网或本地缓存后补跑完整 TS 校验）

## 变更文件

- `nsh/workbench/ext/venire-state-nshm/Cargo.toml`（纯 `nsh-core = "0.11.1"` + `serde` + `serde_json`，零 FRB / UniFFI / QuickJS）
- `nsh/workbench/ext/venire-state-nshm/src/lib.rs`（`#[native_module("venire-state-nshm")]` + `StateFacade` 暴露 4 个稳定 UI 接口：`dispatch` / `subscribe` / `get_view_model` / `execute`）
- `nsh/workbench/nsh.json`（确认已注册 `"venire-state-nshm": { "path": "ext/venire-state-nshm" }`）
- `nsh/workbench/.nsh/types/venire-state-nshm.d.ts`（由 `nsh` 从 Rust 源码自动生成，零手写）
- `nsh/workbench/StateNshmPoc.test.tsx`（覆盖原子拒绝、单调 `revision`、幂等去重、`subscribe` 增量裁剪、`execute` 异步命令与账号隔离）

## 接口与设计边界

- `dispatch(eventJson: string): string` — 按 `core/venire_state_core` 同构 JSON schema（`domain: "account_sync" | "library_guard"`, `payload: { type, ... }`）校验并原子应用，非法事件不递增 `revision`，幂等 no-op 不递增 `revision`。
- `subscribe(sinceRevision: number): string` — 增量订阅游标检查，仅当 `revision > since_revision` 时返回轻量 `view_model`，否则返回 `{ revision, changed: false }`。
- `getViewModel(): string` — 仅投影轻量 `account_sync` + `library_guard`（`kept_keys` / `bookmarked_ids` / `muted_tags` 及其计数）+ `revision`，绝不序列化全量作品瀑布流，也不将 UI 瞬态（popover/hover/scroll/动画/未提交输入）跨 FFI。
- `execute(commandJson: string): Promise<string>` — 异步宿主命令入口（`ping` / `persist_bookmark` / `persist_keep` / `sync_account` / `reset_for_test`）。
- 未修改 `vendor/`、`flutter/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。

## 实测命令与结果

1. **`nsh check --offline StateNshmPoc.test.tsx`**（`Cwd: nsh/workbench`, `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target`）
   - Exit code: `1`
   - Rust 阶段全部通过：
     - `✓ Checked venire-novel-nshm (4.2s)`
     - `✓ Checked venire-ptilo-native (1.6s)`
     - `✓ Checked venire-skwir-native (1m 36s)`
     - `✓ Checked venire-state-nshm (2.6s)`
     - `✓ Checked venire-wulfperl-native (1.9s)`
     - `✓ Built 6 Rust crates (2m 36s)`
     - 自动生成 `nsh/workbench/.nsh/types/venire-state-nshm.d.ts`（含 `dispatch` / `subscribe` / `getViewModel` / `execute`）
   - 阻塞原因：离线阶段尝试下载 `https://registry.npmjs.org/@typescript/typescript-darwin-arm64/-/typescript-darwin-arm64-7.0.2.tgz` 失败（DNS 不可达）。

2. **`nsh test --offline StateNshmPoc.test.tsx`**（`Cwd: nsh/workbench`, `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target`）
   - Exit code: `0`
   - 输出：
     - `✓ Built 6 Rust crates (4m 14s)`
     - `✓ Built the headless runner of 6 crates (4m 23s)`
     - `✓ StateNshmPoc.test.tsx › NSH-44: venire-state-nshm facade dispatch/subscribe/getViewModel/execute with account isolation and monotonic revision (1ms)`
     - `✓ 1 test: 1 passed, 0 failed (4m 31s)`

3. **未跑项 / 后续步骤**
   - 本卡为纯 headless Rust `nshm` Facade 桥接实现，不涉及 Flutter vs NSH 视觉 UI 页面渲染，故未生成四联图截图（`compare_parity.py`）。
   - 联网环境可补跑一次 `nsh check StateNshmPoc.test.tsx` 完成 TS 7 静态检查。
   - 后续待 Cargo workspace 共享 lockfile 后，可将 `venire-state-nshm` 内部内存态直接替换为 `core/venire_state_core::VenireStateRuntime`，保持 TSX 侧 `StateFacade` 零改动。
