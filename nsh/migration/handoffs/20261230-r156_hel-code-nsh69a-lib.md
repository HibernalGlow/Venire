# V29-R156-HEL-CODE-NSH69A-LIB — `lib.rs` `ThumbCache<String>` 接线回执

- **状态**：已落盘（未执行构建/测试，未写 `done_queue.jsonl`）
- **依据**：`nsh/migration/handoffs/20261230-r148_hel-nsh69a-lib-diff.md`
- **修改文件**：`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`

## 变更摘要
1. 引入 `std::sync::{Mutex, OnceLock}`。
2. 新增全局 `THUMB_CACHE: OnceLock<Mutex<thumb_pool::ThumbCache<String>>>` 及 `thumb_cache()` 访问器。
3. 在 `impl WulfperlBridge` 末尾新增 4 个方法（既有 7 个方法零改动）：
   - `thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>) -> String`
   - `thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>) -> String`
   - `thumb_cache_set_small(small: bool) -> String`
   - `thumb_cache_clear() -> String`
4. 在 `json_escape` 后新增 `json_string_array(items: &[String]) -> String`。

## 约束核对
- 既有 7 个 `WulfperlBridge` 方法未改动。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。

## 宿主机 AGY 兜底项
- 运行 `cargo test` 与 `nsh check`，确认 `#[module]` 对 `Vec<u32>`、`Option<String>`、`u64` 的 JS 桥接兼容性。
- 二阶段再接 `render_page` 旁路缓存及切换 `path` 时的 `clear()` 调用。
