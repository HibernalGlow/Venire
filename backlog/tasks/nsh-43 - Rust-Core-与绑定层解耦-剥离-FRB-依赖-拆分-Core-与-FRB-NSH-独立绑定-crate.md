---
id: NSH-43
title: Rust Core 与绑定层解耦（剥离 FRB 依赖，拆分 Core 与 FRB/NSH 独立绑定 crate）
status: Done
assignee:
  - '@neon-nsh43'
created_date: '2026-12-28 18:04'
updated_date: '2026-12-31 08:20'
labels:
  - rust-first
  - core
  - bindings
  - flutter-compat
  - p0
dependencies: []
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 `core/venire_bubbles_core` 与 `core/venire_novel_core` 中直接耦合的 `flutter_rust_bridge` (FRB) 依赖与 `frb_api.rs` 生成代码剥离，拆分为纯框架无关 Core 与独立绑定层 crate：

```text
core/
  venire_novel_core/      # 纯解析/分页/搜索/锚点，零前端依赖
  venire_bubbles_core/    # 纯气泡状态机/LRU/焦点栈，零前端依赖
bindings/
  venire_novel_frb/       # Flutter FRB 薄适配（兼容旧版 Flutter）
  venire_bubbles_frb/     # Flutter FRB 薄适配（兼容旧版 Flutter）
nsh/workbench/ext/
  venire-novel-nshm/      # NSH Native Module (nshm) 薄适配（零 FRB）
  venire-bubbles-nshm/    # NSH Native Module (nshm) 薄适配（零 FRB）
```

### 强约束
- **必须保持与老版 Flutter 完全兼容**：`venire_novel_frb` / `venire_bubbles_frb` 保持既有 Dart 绑定 API 签名与行为不变，确保旧版 Flutter 仍可独立编译与运行。
- **独立提交**：本任务改动（Core 拆分、workspace Cargo.toml、FRB 兼容适配、NSH binding）须作为独立内聚提交，不与 UI 重写或 `.gen.tsx` 改动混提。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `venire_novel_core` 与 `venire_bubbles_core` 的 `Cargo.toml` 移除 FRB 直接依赖，`cargo check` 通过且无任何 Flutter/Dart 专属类型泄露。
- [x] #2 新增独立 `bindings/*_frb` 与 `bindings/*_nsh`（或在现有 `bindings/` 约定位置落位），现有 Flutter `frb_generated.dart` 调用兼容通过。
- [x] #3 `cargo test` 覆盖两个纯 Core 的核心状态机与解析/分页回归用例，且老版 Flutter 侧分析/编译无新增回归。
- [x] #4 本任务以独立 Git 提交落盘（遵循用户身份、无 Agent 署名、不动无关 `vendor/` 改动）。
<!-- AC:END -->

## Implementation Notes

- 2026-12-31 (`V29-R234-NEON-NSH43`):
  - 纯 Core：`core/venire_bubbles_core` 与 `core/venire_novel_core` 已彻底移除 `flutter_rust_bridge` 依赖、`frb` feature、`cfg(frb_expand)` lint、`src/frb_api.rs` 与 `src/frb_generated.rs`，收敛为纯 `rlib`。`cargo tree --offline -e normal --prefix none` 确认零 `flutter_rust_bridge`、零 `nsh-core`。
  - 独立 FRB 薄适配：新增 `bindings/venire_bubbles_frb` 与 `bindings/venire_novel_frb`（`[lib] name` 保持 `venire_bubbles_core` / `venire_novel_core`，通过依赖重命名 `bubbles_core` / `novel_core` 复用纯 Core，零改旧版 Flutter `frb_generated*.dart` 与加载器）；新增 `bindings/rust-toolchain.toml` 对齐 `core/rust-toolchain.toml`。
  - NSH 绑定层：`nsh/workbench/ext/venire-bubbles-nshm` 与 `nsh/workbench/ext/venire-novel-nshm` 复用同一套纯 Core（零 FRB）。
  - 统一验证（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
    - `core/venire_bubbles_core`: `cargo check` / `cargo test --offline` → 11 passed, 0 failed
    - `core/venire_novel_core`: `cargo check` / `cargo test --offline` → 16 passed, 0 failed
    - `bindings/venire_bubbles_frb`: `cargo check` / `cargo test --offline` → 1 passed, 0 failed；产物 `libvenire_bubbles_core.dylib`
    - `bindings/venire_novel_frb`: `cargo check` / `cargo test --offline` → 1 passed, 0 failed；产物 `libvenire_novel_core.dylib`
    - `nsh/workbench/ext/venire-bubbles-nshm`: `cargo check` / `cargo test --offline` → 2 passed, 0 failed
    - `nsh/workbench/ext/venire-novel-nshm`: `cargo check` / `cargo test --offline` → 6 passed, 0 failed
    - 旧版 Flutter（`mise exec flutter@3.50.0`）：`flutter analyze flutter/packages/venire_workspace_bubbles flutter/packages/venire_novel_reader`（0 errors, 0 warnings）；`flutter test --no-pub flutter/packages/venire_novel_reader/test/frb_bridge_test.dart`（2/2 passed）；`flutter test --no-pub flutter/packages/venire_workspace_bubbles/test/rust_ffi_and_widgets_test.dart`（7/7 passed）。
  - 独立提交：`e31a7675f354b726ff824226852436433dc85012` (`refactor(core-bindings): extract FRB adapters into bindings/ crates`)。
  - 交接单：`nsh/migration/handoffs/20261231-0820_neon-nsh43-to-coordinator_v29-r234-nsh43-core-bindings-decouple.md`。
