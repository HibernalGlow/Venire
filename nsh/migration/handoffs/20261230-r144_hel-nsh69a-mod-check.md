# V29-R144-HEL-NSH69A-MOD-CHECK — `thumb_pool/mod.rs` 导出核对与最小 `ThumbCache<String>` 接线 Patch

- **状态**：只读核对完成（未修改任何源码）
- **核对依据**：
  - `nsh/migration/handoffs/20261230-r143_hel-nsh69a-wiring-sheet.md`
  - `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`（全文）
  - `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（重点核对第 1–80 行；同时确认现有 7 个桥接方法与 `json_escape`）
- **工具与验证说明**：严守工具约束，未调用 `run_command` / `grep_search`；构建、`cargo test`、`nsh check` 与提交由宿主机 AGY 兜底执行。

## 1. `thumb_pool/mod.rs` `pub use cache::{...}` 缺失符号核对结果

`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs` 第 12–15 行当前为：

```rust
pub use cache::{
    APART_EPOCH, Ask, BUDGET_BYTES, LARGE_PX, MEDIUM_PX, SMALL_BUDGET_BYTES, SMALL_PX, SQUARE_PX,
    ThumbCache, WHOLE_FLAG, is_apart, is_whole, side_px,
};
```

与 `r143` §1.1 检查清单逐项比对（**13/13 全部已导出，缺失 0 项**）：

| 类别 | 符号 | `mod.rs` 状态 |
| --- | --- | --- |
| 常量 | `BUDGET_BYTES` | 已导出 |
| 常量 | `SMALL_BUDGET_BYTES` | 已导出 |
| 常量 | `WHOLE_FLAG` | 已导出 |
| 常量 | `SMALL_PX` | 已导出 |
| 常量 | `SQUARE_PX` | 已导出 |
| 常量 | `MEDIUM_PX` | 已导出 |
| 常量 | `LARGE_PX` | 已导出 |
| 常量 | `APART_EPOCH` | 已导出 |
| 辅助函数 | `side_px` | 已导出 |
| 辅助函数 | `is_whole` | 已导出 |
| 辅助函数 | `is_apart` | 已导出 |
| 结构体 | `Ask` | 已导出 |
| 结构体 | `ThumbCache` | 已导出 |

- `lib.rs` 第 11 行已声明 `pub mod thumb_pool;`，**无需修改 `thumb_pool/mod.rs`**，可直接引用 `thumb_pool::ThumbCache<String>`。
- `thumb_pool/mod.rs` 亦已 `pub use scheduler::{...}` 且内置 `end_to_end_scroll_budget_rerank_and_cancel_pipeline`（其中直接使用 `let mut cache: ThumbCache<String> = ThumbCache::new();`）。

## 2. 最小 `ThumbCache<String>` 接线 Patch 片段（仅改 `src/lib.rs`）

设计原则：
- 保持 `lib.rs` 零新增外部依赖（复用既有 `json_escape` 与 `std::sync::{Mutex, OnceLock}`）。
- **不动**现有 7 个 `WulfperlBridge` 方法签名与行为（`backend_status`、`available_roots`、`list_directory`、`tag_index`、`edit_tag`、`open_source`、`render_page`）。
- 延后 `render_page` 旁路缓存至二阶段（接入前须保证切换 `path` 时调用 `clear()` 防跨源串图）。

```diff
--- a/nsh/workbench/ext/venire-wulfperl-native/src/lib.rs
+++ b/nsh/workbench/ext/venire-wulfperl-native/src/lib.rs
@@ -4,7 +4,7 @@
 
 use std::ffi::{CStr, CString, c_char, c_void};
 use std::path::PathBuf;
-use std::sync::OnceLock;
+use std::sync::{Mutex, OnceLock};
 
 use nsh_core::prelude::*;
 
@@ -19,6 +19,11 @@
 }
 
 static FFI: OnceLock<Result<LoadedWulfperlFfi, String>> = OnceLock::new();
+static THUMB_CACHE: OnceLock<Mutex<thumb_pool::ThumbCache<String>>> = OnceLock::new();
+
+fn thumb_cache() -> &'static Mutex<thumb_pool::ThumbCache<String>> {
+    THUMB_CACHE.get_or_init(|| Mutex::new(thumb_pool::ThumbCache::new()))
+}
 
 #[native_module("venire-wulfperl-native")]
 fn native(registry: &mut Registry) {
@@ -89,6 +94,74 @@
         );
         run_blocking(move || dispatch_blocking("render_page", &params)).await
     }
+
+    /// Plans a thumbnail frame on the shared `ThumbCache<String>` and returns an `Ask` JSON snapshot.
+    pub fn thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>) -> String {
+        let mut cache = thumb_cache()
+            .lock()
+            .unwrap_or_else(|poisoned| poisoned.into_inner());
+        let dropped = cache.set_side(side);
+        cache.begin_frame();
+        for i in visible {
+            cache.saw(i as usize);
+        }
+        for i in ahead {
+            let _ = cache.want_ahead(i as usize);
+        }
+        let ask = cache.ask();
+        let tiles = ask
+            .tiles
+            .iter()
+            .map(|i| i.to_string())
+            .collect::<Vec<_>>()
+            .join(",");
+        let dropped_json = json_string_array(&dropped);
+        format!(
+            "{{\"tiles\":[{tiles}],\"side\":{},\"epoch\":{},\"results\":{},\"capacity\":{},\"dropped\":{dropped_json}}}",
+            ask.side,
+            ask.epoch,
+            ask.results,
+            cache.capacity()
+        )
+    }
+
+    /// Commits a decoded thumbnail URI (or `None` on failure) and returns acceptance + evicted URIs.
+    pub fn thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>) -> String {
+        let mut cache = thumb_cache()
+            .lock()
+            .unwrap_or_else(|poisoned| poisoned.into_inner());
+        let (used, evicted) = cache.finish(index as usize, side, epoch, uri);
+        format!(
+            "{{\"used\":{used},\"evicted\":{}}}",
+            json_string_array(&evicted)
+        )
+    }
+
+    /// Toggles the 96 MiB / 24 MiB cache budget and immediately evicts excess off-screen entries.
+    pub fn thumb_cache_set_small(small: bool) -> String {
+        let mut cache = thumb_cache()
+            .lock()
+            .unwrap_or_else(|poisoned| poisoned.into_inner());
+        let evicted = cache.set_small(small);
+        format!(
+            "{{\"small\":{small},\"capacity\":{},\"evicted\":{}}}",
+            cache.capacity(),
+            json_string_array(&evicted)
+        )
+    }
+
+    /// Clears all cached thumbnails, resets `pending`, and bumps `epoch`.
+    pub fn thumb_cache_clear() -> String {
+        let mut cache = thumb_cache()
+            .lock()
+            .unwrap_or_else(|poisoned| poisoned.into_inner());
+        let dropped = cache.clear();
+        format!(
+            "{{\"epoch\":{},\"dropped\":{}}}",
+            cache.epoch(),
+            json_string_array(&dropped)
+        )
+    }
 }
 
 async fn run_blocking<F>(f: F) -> String
@@ -267,6 +340,17 @@
     out.push('"');
     out
 }
+
+fn json_string_array(items: &[String]) -> String {
+    let body = items
+        .iter()
+        .map(|s| json_escape(s))
+        .collect::<Vec<_>>()
+        .join(",");
+    format!("[{body}]")
+}
```

> **宿主机 AGY 施工前注意点**：应用 patch 后运行 `cargo test` / `nsh check` 时，请重点确认 `nsh_core` 的 `#[module]` 宏对 `Vec<u32>`、`Option<String>`、`u64` 参数类型的原生桥接支持（若宿主版本对 `u64` 或 `Vec<u32>` 有 JS 精度/序列化限制，可将 `epoch` 改为 `f64`/字符串或使用 JSON 入参）。

## 3. `AGENTS.md` 与约束核对

| 约束项 | 本次状态 |
| --- | --- |
| `App.tsx`（448 行 `<= 600`） | 未修改 |
| `vendor/` | 未修改 |
| 共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/` | 未修改 |
| `done_queue.jsonl` | 未写入 |
| `src/thumb_pool/mod.rs` / `src/lib.rs` | 只读核对，未修改 |
| 禁用 `run_command` / `grep_search` | 严格遵守，仅使用 `connect_folders` / `view_file` / `write_to_file` |
| 本次唯一写入路径 | `nsh/migration/handoffs/20261230-r144_hel-nsh69a-mod-check.md` |
