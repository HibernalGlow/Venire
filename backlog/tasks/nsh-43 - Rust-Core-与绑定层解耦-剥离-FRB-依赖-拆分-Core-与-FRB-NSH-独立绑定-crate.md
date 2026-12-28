---
id: NSH-43
title: Rust Core 与绑定层解耦（剥离 FRB 依赖，拆分 Core 与 FRB/NSH 独立绑定 crate）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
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
  venire_novel_nsh/       # NSH Rust 接口适配
  venire_bubbles_frb/     # Flutter FRB 薄适配（兼容旧版 Flutter）
  venire_bubbles_nsh/     # NSH Rust 接口适配
```

### 强约束
- **必须保持与老版 Flutter 完全兼容**：`venire_novel_frb` / `venire_bubbles_frb` 保持既有 Dart 绑定 API 签名与行为不变，确保旧版 Flutter 仍可独立编译与运行。
- **独立提交**：本任务改动（Core 拆分、workspace Cargo.toml、FRB 兼容适配、NSH binding）须作为独立内聚提交，不与 UI 重写或 `.gen.tsx` 改动混提。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `venire_novel_core` 与 `venire_bubbles_core` 的 `Cargo.toml` 移除 FRB 直接依赖，`cargo check` 通过且无任何 Flutter/Dart 专属类型泄露。
- [ ] #2 新增独立 `bindings/*_frb` 与 `bindings/*_nsh`（或在现有 `bindings/` 约定位置落位），现有 Flutter `frb_generated.dart` 调用兼容通过。
- [ ] #3 `cargo test` 覆盖两个纯 Core 的核心状态机与解析/分页回归用例，且老版 Flutter 侧分析/编译无新增回归。
- [ ] #4 本任务以独立 Git 提交落盘（遵循用户身份、无 Agent 署名、不动无关 `vendor/` 改动）。
<!-- AC:END -->
