---
id: NSH-92
title: '[Rust 内核裁剪] 裁剪 breeze-core 与 rquickjs_playground 并新建 venire-breeze-nshm'
status: In Progress
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - breeze-core
  - rust
  - nshm
milestone: m-2
dependencies:
  - NSH-91
references:
  - vendor/rossi/rust/breeze-core/Cargo.toml
  - vendor/rossi/rust/rquickjs_playground/Cargo.toml
  - nsh/workbench/ext/venire-breeze-nshm/
priority: high
ordinal: 92000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: In Progress
    note: 开始实施 Cargo feature 裁剪、axum 迁移与 venire-breeze-nshm 模块开发。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
绕开 `windcore`，直接基于上游已解耦的 `breeze-core` + `rquickjs_playground` 提供双 crate 隔离的原生桥接（复用 `venire-wulfperl-ffi` + `venire-wulfperl-native` 模式，避免 NSH 生成工作区丢失 `rquickjs-sys` patch 以及与 `quickjs-jit-sys` 符号冲突）：
- **`venire-breeze-ffi`**（`cdylib` + `rlib`，独立 `[workspace]` + `[patch.crates-io]`）：链接裁剪版 `breeze-core`，导出 `venire_breeze_dispatch_json` / `venire_breeze_free_string`；
- **`venire-breeze-native`**（仅 `libc` + `nsh-core = "=0.11.1"`）：以 `RTLD_LOCAL | RTLD_NOW` 动态加载 `libvenire_breeze_ffi`，暴露 `BreezeFacade` 与纯 Rust `resolve_picture_sync`；
- 保持 `breeze-core` 的 `default` feature 全开以兼容上游与旧 `windcore`；
- 移除 `rquickjs_playground` 生产依赖中的 `axum`（仅单测使用）；
- 内联 APNG/WebP 动图头嗅探替代 `wulfperl::animation::animated_container`，切断 `breeze-core -> wulfperl` 硬依赖；
- 默认关闭 `builtin-plugins`、`legacy-objectbox`（剔除 `breeze-lmdb` 与 `sevenz-rust`）、`archive-pack`（剔除 `rars`、`tar`、`tokio-tar`、`zip`）；
- 开启 `qjs-runtime`、`decode`、`db-core`、`breeze-sync`（保留 WebDAV/S3 云同步，不含 `breeze-server`）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `rquickjs_playground` 单测通过且 `axum` 位于 `[dev-dependencies]`。
- [x] #2 `breeze-core` 裁剪 feature（`qjs-runtime,decode,db-core,breeze-sync`）与默认全开均可编译通过，新增动图头嗅探单测通过。
- [x] #3 `cargo tree` 验证 `venire-breeze-ffi` 零 `breeze-lmdb`、`sevenz-rust`、`rars`、`breeze-server`、`wulfperl`、`axum`、`flutter_rust_bridge`、`ort`。
- [x] #4 `venire-breeze-ffi` 单测覆盖 SQLite v5 初始化、插件配置、聚合搜索屏蔽词过滤、`venire-breeze://` 解码与缓存路径、WebDAV/S3 配置校验，并成功构建 `libvenire_breeze_ffi.dylib`；`venire-breeze-native` 单测通过。
<!-- AC:END -->

## Validation (2026-12-30)

- `cargo test --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib` — 5 passed.
- `cargo build --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib` — built `libvenire_breeze_ffi.dylib`; `nm -gU` confirmed both C ABI exports.
- `VENIRE_BREEZE_FFI_LIB=/Volumes/BOX/rossi-target/debug/libvenire_breeze_ffi.dylib cargo test --manifest-path nsh/workbench/ext/venire-breeze-native/Cargo.toml --lib` — 2 passed, including explicit dynamic-library load.
- `cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none` — no `breeze-lmdb`, `sevenz-rust`, `rars`, `breeze-server`, `wulfperl`, `flutter_rust_bridge`, `ort`, or `axum` package entries.
- Both Breeze crates pass `cargo fmt --check`. The unrelated upstream `rquickjs_playground` build emitted two existing `filetime::set_file_times` deprecation warnings.

## Follow-up Validation (2026-12-30)

- `cargo check --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml --no-default-features --features qjs-runtime,decode,db-core,breeze-sync` — passed.
- `cargo check --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml` — passed with default features, including `legacy-objectbox` and `archive-pack`.
- `cargo test --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml --no-default-features --features qjs-runtime,decode,db-core,breeze-sync --lib decode::segmentation::tests -- --test-threads=1` — 2 passed, covering APNG and animated WebP header sniffing.
- `cargo test --manifest-path vendor/rossi/rust/rquickjs_playground/Cargo.toml --lib -- --test-threads=1` — 166 passed, 35 failed, 5 ignored. The suite is not green. Failures include localhost requests rejected by the runtime's private-network guard and response metadata assertions. After installing the existing `pnpm_demo/pnpm-lock.yaml` dependencies, the focused compatibility group passed 4/6 tests. Axios and Fetch cases still fail because localhost is rejected.
- Targeted `rustfmt --check --edition 2024 --config skip_children=true` passed for changed Breeze/native Rust sources. Crate-wide `cargo fmt --check` still reports pre-existing formatting differences in `breeze-core/src/db/repos/reader.rs` and `breeze-core/src/db/schema.rs`.

## 2026-12-31 联调记录

Breeze FFI 测试配置编译通过。复用本次构建的依赖，以 rustc --test 运行 16 项测试，覆盖共享设备身份、跨进程同步锁、原库配置与下载。未重新验收上游 QJS 全套测试。

## 2027-01-02 (R244BB) TS 校验桥接补齐

- 新增 `nsh/workbench/src/rossiCloudSync.ts`（`153` 行）与 `nsh/workbench/src/rossiCloudSync.test.ts`（`125` 行），对接 `venire-breeze-nshm::validate_cloud_sync` 与 `venire_state_core::domain::rossi_sync_config`，提供脱敏报告归一化、`breeze-server` 显式拒绝、预检与零凭据泄露校验（未向已超 1000 行的 `rossiBackend.ts` 继续堆叠）。
- `/opt/homebrew/bin/bun test nsh/workbench/src/rossiCloudSync.test.ts nsh/workbench/src/rossiQueryClient.test.ts` — `8 pass, 0 fail, 40 expect() calls`（exit `0`）。
- 磁盘 `/System/Volumes/Data` 仅剩 `2.1Gi`（100%），本轮未执行 Cargo/NSH 构建，任务保持 `In Progress`（未标 `VERIFIED`）。交接见 `nsh/migration/handoffs/20270102-r244bb_hel-to-coordinator_nsh92-sync-validation-ts-bridge.md`。
