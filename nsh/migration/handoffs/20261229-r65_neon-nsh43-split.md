# 【V28-R65-NEON-NSH43-CORE-FRB-NSH】纯 `core/` 与 `*_frb`/`nshm` 边界加固及契约检查测试闭环

- **Task**: `NSH-43`（Rust Core 与绑定层解耦：剥离 FRB 依赖，拆分 Core 与 FRB/NSH 独立绑定 crate）
- **Card / Ordinal / Dependencies**: `backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md`（`priority: high`，`status: To Do`，`dependencies: []`，`labels: rust-first, core, bindings, flutter-compat, p0`）
- **Upstream Basis**:
  - `nsh/migration/handoffs/20261228-r61_nsh43-core-audit.md`
  - `nsh/migration/handoffs/20261228-r56_nsh43-bubbles-frb.md`
- **From**: `worker (r65-neon)`
- **To**: `coordinator`
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（纯 `core/` 与 `*_frb`/`nshm` 最小可逆边界加固、契约守卫脚本与 5 组 Rust 离线测试全部通过；未改动 `vendor/`、`flutter/`、`App.tsx`、`nsh/theme.json`、`nsh/workbench/nsh.json`，未执行 `git commit`。待 `coordinator` 决定是否合入 `nsh/workbench/nsh.json` 并在宿主补跑旧版 Flutter `flutter test` 后，再决定是否推进 `NSH-43` 为 `VERIFIED`）

## 1. 变更清单（最小可逆，零修改 `vendor/`）

| 文件 | 变更性质 | 说明 |
| --- | --- | --- |
| `core/venire_bubbles_core/Cargo.toml` | 修改 | 对齐 `core/venire_novel_core/Cargo.toml`：`default = ["frb"]`、`frb = ["dep:flutter_rust_bridge"]`、`flutter_rust_bridge = { version = "=2.13.0", optional = true }`。老版 Flutter 默认编译零破坏，`--no-default-features` 实现 100% 零 FRB 纯 Core |
| `core/venire_bubbles_core/src/lib.rs` | 修改 | 为 `pub mod frb_api;` 与 `mod frb_generated;` 添加 `#[cfg(feature = "frb")]` 门控；新增 `tests::public_ffi_json_contract_helpers_work_without_frb` 纯 Core 契约单测 |
| `core/venire_bubbles_core/src/ffi.rs` | 修改 | 按 `r61` / `r56` 清单，将 5 个纯 Rust JSON 共享助手从 `pub(crate) fn` 提升为 `pub fn`：`create_engine_from_json`、`dispatch_engine_json`、`snapshot_engine_json`、`resolve_placement_json`、`estimate_bytes_json` |
| `nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` | 新增 | 独立 `[workspace]` `nshm` 扩展 crate（对齐 `venire-novel-nshm` / `venire-state-nshm`），以 `default-features = false` 直连 `core/venire_bubbles_core`，零 `flutter_rust_bridge` 依赖 |
| `nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs` | 新增 | `#[native_module("venire-bubbles-nshm")]` + `#[module] pub struct BubblesFacade`，暴露 `engine_create`、`engine_dispose`、`engine_dispatch`、`engine_snapshot`、`resolve_placement`、`estimate_bytes` 6 个稳定门面方法及 2 个契约单元测试 |
| `nsh/migration/tools/verify_nsh43_core_boundaries.py` | 新增 | 可重复执行的 `NSH-43` 边界契约检查脚本（静态扫描全部 15 个 `core/` crate 零 NSH / 零无条件 FRB + `ffi.rs` 5 个 `pub fn` 检查 + `*-nshm` 零 FRB 与 `default-features = false` 检查 + `--cargo-tree` 真实依赖树验证 + `--check-vendor-clean`） |

> **共享热点与边界保护**：未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/workbench/nsh.json`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。

## 2. 实测验证命令与退出码

构建缓存均严格落盘于外部 SSD `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`（离线 `--offline` 模式）。

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`；沙盒无网络探测下 `IPC: not listening on 127.0.0.1:27654`，改用已授权连接的宿主工具链与外部 SSD 目标目录完成全部实测 |
| `NSH-43` 静态 + 依赖树边界契约检查 | `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py --cargo-tree` | `0` | `PASS: NSH-43 boundary contract verified across 15 core/ crates + cargo-tree`（15/15 `core/` 零 NSH；13/15 零 FRB；2/15 optional `frb` 门控；3/3 `*-nshm` 零 FRB；5 条 `cargo tree --offline` 零泄漏） |
| `venire_bubbles_core` 纯 Core（零 FRB）单测 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_bubbles_core/Cargo.toml --no-default-features` | `0` | **11 passed; 0 failed**（含新增 `public_ffi_json_contract_helpers_work_without_frb`） |
| `venire_bubbles_core` 默认 FRB 兼容单测 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_bubbles_core/Cargo.toml` | `0` | **12 passed; 0 failed**（含 `frb_api::tests::frb_api_handle_lifecycle_and_dispatch_work`，确认老版 Flutter FRB 接口 100% 兼容） |
| `venire_novel_core` 纯 Core（零 FRB）单测 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_novel_core/Cargo.toml --no-default-features` | `0` | **16 passed; 0 failed** |
| `venire-bubbles-nshm` 门面契约单测 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` | `0` | **2 passed; 0 failed**（句柄生命周期/派发/快照/摆位互斥/字节估算与纯 Core 契约一致） |
| `venire-state-nshm` 现有单测 + `venire-novel-nshm` 编译检查 | `cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml && cargo check --offline --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml` | `0` | `venire-state-nshm` **4 unit + 5 integration = 9 passed; 0 failed**；`venire-novel-nshm` `cargo check` 通过 |
| UI 截图 / 四联图 | 不适用 | — | 本轮为纯 Rust `core/`、FRB 门控与 `nshm` 边界加固及契约测试，无 UI 视觉改动 |

## 3. 遗留与后续交接（供 `coordinator` 决策）

1. **按需注册 `nsh/workbench/nsh.json`**：本轮遵守共享热点边界未改动 `nsh/workbench/nsh.json`；当 `NSH-45` 页面需要从 TSX 直接调用 `venire-bubbles-nshm` 时，由 `coordinator` 统一在 `nsh/workbench/nsh.json` 的 `dependencies` 中加入 `"venire-bubbles-nshm": { "path": "ext/venire-bubbles-nshm" }` 并运行 `task check:nsh`。
2. **老版 Flutter 端回归与物理拆分可选升级**：当前 `default = ["frb"]` 保证 `flutter/packages/venire_workspace_bubbles` 与 `Taskfile.yml` 零改动兼容；若后续需要进一步满足 `NSH-43` AC#2 的独立 `bindings/*_frb` 目录物理拆出，可直接沿用 `20261228-r56_nsh43-bubbles-frb.md` Patch B，且 `verify_nsh43_core_boundaries.py` 可直接作为 CI 门禁沿用。
3. **备注 `vendor/` 状态**：本轮零改动 `vendor/`（仓库原有工作区即存在 `vendor/ptilo` 与 `vendor/rossi` 子模块指针变更，本轮未触碰）。
