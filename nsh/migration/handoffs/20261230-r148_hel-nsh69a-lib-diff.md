# V29-R148-HEL-NSH69A-LIB-DIFF — `lib.rs` 最小 `ThumbCache<String>` 接线 diff 草案

- **状态**：草案已落盘（未改源码，未写 `done_queue.jsonl`）
- **依据**：`r144`（`thumb_pool/mod.rs` 13/13 已导出，无需改动）、`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（行 81–200 已核对，`render_page` 后无冲突，行 92–200 仅为 `run_blocking`/`dylib_filename`/`candidate_lib_paths`/`load_ffi`/`init_ffi`）
- **约束**：零新增依赖；不动既有 7 个 `WulfperlBridge` 方法、`App.tsx`（448 行 `<=600`）、`vendor/`、共享热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`。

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
@@ -88,6 +93,48 @@
         );
         run_blocking(move || dispatch_blocking("render_page", &params)).await
     }
+
+    /// Plans a thumbnail frame on the shared `ThumbCache<String>` and returns an `Ask` JSON snapshot.
+    pub fn thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>) -> String {
+        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
+        let dropped = c.set_side(side);
+        c.begin_frame();
+        for i in visible { c.saw(i as usize); }
+        for i in ahead { let _ = c.want_ahead(i as usize); }
+        let ask = c.ask();
+        let tiles = ask.tiles.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(",");
+        format!(
+            "{{\"tiles\":[{tiles}],\"side\":{},\"epoch\":{},\"results\":{},\"capacity\":{},\"dropped\":{}}}",
+            ask.side, ask.epoch, ask.results, c.capacity(), json_string_array(&dropped)
+        )
+    }
+
+    /// Commits a decoded thumbnail URI (or `None` on failure) and returns acceptance + evicted URIs.
+    pub fn thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>) -> String {
+        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
+        let (used, evicted) = c.finish(index as usize, side, epoch, uri);
+        format!("{{\"used\":{used},\"evicted\":{}}}", json_string_array(&evicted))
+    }
+
+    /// Toggles 96 MiB / 24 MiB cache budget and evicts excess off-screen entries.
+    pub fn thumb_cache_set_small(small: bool) -> String {
+        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
+        let evicted = c.set_small(small);
+        format!("{{\"small\":{small},\"capacity\":{},\"evicted\":{}}}", c.capacity(), json_string_array(&evicted))
+    }
+
+    /// Clears cached thumbnails, resets `pending`, and bumps `epoch`.
+    pub fn thumb_cache_clear() -> String {
+        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
+        let dropped = c.clear();
+        format!("{{\"epoch\":{},\"dropped\":{}}}", c.epoch(), json_string_array(&dropped))
+    }
 }
@@ -267,6 +314,10 @@
     out.push('"');
     out
 }
+
+fn json_string_array(items: &[String]) -> String {
+    format!("[{}]", items.iter().map(|s| json_escape(s)).collect::<Vec<_>>().join(","))
+}
```

## 宿主机 AGY 兜底检查
- 应用 patch 后跑 `cargo test` / `nsh check`；留意 `#[module]` 对 `Vec<u32>`、`Option<String>`、`u64` 的 JS 桥接兼容性（必要时 `epoch` 改 `f64`/字符串或 JSON 入参）。
- 二阶段再接 `render_page` 旁路缓存，切换 `path` 时务必先调 `clear()` 防跨源串图。
