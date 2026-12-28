---
id: 20261228-r52_nsh43-frb-split-prep
from: worker-r52
to: coordinator
task: NSH-43
type: handoff
status: open
created: 2026-12-28 19:03
supersedes-supplement: 20261228-r48_nsh43-core-frb-decouple-plan
---

# NSH-43 第一步：FRB 耦合核对、可执行拆分 Diff 与 Flutter `*_frb` 兼容验证清单（R52）

## 摘要

已完成 `backlog/tasks/nsh-43` 第一步复核与可执行拆分方案定稿，**零修改**现有源码、`Cargo.toml`、`vendor/` 或 `flutter/`，**未执行 `git commit`**。

相比 `20261228-r48_nsh43-core-frb-decouple-plan.md`，本轮新增核对并补齐 3 个关键实施细节：
1. **最新 NSH 扩展现状**：仓库已于 `2026-12-28 18:45` 新增 `nsh/workbench/ext/venire-novel-nshm`（`NSH-60` PoC，`nsh-core = "0.11.1"`，目前内联简易 `parse`/`paginate`/`set_progress`/`get_progress`）。在 `core/venire_novel_core` 剥离 FRB 后，应优先让 `venire-novel-nshm` 直接依赖纯 `core/venire_novel_core`（遵循 `AGENTS.md` 的 `nshm` 唯一主桥接规范），避免平行重复实现。
2. **Dart `frb_generated.dart` 精确哈希与加载路径双端核对**：
   - `venire_novel_core`：`FLUTTER_RUST_BRIDGE_CODEGEN_CONTENT_HASH = 801932779` ↔ `flutter/packages/venire_novel_reader/lib/src/rust/frb_generated.dart` `rustContentHash => 801932779`（`codegenVersion => '2.13.0'`，`stem: 'venire_novel_core'`，`ioDirectory: '../../../core/venire_novel_core/target/release/'`）。
   - `venire_bubbles_core`：`FLUTTER_RUST_BRIDGE_CODEGEN_CONTENT_HASH = -1761022486` ↔ `flutter/packages/venire_workspace_bubbles/lib/src/rust/frb_generated.dart` `rustContentHash => -1761022486`（`codegenVersion => '2.13.0'`，`stem: 'venire_bubbles_core'`，`ioDirectory: '../../../core/venire_bubbles_core/target/release/'`）。
3. **给出可直接 `git apply` 的最小拆分 diff**（覆盖 `core/*`、`bindings/*_frb`、`Taskfile.yml`），并将 `core/venire_bubbles_core/src/ffi.rs` 第 280/298/323/328/337 行 5 个 `pub(crate)` JSON 编解码函数明确提升为 `pub`。

## 实测状态与阻塞说明

- **任务性质**：只读核对 + 可执行 diff 准备（`NSH-43` 尚未实施改动，**不得标为 `VERIFIED`**）。
- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - `Data dir: /Users/glow/.zeron`
  - `Engine: running (pid 47117)`
  - `IPC: not listening on 127.0.0.1:27654`（无法通过 IPC 转发 `mcp`/`run_command`）
- **工具链可用性**：
  - `cargo`: `/opt/homebrew/opt/rustup/bin/cargo`
  - `rustc`: `/opt/homebrew/opt/rustup/bin/rustc`
  - `flutter`: `/opt/homebrew/bin/flutter`
  - `dart`: `/opt/homebrew/bin/dart`
- **构建目录阻塞**：`ls -ld /Volumes/BOX/rossi-target` 返回 `Operation not permitted`（受限 shell 无法访问外置 SSD 构建缓存）。为遵守不往内盘或 `/tmp` 写 Rust `target` 的约束，本轮未强行跑 `cargo check` / `cargo test`；具体验证命令已列入第五节供非受限终端执行。
- **四联图说明**：本卡为纯 Rust Core/FRB 绑定解耦规划，无 UI 改动，不涉及 Flutter vs NSH 四联图。

---

## 一、FRB 耦合点核对表（精准到文件与行号）

除以下文件外，`core/venire_novel_core/src/` 与 `core/venire_bubbles_core/src/` 其余领域模块中检索 `flutter_rust_bridge|frb_generated|frb_api` 为 **0 命中**。

| Crate | 文件 | 耦合行/符号 | 处理方式 |
| --- | --- | --- | --- |
| `venire_novel_core` | `Cargo.toml` | L9 `crate-type = ["rlib", "cdylib", "staticlib"]`；L13 `flutter_rust_bridge = "=2.13.0"`；L19 `[lints.rust] unexpected_cfgs` (`cfg(frb_expand)`) | Core 改为 `crate-type = ["rlib"]`，移除 FRB 依赖与 `frb_expand` lint |
| `venire_novel_core` | `src/lib.rs` | L6 `pub mod frb_api;`；L7 `mod frb_generated;` | 删除两行，其余 `pub use` 与 `#[cfg(test)]` 全部保留 |
| `venire_novel_core` | `src/frb_api.rs` | L35 `#[frb(init)] init_venire_novel_frb`；L56 `#[frb(sync)] dispose_document`；L166 `#[frb(sync)] prefs_normalize`；共 12 个导出 + 1 单测 | `git mv` 至 `bindings/venire_novel_frb/src/frb_api.rs`，将 `crate::` 替换为 `venire_novel_core::` |
| `venire_novel_core` | `src/frb_generated.rs` | L42 `FLUTTER_RUST_BRIDGE_CODEGEN_CONTENT_HASH = 801932779`；全部 `wire__crate__frb_api__*` | `git mv` 至 `bindings/venire_novel_frb/src/frb_generated.rs`（原样保留，不改 hash 与 wire 名） |
| `venire_bubbles_core` | `Cargo.toml` | L9 `crate-type = ["rlib", "cdylib", "staticlib"]`；L13 `flutter_rust_bridge = "=2.13.0"`；L18 `[lints.rust] unexpected_cfgs` (`cfg(frb_expand)`) | Core 改为 `crate-type = ["rlib"]`，移除 FRB 依赖与 `frb_expand` lint |
| `venire_bubbles_core` | `src/lib.rs` | L4 `pub mod frb_api;`；L5 `mod frb_generated;` | 删除两行，其余 `pub use` 与 `#[cfg(test)] mod tests` 全部保留 |
| `venire_bubbles_core` | `src/ffi.rs` | L280 `create_engine_from_json`、L298 `dispatch_engine_json`、L323 `snapshot_engine_json`、L328 `resolve_placement_json`、L337 `estimate_bytes_json`（当前均为 `pub(crate)`） | 提升为 `pub`（供 `bindings/venire_bubbles_frb` 与 `nshm` 外部 crate 直接复用，无需改逻辑） |
| `venire_bubbles_core` | `src/frb_api.rs` | L15 `#[frb(init)] init_venire_bubbles_frb`；L20/30/37/48/59/64 共 6 个 `#[frb(sync)]` + 1 单测 | `git mv` 至 `bindings/venire_bubbles_frb/src/frb_api.rs`，将 `crate::` 替换为 `venire_bubbles_core::` |
| `venire_bubbles_core` | `src/frb_generated.rs` | L42 `FLUTTER_RUST_BRIDGE_CODEGEN_CONTENT_HASH = -1761022486`；全部 `wire__crate__frb_api__*` | `git mv` 至 `bindings/venire_bubbles_frb/src/frb_generated.rs`（原样保留） |

### Flutter 侧硬编码库名与路径核对

- `flutter/packages/venire_novel_reader/lib/src/rust/frb_generated.dart:81-82`：`stem: 'venire_novel_core'`, `ioDirectory: '../../../core/venire_novel_core/target/release/'`
- `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart:43-45,69-70`：`libvenire_novel_core.dylib` / `venire_novel_core.dll` / `libvenire_novel_core.so`，探测 `core/venire_novel_core/target/{release,debug}/$name`
- `flutter/packages/venire_workspace_bubbles/lib/src/rust/frb_generated.dart:81-82`：`stem: 'venire_bubbles_core'`, `ioDirectory: '../../../core/venire_bubbles_core/target/release/'`
- `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart:65-67,97-98`：`libvenire_bubbles_core.dylib` / `venire_bubbles_core.dll` / `libvenire_bubbles_core.so`，探测 `core/venire_bubbles_core/target/{release,debug}/$fileName`

> **零改 Flutter 策略**：`bindings/*_frb/Cargo.toml` 中保留 `[lib] name = "venire_novel_core"` / `"venire_bubbles_core"`（而 `[package] name` 分别为 `venire_novel_frb` / `venire_bubbles_frb`），并保持 `pub mod frb_api; mod frb_generated;`。这样编译出的动态库文件名、导出符号与 `rustContentHash` 与旧版 Flutter 100% 兼容，`frb_generated*.dart` **零改动**。

---

## 二、可执行拆分步骤（实施时顺序执行）

```bash
# 1. 创建 bindings/*_frb 目录并迁移 FRB 文件（保留 git 历史）
mkdir -p bindings/venire_novel_frb/src bindings/venire_bubbles_frb/src
git mv core/venire_novel_core/src/frb_api.rs bindings/venire_novel_frb/src/frb_api.rs
git mv core/venire_novel_core/src/frb_generated.rs bindings/venire_novel_frb/src/frb_generated.rs
git mv core/venire_bubbles_core/src/frb_api.rs bindings/venire_bubbles_frb/src/frb_api.rs
git mv core/venire_bubbles_core/src/frb_generated.rs bindings/venire_bubbles_frb/src/frb_generated.rs

# 2. 应用下方第三节 diff（修改 Core Cargo.toml/lib.rs/ffi.rs、frb_api.rs import、Taskfile.yml，并新增 bindings/*_frb/Cargo.toml & lib.rs）
```

---

## 三、精确拆分 Diff

```diff
diff --git a/core/venire_novel_core/Cargo.toml b/core/venire_novel_core/Cargo.toml
--- a/core/venire_novel_core/Cargo.toml
+++ b/core/venire_novel_core/Cargo.toml
@@ -6,18 +6,13 @@ license = "GPL-3.0-or-later"
 description = "Domain-agnostic Rust novel reader core for Venire: source parsing, UTF-16 anchors, outline, search, speech segmentation (ADR-0025)."
 
 [lib]
 name = "venire_novel_core"
-crate-type = ["rlib", "cdylib", "staticlib"]
+crate-type = ["rlib"]
 
 [dependencies]
-flutter_rust_bridge = "=2.13.0"
 regex = "1.13"
 serde = { version = "1.0", features = ["derive"] }
 serde_json = "1.0"
 
-[lints.rust]
-unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }
-
 [dev-dependencies]
 insta = "1.49.0"

diff --git a/core/venire_novel_core/src/lib.rs b/core/venire_novel_core/src/lib.rs
--- a/core/venire_novel_core/src/lib.rs
+++ b/core/venire_novel_core/src/lib.rs
@@ -3,8 +3,6 @@
 
 pub mod anchor;
 pub mod document;
-pub mod frb_api;
-mod frb_generated;
 pub mod layout;
 pub mod marks;
 pub mod model;

diff --git a/core/venire_bubbles_core/Cargo.toml b/core/venire_bubbles_core/Cargo.toml
--- a/core/venire_bubbles_core/Cargo.toml
+++ b/core/venire_bubbles_core/Cargo.toml
@@ -6,15 +6,10 @@ license = "GPL-3.0-or-later"
 description = "Domain-agnostic Rust workspace bubble state machine, retention policy, and placement engine for Venire (Ptilo, Rossi, and shared Flutter/Rust apps)."
 
 [lib]
 name = "venire_bubbles_core"
-crate-type = ["rlib", "cdylib", "staticlib"]
+crate-type = ["rlib"]
 
 [dependencies]
-flutter_rust_bridge = "=2.13.0"
 serde = { version = "1.0", features = ["derive"] }
 serde_json = "1.0"
-
-[lints.rust]
-unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }

diff --git a/core/venire_bubbles_core/src/lib.rs b/core/venire_bubbles_core/src/lib.rs
--- a/core/venire_bubbles_core/src/lib.rs
+++ b/core/venire_bubbles_core/src/lib.rs
@@ -1,8 +1,6 @@
 pub mod engine;
 mod engine_persistence;
 pub mod ffi;
-pub mod frb_api;
-mod frb_generated;
 pub mod model;
 pub mod placement;
 pub mod retention;

diff --git a/core/venire_bubbles_core/src/ffi.rs b/core/venire_bubbles_core/src/ffi.rs
--- a/core/venire_bubbles_core/src/ffi.rs
+++ b/core/venire_bubbles_core/src/ffi.rs
@@ -277,7 +277,7 @@ pub(crate) fn ...
-pub(crate) fn create_engine_from_json(raw: &str) -> BubbleEngine {
+pub fn create_engine_from_json(raw: &str) -> BubbleEngine {
@@ -295,7 +295,7 @@
-pub(crate) fn dispatch_engine_json(engine: &mut BubbleEngine, raw: &str) -> String {
+pub fn dispatch_engine_json(engine: &mut BubbleEngine, raw: &str) -> String {
@@ -320,17 +320,17 @@
-pub(crate) fn snapshot_engine_json(engine: &BubbleEngine) -> String {
+pub fn snapshot_engine_json(engine: &BubbleEngine) -> String {
@@ -325,7 +325,7 @@
-pub(crate) fn resolve_placement_json(raw: &str) -> String {
+pub fn resolve_placement_json(raw: &str) -> String {
@@ -334,7 +334,7 @@
-pub(crate) fn estimate_bytes_json(raw: &str) -> i64 {
+pub fn estimate_bytes_json(raw: &str) -> i64 {

diff --git a/bindings/venire_novel_frb/src/frb_api.rs b/bindings/venire_novel_frb/src/frb_api.rs
--- a/bindings/venire_novel_frb/src/frb_api.rs
+++ b/bindings/venire_novel_frb/src/frb_api.rs
@@ -6,11 +6,11 @@ use std::collections::HashMap;
 use std::sync::atomic::{AtomicU64, Ordering};
 use std::sync::{LazyLock, Mutex};
 
-use crate::anchor::Anchor;
-use crate::document::Document;
-use crate::layout::{self, HostResults, LayoutCache, MeasureRequest, MeasureResult, Viewport};
-use crate::model::BlockKind;
-use crate::prefs::Preferences;
+use venire_novel_core::anchor::Anchor;
+use venire_novel_core::document::Document;
+use venire_novel_core::layout::{self, HostResults, LayoutCache, MeasureRequest, MeasureResult, Viewport};
+use venire_novel_core::model::BlockKind;
+use venire_novel_core::prefs::Preferences;
@@ -38,7 +38,7 @@ pub fn init_venire_novel_frb() {
 pub fn parse_document(source: String, local_txt: bool) -> u64 {
-    let doc = crate::parse::parse_str(&source, local_txt);
+    let doc = venire_novel_core::parse::parse_str(&source, local_txt);
@@ -132,7 +132,7 @@ pub fn paginate(
 pub fn search(handle: u64, query: String, regex: bool, case_sensitive: bool) -> String {
     with_entry(handle, |e| {
-        let r = crate::search::find(&e.doc, &query, regex, case_sensitive, None);
+        let r = venire_novel_core::search::find(&e.doc, &query, regex, case_sensitive, None);
         serde_json::to_string(&r).unwrap_or_else(|_| "{}".into())
     })
 }

diff --git a/bindings/venire_bubbles_frb/src/frb_api.rs b/bindings/venire_bubbles_frb/src/frb_api.rs
--- a/bindings/venire_bubbles_frb/src/frb_api.rs
+++ b/bindings/venire_bubbles_frb/src/frb_api.rs
@@ -2,8 +2,8 @@ use std::collections::HashMap;
 use std::sync::atomic::{AtomicU64, Ordering};
 use std::sync::{LazyLock, Mutex};
 
-use crate::engine::BubbleEngine;
-use crate::ffi::{
+use venire_bubbles_core::engine::BubbleEngine;
+use venire_bubbles_core::ffi::{
     create_engine_from_json, dispatch_engine_json, estimate_bytes_json, resolve_placement_json,
     snapshot_engine_json,
 };

diff --git a/Taskfile.yml b/Taskfile.yml
--- a/Taskfile.yml
+++ b/Taskfile.yml
@@ -377,23 +377,27 @@ tasks:
   rust:bubbles:
     desc: 编译领域无关共享气泡核心动态库 libvenire_bubbles_core（供 Ptilo / Rossi / 外部项目共用）
-    dir: core/venire_bubbles_core
+    dir: bindings/venire_bubbles_frb
     cmds:
       - cargo build --release
 
   test:bubbles-rust:
     desc: 运行 core/venire_bubbles_core 全部 Rust 单元测试
     cmds:
       - cargo test --offline --manifest-path core/venire_bubbles_core/Cargo.toml
+      - cargo test --offline --manifest-path bindings/venire_bubbles_frb/Cargo.toml
 
   rust:novel:
     desc: 编译领域无关小说阅读器核心 libvenire_novel_core（ADR-0025）
-    dir: core/venire_novel_core
+    dir: bindings/venire_novel_frb
     cmds:
       - cargo build --release
 
   test:novel-rust:
     desc: 运行 core/venire_novel_core 全部 Rust 单元测试
     cmds:
       - cargo test --offline --manifest-path core/venire_novel_core/Cargo.toml
+      - cargo test --offline --manifest-path bindings/venire_novel_frb/Cargo.toml
```

### 新增文件清单（`bindings/*_frb`）

1. `bindings/venire_novel_frb/Cargo.toml`
```toml
[package]
name = "venire_novel_frb"
version = "0.1.0"
edition = "2024"
license = "GPL-3.0-or-later"
description = "Flutter FRB 2.13.0 binding for venire_novel_core (legacy Flutter compatibility)."

[lib]
name = "venire_novel_core"
crate-type = ["rlib", "cdylib", "staticlib"]

[dependencies]
flutter_rust_bridge = "=2.13.0"
serde_json = "1.0"
venire_novel_core = { path = "../../core/venire_novel_core" }

[lints.rust]
unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }
```
2. `bindings/venire_novel_frb/src/lib.rs`
```rust
pub mod frb_api;
mod frb_generated;
```
3. `bindings/venire_bubbles_frb/Cargo.toml`
```toml
[package]
name = "venire_bubbles_frb"
version = "0.1.0"
edition = "2024"
license = "GPL-3.0-or-later"
description = "Flutter FRB 2.13.0 binding for venire_bubbles_core (legacy Flutter compatibility)."

[lib]
name = "venire_bubbles_core"
crate-type = ["rlib", "cdylib", "staticlib"]

[dependencies]
flutter_rust_bridge = "=2.13.0"
venire_bubbles_core = { path = "../../core/venire_bubbles_core" }

[lints.rust]
unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }
```
4. `bindings/venire_bubbles_frb/src/lib.rs`
```rust
pub mod frb_api;
mod frb_generated;
```

---

## 四、与 `nsh/workbench/ext/venire-novel-nshm` 的收敛建议

当前 `nsh/workbench/ext/venire-novel-nshm/Cargo.toml` 仅有 `nsh-core = "0.11.1"`、`serde`、`serde_json`，`src/lib.rs` 为 `NSH-60` PoC 独立简化实现。拆分落地后，**无需**再额外维护一份平行的 `bindings/venire_novel_nsh`，或可将 `venire-novel-nshm` 直接改为依赖 `venire_novel_core = { path = "../../../../core/venire_novel_core" }`（按 `AGENTS.md`：`nshm` 作为 NSH 唯一主桥接，自动生成 `.d.ts`）。`venire_bubbles` 同理，后续新增 `venire-bubbles-nshm` 直接依赖纯 `core/venire_bubbles_core`。

---

## 五、Flutter `*_frb` 兼容验证清单（实施后逐项打勾）

> 所有 Cargo 命令强制使用外置构建缓存：`export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`。

- [ ] **1. 纯 Core 零 FRB 依赖门禁**
  ```bash
  cargo tree --offline --manifest-path core/venire_novel_core/Cargo.toml | grep -i flutter_rust_bridge && exit 1 || echo "OK: novel core FRB-free"
  cargo tree --offline --manifest-path core/venire_bubbles_core/Cargo.toml | grep -i flutter_rust_bridge && exit 1 || echo "OK: bubbles core FRB-free"
  ```
- [ ] **2. 纯 Core 编译与单测回归**
  ```bash
  cargo check --offline --manifest-path core/venire_novel_core/Cargo.toml
  cargo test --offline --manifest-path core/venire_novel_core/Cargo.toml
  cargo check --offline --manifest-path core/venire_bubbles_core/Cargo.toml
  cargo test --offline --manifest-path core/venire_bubbles_core/Cargo.toml
  ```
- [ ] **3. `*_frb` 动态库构建与 hash/符号核对**
  ```bash
  cargo build --release --offline --manifest-path bindings/venire_novel_frb/Cargo.toml
  cargo test --offline --manifest-path bindings/venire_novel_frb/Cargo.toml
  cargo build --release --offline --manifest-path bindings/venire_bubbles_frb/Cargo.toml
  cargo test --offline --manifest-path bindings/venire_bubbles_frb/Cargo.toml
  ```
  - 确认产物为 `libvenire_novel_core.dylib` / `libvenire_bubbles_core.dylib`（与 Dart `stem` 一致）。
  - 确认 `frb_generated.rs` 中 `CONTENT_HASH` 仍为 `801932779` 与 `-1761022486`。
- [ ] **4. Flutter 侧零改动分析与桥接测试**
  - 如旧版 Dart loader 仅探测 `core/venire_*_core/target/{release,debug}/`，需在 `rust_novel_native.dart` / `rust_bubble_ffi_native.dart` 增加回退或确认 `CARGO_TARGET_DIR` 拷贝/软链路径后执行：
  ```bash
  dart analyze flutter/packages/venire_novel_reader flutter/packages/venire_workspace_bubbles
  flutter test flutter/packages/venire_novel_reader/test/frb_bridge_test.dart
  flutter test flutter/packages/venire_workspace_bubbles/test/rust_ffi_and_widgets_test.dart
  ```
- [ ] **5. 独立提交约束**（实施阶段由用户/调度者执行）
  - 仅暂存 `core/venire_{novel,bubbles}_core`、`bindings/venire_{novel,bubbles}_frb`、`Taskfile.yml`，不混入 UI 重写、`.gen.tsx` 或 `vendor/` 改动；不加 Agent 署名。

## 需要调度者处理的事项

- [ ] 在非受限 macOS 终端（可访问 `/Volumes/BOX/rossi-target`）应用第三节 diff 并执行第五节全部验证命令。
- [ ] 决定 `bindings/*_frb` 是否保持 `[lib] name = "venire_*_core"` 以实现旧版 Flutter 零改动，并在 `rust_novel_native.dart` / `rust_bubble_ffi_native.dart` 补上 `bindings/venire_*_frb/target/` 的探测候选路径。
- [ ] 确认 `NSH-60` 的 `nsh/workbench/ext/venire-novel-nshm` 直接依赖纯 `core/venire_novel_core`，不再另建平行的 `bindings/venire_novel_nsh`。
