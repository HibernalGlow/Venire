---
id: NSH-89
title: '[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用'
status: To Do
assignee: []
created_date: '2026-12-30T00:42:00Z'
labels:
  - nsh
  - gpui
  - ci
  - github-actions
  - infra
  - p2
milestone: m-2
dependencies: []
references:
  - .github/workflows/nsh-gpui-host.yml
  - .github/workflows/unified-macos.yml
  - nsh/workbench/nsh.json
  - nsh/workbench/nsh.lock
  - nsh/rust-toolchain.toml
  - nsh/workbench/WulfperlSkwirTabView.tsx
  - nsh/workbench/src/wulfperlTabViewHelpers.ts
  - Taskfile.yml
  - AGENTS.md
priority: medium
ordinal: 89000
workflow_history:
  - at: '2026-12-30T00:42:00Z'
    status: To Do
    note: 已起草 .github/workflows/nsh-gpui-host.yml（含 Swatinem/rust-cache、paths 过滤、dependency hash 与可选 Release 上传）及对应任务卡；待首次云端试跑核对 nsh 0.11.1 的 gpui 打包命令与本地拉取复用脚本。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`nsh/workbench` 依赖 7 个 Rust `nshm` 包（`nsh-m3 0.3.3` + 6 个本地 `ext/*`），因此**无法直接复用官方预编译的 `runtime/gpui/nsh-gpui-host`**，首次运行 `task nsh NSH_TARGET=gpui` 必须编译包含这些模块的自定义 GPUI Host。

本任务将自定义 GPUI Host 的冷编译下沉到 GitHub Actions（`macos-15` Apple Silicon arm64），并配合 `paths` 过滤与依赖 Hash：
- **不随 TSX 变动重编**：仅在 `nsh/workbench/ext/**`、`nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`nsh/rust-toolchain.toml`、`nsh/.cargo/**` 或工作流本身变化时触发。
- **独立于 Skwir AppKit dylib**：`ext/venire-skwir-native` 仅通过 `#[native_components(macos)]` 注册 `dev.venire/skwir`；前端已通过 `canMountSkwirNativeView(platform, SkwirNative.available())` 在 `gpui` 后端自动回退至跨平台 Skwir 浏览器面板，因此云端 GPUI Host 无需打包 `libvenire_skwir_view.dylib`。
- **缓存与版本锁定**：使用 `Swatinem/rust-cache@v2` 缓存 Rust 依赖与编译产物，并按 `nsh` CLI 版本 + `nsh.json` / `nsh.lock` / `rust-toolchain.toml` / `ext/**` 生成 16 位 SHA-256 hash 命名产物。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 首次通过 `workflow_dispatch` 在 GitHub Actions `macos-15` 试跑 `.github/workflows/nsh-gpui-host.yml`，确认 `nsh 0.11.1` 安装、`nsh check` 与 `nsh package --target gpui`（或对应自定义宿主构建命令）顺利通过。
- [ ] #2 校验产物包含全部 7 个 `nshm` 依赖且不依赖 `libvenire_skwir_view.dylib`；产物与 `.sha256` 校验文件正常上传。
- [ ] #3 确认纯 TSX 改动（不触碰 `ext/**`、`nsh.json`、`nsh.lock`、`rust-toolchain.toml`）不会触发工作流。
- [ ] #4 验证本地下载产物后清理 macOS quarantine 属性（`xattr -dr com.apple.quarantine`）可正常启动并加载本地 TSX 工作台，Skwir 面板在 GPUI 模式下自动回退为跨平台浏览器。
- [ ] #5 补充本地按 hash 自动拉取/校验/启动的 `Taskfile.yml` 辅助任务（可选，不改变默认 `task nsh` AppKit 行为），并在真机验证后更新本卡状态。
<!-- AC:END -->

## Constraints

- 云端与本地须严格对齐 `nsh` CLI 版本（`0.11.1`）、`nsh/rust-toolchain.toml`（`nightly`）、`nsh.lock` 与 `Cargo.lock`。
- GitHub Actions macOS arm64 Runner 成本高于 Linux：保持 `paths` 严格过滤，`save-if` 限定仅 `main` 分支写入 `rust-cache`。
- 未经真机 CI 与本地拉取验证前，保持 `status: To Do`。
