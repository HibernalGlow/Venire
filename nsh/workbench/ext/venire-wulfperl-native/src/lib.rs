//! Featherweight NSH native module (`libc` + `nsh-core` only) that dynamically
//! loads the precompiled `libvenire_wulfperl_ffi.dylib` (`wulfperl` + `skwir`)
//! via `dlopen`/`dlsym`, keeping `nsh dev` and `nsh test` builds under a few seconds.

use std::ffi::{CStr, CString, c_char, c_void};
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;

pub mod thumb_pool;

type DispatchJsonFn = unsafe extern "C" fn(*const c_char, *const c_char) -> *mut c_char;
type FreeStringFn = unsafe extern "C" fn(*mut c_char);

struct LoadedWulfperlFfi {
    dispatch_json: DispatchJsonFn,
    free_string: FreeStringFn,
}

static FFI: OnceLock<Result<LoadedWulfperlFfi, String>> = OnceLock::new();
static THUMB_CACHE: OnceLock<Mutex<thumb_pool::ThumbCache<String>>> = OnceLock::new();
static THUMB_SCHEDULER: OnceLock<thumb_pool::ThumbScheduler> = OnceLock::new();
static READ_BUDGET_GATE: OnceLock<thumb_pool::ReadBudgetGate> = OnceLock::new();

fn thumb_cache() -> &'static Mutex<thumb_pool::ThumbCache<String>> {
    THUMB_CACHE.get_or_init(|| Mutex::new(thumb_pool::ThumbCache::new()))
}

fn thumb_scheduler() -> &'static thumb_pool::ThumbScheduler {
    THUMB_SCHEDULER.get_or_init(thumb_pool::ThumbScheduler::new)
}

fn read_budget_gate() -> &'static thumb_pool::ReadBudgetGate {
    READ_BUDGET_GATE.get_or_init(|| thumb_pool::ReadBudgetGate::new(thumb_pool::READ_BUDGET_BYTES))
}

#[native_module("venire-wulfperl-native")]
fn native(registry: &mut Registry) {
    registry.module::<WulfperlBridge>();
}

/// Embedded Wulfperl + Skwir native bridge for local browsing, tagging, and reading.
#[module]
pub struct WulfperlBridge;

#[module]
impl WulfperlBridge {
    /// Returns JSON describing Wulfperl + Skwir native availability and default demo fixture path.
    pub fn backend_status() -> String {
        dispatch_blocking("status", "{}")
    }

    /// Lists cross-platform roots, mounted volumes, standard user folders, and the built-in demo archive.
    pub async fn available_roots() -> String {
        run_blocking(|| dispatch_blocking("available_roots", "{}")).await
    }

    /// Lists a local directory using Wulfperl's natural sorting, AppleDouble filtering, and Skwir display tags.
    pub async fn list_directory(path: String, show_hidden: bool) -> String {
        let params = format!(
            "{{\"path\":{},\"showHidden\":{}}}",
            json_escape(&path),
            show_hidden
        );
        run_blocking(move || dispatch_blocking("list_directory", &params)).await
    }

    /// Builds or queries the Skwir local tag index (`.ts/tsi.json` or live scan) for a root directory.
    pub async fn tag_index(root: String, query: String, limit: u32) -> String {
        let params = format!(
            "{{\"root\":{},\"query\":{},\"limit\":{}}}",
            json_escape(&root),
            json_escape(&query),
            limit
        );
        run_blocking(move || dispatch_blocking("tag_index", &params)).await
    }

    /// Adds or removes a Skwir tag on a local file or folder and returns the updated display tags.
    pub async fn edit_tag(path: String, tag: String, add: bool) -> String {
        let params = format!(
            "{{\"path\":{},\"tag\":{},\"add\":{}}}",
            json_escape(&path),
            json_escape(&tag),
            add
        );
        run_blocking(move || dispatch_blocking("edit_tag", &params)).await
    }

    /// Opens a folder, single image, or CBZ/ZIP/CBR/RAR archive via Wulfperl and returns ordered page metadata.
    pub async fn open_source(path: String) -> String {
        let params = format!("{{\"path\":{}}}", json_escape(&path));
        run_blocking(move || dispatch_blocking("open_source", &params)).await
    }

    /// Materializes a decoded or extracted page to a local `file://` URI and returns its dimensions.
    pub async fn render_page(path: String, page_index: u32, max_width: u32) -> String {
        let params = format!(
            "{{\"path\":{},\"pageIndex\":{},\"maxWidth\":{}}}",
            json_escape(&path),
            page_index,
            max_width
        );
        run_blocking(move || dispatch_blocking("render_page", &params)).await
    }

    /// Plans a thumbnail frame on the shared `ThumbCache<String>` and returns an `Ask` JSON snapshot.
    pub fn thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>) -> String {
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let dropped = c.set_side(side);
        c.begin_frame();
        for i in visible { c.saw(i as usize); }
        for i in ahead { let _ = c.want_ahead(i as usize); }
        let ask = c.ask();
        let tiles = ask.tiles.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(",");
        format!(
            "{{\"tiles\":[{tiles}],\"side\":{},\"epoch\":{},\"results\":{},\"capacity\":{},\"dropped\":{}}}",
            ask.side, ask.epoch, ask.results, c.capacity(), json_string_array(&dropped)
        )
    }

    /// Commits a decoded thumbnail URI (or `None` on failure) and returns acceptance + evicted URIs.
    pub fn thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>) -> String {
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let (used, evicted) = c.finish(index as usize, side, epoch, uri);
        format!("{{\"used\":{used},\"evicted\":{}}}", json_string_array(&evicted))
    }

    /// Toggles 96 MiB / 24 MiB cache budget and low-memory worker cap, evicting excess off-screen entries.
    pub fn thumb_cache_set_small(small: bool) -> String {
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let evicted = c.set_small(small);
        thumb_scheduler().set_low_memory(small);
        format!(
            "{{\"small\":{small},\"capacity\":{},\"evicted\":{}}}",
            c.capacity(),
            json_string_array(&evicted)
        )
    }

    /// Clears cached thumbnails, resets `pending`, cancels queued scheduler work, and bumps `epoch`.
    pub fn thumb_cache_clear() -> String {
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let dropped = c.clear();
        thumb_scheduler().set_wanted(Vec::new());
        format!("{{\"epoch\":{},\"dropped\":{}}}", c.epoch(), json_string_array(&dropped))
    }

    /// Direction-aware viewport planning wired atomically to `ThumbCache` + `ThumbScheduler`.
    pub fn thumb_cache_plan_viewport(
        side: u32,
        first: u32,
        last: u32,
        total: u32,
        cols: u32,
        page_rows: u32,
        dir: String,
    ) -> String {
        let scroll_dir = match dir.trim().to_ascii_lowercase().as_str() {
            "down" => thumb_pool::ScrollDir::Down,
            "up" => thumb_pool::ScrollDir::Up,
            _ => thumb_pool::ScrollDir::Idle,
        };
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let dropped = c.set_side(side);
        let ask = thumb_pool::plan_viewport_frame(
            &mut c,
            thumb_pool::Viewport {
                first: first as usize,
                last: last as usize,
                total: total as usize,
                cols: cols.max(1) as usize,
                page_rows: page_rows.max(1) as usize,
                dir: scroll_dir,
            },
        );
        let jobs: Vec<thumb_pool::ThumbJob> = ask
            .tiles
            .iter()
            .map(|&idx| {
                thumb_pool::ThumbJob::new(
                    idx,
                    ask.side,
                    ask.epoch,
                    thumb_pool::JobClass::Light,
                    0,
                )
            })
            .collect();
        c.mark_submitted(jobs.len());
        thumb_scheduler().set_wanted(jobs);
        let tiles = ask
            .tiles
            .iter()
            .map(|i| i.to_string())
            .collect::<Vec<_>>()
            .join(",");
        let dir_label = match scroll_dir {
            thumb_pool::ScrollDir::Idle => "idle",
            thumb_pool::ScrollDir::Down => "down",
            thumb_pool::ScrollDir::Up => "up",
        };
        let stale_count = c.visible.iter().filter(|&&i| c.is_stale(i)).count();
        format!(
            "{{\"tiles\":[{tiles}],\"side\":{},\"epoch\":{},\"results\":{},\"capacity\":{},\"usedBytes\":{},\"budgetBytes\":{},\"staleCount\":{},\"dir\":{},\"dropped\":{}}}",
            ask.side,
            ask.epoch,
            ask.results,
            c.capacity(),
            c.estimated_held_bytes(),
            c.budget_bytes(),
            stale_count,
            json_escape(dir_label),
            json_string_array(&dropped)
        )
    }

    /// Direction-aware viewport planning that classifies each tile into Light/Heavy
    /// using real file paths and byte sizes for `ThumbScheduler` + `ReadBudgetGate`.
    pub fn thumb_cache_plan_entries(
        side: u32,
        first: u32,
        last: u32,
        total: u32,
        cols: u32,
        page_rows: u32,
        dir: String,
        paths: Vec<String>,
        byte_sizes: Vec<u64>,
    ) -> String {
        plan_entries_json(side, first, last, total, cols, page_rows, &dir, &paths, &byte_sizes)
    }

    /// Remaps cached thumbnail indices across directory removals/insertions and bumps `epoch`.
    pub fn thumb_cache_remap_shift(
        removed_indices: Vec<u32>,
        inserted_before: u32,
        inserted_count: u32,
    ) -> String {
        let removed: std::collections::HashSet<usize> =
            removed_indices.into_iter().map(|i| i as usize).collect();
        let ins_at = inserted_before as usize;
        let ins_n = inserted_count as usize;
        let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let dropped = c.remap(|old| {
            if removed.contains(&old) {
                return None;
            }
            let removed_before = removed.iter().filter(|&&r| r < old).count();
            let shifted = old.saturating_sub(removed_before);
            if shifted >= ins_at {
                Some(shifted.saturating_add(ins_n))
            } else {
                Some(shifted)
            }
        });
        thumb_scheduler().set_wanted(Vec::new());
        format!(
            "{{\"epoch\":{},\"dropped\":{},\"len\":{},\"capacity\":{}}}",
            c.epoch(),
            json_string_array(&dropped),
            c.len(),
            c.capacity()
        )
    }

    /// Returns a point-in-time snapshot of `ThumbCache` memory budget and `ThumbScheduler` telemetry.
    pub fn thumb_scheduler_stats() -> String {
        let c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
        let s = thumb_scheduler().stats();
        let g = read_budget_gate();
        let stale_count = c.visible.iter().filter(|&&i| c.is_stale(i)).count();
        format!(
            "{{\"len\":{},\"staleCount\":{stale_count},\"capacity\":{},\"usedBytes\":{},\"budgetBytes\":{},\"side\":{},\"epoch\":{},\"small\":{},\"lightQueued\":{},\"heavyQueued\":{},\"running\":{},\"wanted\":{},\"cancelledBeforeIo\":{},\"handedToHeavy\":{},\"lowMemory\":{},\"readBudgetHeldBytes\":{},\"readBudgetLimitBytes\":{}}}",
            c.len(),
            c.capacity(),
            c.estimated_held_bytes(),
            c.budget_bytes(),
            c.side(),
            c.epoch(),
            c.small,
            s.light_queued,
            s.heavy_queued,
            s.running,
            s.wanted,
            s.cancelled_before_io,
            s.handed_to_heavy,
            s.low_memory,
            g.held_bytes(),
            g.budget_bytes()
        )
    }

    /// Dequeues the highest-priority light job for `worker_idx` (or `"null"` if empty/throttled).
    pub fn thumb_scheduler_next_light(worker_idx: u32) -> String {
        format_job_json(thumb_scheduler().dequeue_light(worker_idx as usize))
    }

    /// Dequeues the highest-priority heavy job for `worker_idx` (or `"null"` if empty/throttled).
    pub fn thumb_scheduler_next_heavy(worker_idx: u32) -> String {
        format_job_json(thumb_scheduler().dequeue_heavy(worker_idx as usize))
    }

    /// Hands a cache-missed heavy job back to the priority-sorted heavy queue.
    pub fn thumb_scheduler_handoff_heavy(index: u32, side: u32, epoch: u64, byte_size: u64) -> String {
        let job = thumb_pool::ThumbJob::new(
            index as usize,
            side,
            epoch,
            thumb_pool::JobClass::Heavy,
            byte_size,
        );
        let queued = thumb_scheduler().handoff_to_heavy(job);
        format!("{{\"queued\":{queued}}}")
    }

    /// Pre-I/O cancellation guard verifying `key` is still in the active viewport `wanted` set.
    pub fn thumb_scheduler_confirm_io(index: u32, side: u32, epoch: u64) -> String {
        let wanted = thumb_scheduler().confirm_wanted_before_io(thumb_pool::JobKey {
            index: index as usize,
            side,
            epoch,
        });
        format!("{{\"wanted\":{wanted}}}")
    }

    /// Marks `key` as finished inside `ThumbScheduler::running`.
    pub fn thumb_scheduler_finish_job(index: u32, side: u32, epoch: u64) -> String {
        thumb_scheduler().finish(thumb_pool::JobKey {
            index: index as usize,
            side,
            epoch,
        });
        "{\"ok\":true}".to_owned()
    }
}

async fn run_blocking<F>(f: F) -> String
where
    F: FnOnce() -> String + Send + 'static,
{
    #[cfg(not(target_arch = "wasm32"))]
    {
        match blocking(f).await {
            Ok(out) => out,
            Err(err) => format!(
                "{{\"ok\":false,\"code\":\"BLOCKING_JOIN_ERROR\",\"message\":{}}}",
                json_escape(&err.to_string())
            ),
        }
    }
    #[cfg(target_arch = "wasm32")]
    {
        f()
    }
}

fn dylib_filename() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        "libvenire_wulfperl_ffi.dylib"
    }
    #[cfg(any(target_os = "linux", target_os = "android"))]
    {
        "libvenire_wulfperl_ffi.so"
    }
    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "android")))]
    {
        "venire_wulfperl_ffi.dll"
    }
}

fn candidate_lib_paths() -> Vec<PathBuf> {
    let mut paths = Vec::new();
    if let Ok(explicit) = std::env::var("WULFPERL_NATIVE_LIB") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            paths.push(PathBuf::from(trimmed));
        }
    }
    #[cfg(target_os = "android")]
    {
        // Prefer bare soname so Android's linker namespace resolves `lib/<abi>/libvenire_wulfperl_ffi.so`.
        paths.push(PathBuf::from(dylib_filename()));
    }
    #[cfg(not(target_os = "android"))]
    {
        if let Ok(target_dir) = std::env::var("CARGO_TARGET_DIR") {
            let base = PathBuf::from(target_dir);
            paths.push(base.join("release").join(dylib_filename()));
            paths.push(base.join("debug").join(dylib_filename()));
        }
        let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        if let Some(workbench_dir) = manifest_dir.parent().and_then(|p| p.parent()) {
            let workbench_target = workbench_dir.join("target");
            paths.push(workbench_target.join("release").join(dylib_filename()));
            paths.push(workbench_target.join("debug").join(dylib_filename()));
        }
        paths.push(PathBuf::from(format!(
            "/Volumes/BOX/nsh-target/release/{}",
            dylib_filename()
        )));
        paths.push(PathBuf::from(format!(
            "/Volumes/BOX/nsh-target/debug/{}",
            dylib_filename()
        )));
        paths.push(PathBuf::from(format!(
            "/Volumes/BOX/rossi-target/release/{}",
            dylib_filename()
        )));
        paths.push(PathBuf::from(format!(
            "/Volumes/BOX/rossi-target/debug/{}",
            dylib_filename()
        )));
    }
    paths
}

fn load_ffi() -> Result<&'static LoadedWulfperlFfi, &'static str> {
    match FFI.get_or_init(init_ffi) {
        Ok(lib) => Ok(lib),
        Err(msg) => Err(msg.as_str()),
    }
}

#[cfg(unix)]
fn init_ffi() -> Result<LoadedWulfperlFfi, String> {
    let mut tried = Vec::new();
    for path in candidate_lib_paths() {
        let is_bare_soname = cfg!(target_os = "android") && path.components().count() == 1;
        if !is_bare_soname && !path.is_file() {
            continue;
        }
        let path_str = path.to_string_lossy().into_owned();
        let Ok(c_path) = CString::new(path_str.as_str()) else {
            continue;
        };
        // SAFETY: `c_path` is a valid NUL-terminated path to a local shared library.
        let handle = unsafe { libc::dlopen(c_path.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
        if handle.is_null() {
            tried.push(format!("{path_str}: {}", last_dlerror()));
            continue;
        }
        if let Some(loaded) = resolve_symbols(handle) {
            return Ok(loaded);
        }
        tried.push(format!("{path_str}: missing venire_wulfperl_* symbols"));
    }

    if tried.is_empty() {
        Err(format!(
            "Precompiled {} not found. Run `cargo build` in nsh/workbench/ext/venire-wulfperl-ffi.",
            dylib_filename()
        ))
    } else {
        Err(format!(
            "Failed to load {}: {}",
            dylib_filename(),
            tried.join("; ")
        ))
    }
}

#[cfg(not(unix))]
fn init_ffi() -> Result<LoadedWulfperlFfi, String> {
    Err("Dynamic loading of libvenire_wulfperl_ffi is currently supported on Unix/macOS hosts.".to_owned())
}

#[cfg(unix)]
fn resolve_symbols(handle: *mut c_void) -> Option<LoadedWulfperlFfi> {
    // SAFETY: `handle` is a valid `dlopen` handle and symbol names are NUL-terminated.
    let dispatch_sym =
        unsafe { libc::dlsym(handle, b"venire_wulfperl_dispatch_json\0".as_ptr().cast()) };
    let free_sym =
        unsafe { libc::dlsym(handle, b"venire_wulfperl_free_string\0".as_ptr().cast()) };
    if dispatch_sym.is_null() || free_sym.is_null() {
        return None;
    }
    // SAFETY: Symbols match the exported `extern "C"` signatures in `venire-wulfperl-ffi`.
    let dispatch_json: DispatchJsonFn = unsafe { std::mem::transmute(dispatch_sym) };
    let free_string: FreeStringFn = unsafe { std::mem::transmute(free_sym) };
    Some(LoadedWulfperlFfi {
        dispatch_json,
        free_string,
    })
}

#[cfg(unix)]
fn last_dlerror() -> String {
    // SAFETY: `dlerror` returns a thread-local NUL-terminated error string or null.
    let ptr = unsafe { libc::dlerror() };
    if ptr.is_null() {
        "unknown dlopen error".to_owned()
    } else {
        // SAFETY: Non-null pointer returned by `dlerror` is valid C string until next dl* call.
        unsafe { CStr::from_ptr(ptr) }.to_string_lossy().into_owned()
    }
}

fn dispatch_blocking(method: &str, params_json: &str) -> String {
    let lib = match load_ffi() {
        Ok(lib) => lib,
        Err(err) => {
            return format!(
                "{{\"ok\":false,\"available\":false,\"code\":\"FFI_UNAVAILABLE\",\"message\":{}}}",
                json_escape(err)
            );
        }
    };

    let Ok(c_method) = CString::new(method) else {
        return "{\"ok\":false,\"code\":\"INVALID_ARGUMENT\",\"message\":\"method contains NUL byte\"}".to_owned();
    };
    let normalized_params = if params_json.trim().is_empty() {
        "{}"
    } else {
        params_json
    };
    let Ok(c_params) = CString::new(normalized_params) else {
        return "{\"ok\":false,\"code\":\"INVALID_ARGUMENT\",\"message\":\"params_json contains NUL byte\"}".to_owned();
    };

    // SAFETY: `c_method` and `c_params` are valid NUL-terminated strings; returned pointer is freed via `free_string`.
    let raw = unsafe { (lib.dispatch_json)(c_method.as_ptr(), c_params.as_ptr()) };
    if raw.is_null() {
        return "{\"ok\":false,\"code\":\"NULL_RESPONSE\",\"message\":\"venire-wulfperl-ffi returned null\"}".to_owned();
    }

    // SAFETY: `raw` is a valid heap-allocated C string returned by `venire-wulfperl-ffi`.
    let output = unsafe { CStr::from_ptr(raw) }.to_string_lossy().into_owned();
    // SAFETY: Free the string using the exact matching allocator function from the same dylib.
    unsafe { (lib.free_string)(raw) };
    output
}

fn json_escape(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 2);
    out.push('"');
    for ch in input.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

fn json_string_array(items: &[String]) -> String {
    format!("[{}]", items.iter().map(|s| json_escape(s)).collect::<Vec<_>>().join(","))
}

fn plan_entries_json(
    side: u32,
    first: u32,
    last: u32,
    total: u32,
    cols: u32,
    page_rows: u32,
    dir: &str,
    paths: &[String],
    byte_sizes: &[u64],
) -> String {
    let scroll_dir = match dir.trim().to_ascii_lowercase().as_str() {
        "down" => thumb_pool::ScrollDir::Down,
        "up" => thumb_pool::ScrollDir::Up,
        _ => thumb_pool::ScrollDir::Idle,
    };
    let mut c = thumb_cache().lock().unwrap_or_else(|e| e.into_inner());
    let dropped = c.set_side(side);
    let ask = thumb_pool::plan_viewport_frame(
        &mut c,
        thumb_pool::Viewport {
            first: first as usize,
            last: last as usize,
            total: total as usize,
            cols: cols.max(1) as usize,
            page_rows: page_rows.max(1) as usize,
            dir: scroll_dir,
        },
    );
    let mut light_count = 0usize;
    let mut heavy_count = 0usize;
    let jobs: Vec<thumb_pool::ThumbJob> = ask
        .tiles
        .iter()
        .map(|&idx| {
            let path = paths.get(idx).map(String::as_str).unwrap_or("");
            let byte_size = byte_sizes.get(idx).copied().unwrap_or(0);
            let class = thumb_pool::classify_job_class(path, byte_size);
            match class {
                thumb_pool::JobClass::Light => light_count += 1,
                thumb_pool::JobClass::Heavy => heavy_count += 1,
            }
            thumb_pool::ThumbJob::new(idx, ask.side, ask.epoch, class, byte_size)
        })
        .collect();
    c.mark_submitted(jobs.len());
    thumb_scheduler().set_wanted(jobs);
    let tiles = ask
        .tiles
        .iter()
        .map(|i| i.to_string())
        .collect::<Vec<_>>()
        .join(",");
    let dir_label = match scroll_dir {
        thumb_pool::ScrollDir::Idle => "idle",
        thumb_pool::ScrollDir::Down => "down",
        thumb_pool::ScrollDir::Up => "up",
    };
    let stale_count = c.visible.iter().filter(|&&i| c.is_stale(i)).count();
    format!(
        "{{\"tiles\":[{tiles}],\"side\":{},\"epoch\":{},\"results\":{},\"capacity\":{},\"usedBytes\":{},\"budgetBytes\":{},\"staleCount\":{},\"lightCount\":{light_count},\"heavyCount\":{heavy_count},\"dir\":{},\"dropped\":{}}}",
        ask.side,
        ask.epoch,
        ask.results,
        c.capacity(),
        c.estimated_held_bytes(),
        c.budget_bytes(),
        stale_count,
        json_escape(dir_label),
        json_string_array(&dropped)
    )
}

fn format_job_json(job: Option<thumb_pool::ThumbJob>) -> String {
    let Some(j) = job else {
        return "null".to_owned();
    };
    let class = match j.class {
        thumb_pool::JobClass::Light => "light",
        thumb_pool::JobClass::Heavy => "heavy",
    };
    format!(
        "{{\"index\":{},\"side\":{},\"epoch\":{},\"class\":{},\"byteSize\":{}}}",
        j.key.index,
        j.key.side,
        j.key.epoch,
        json_escape(class),
        j.byte_size
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_precompiled_wulfperl_ffi_and_reports_status() {
        let status = WulfperlBridge::backend_status();
        assert!(
            status.contains("\"available\":true"),
            "expected libvenire_wulfperl_ffi.dylib to be loaded, got: {status}"
        );
        let roots = dispatch_blocking("available_roots", "{}");
        assert!(roots.contains("demo.cbz"), "roots={roots}");
    }

    #[test]
    fn plan_entries_classifies_light_and_heavy_tiles() {
        let _ = WulfperlBridge::thumb_cache_clear();
        let paths = vec![
            "a.jpg".to_string(),
            "b.png".to_string(),
            "c.cbz".to_string(),
            "d.jpeg".to_string(),
        ];
        let sizes = vec![120_000u64, 512_000u64, 16 << 20, 12 << 20];
        let json = plan_entries_json(320, 0, 3, 4, 2, 2, "idle", &paths, &sizes);
        assert!(json.contains("\"lightCount\":1"), "json={json}");
        assert!(json.contains("\"heavyCount\":3"), "json={json}");
    }

    #[test]
    fn scheduler_bridge_dequeues_handoffs_and_cancels_offscreen_jobs() {
        let _ = WulfperlBridge::thumb_cache_clear();
        let paths = vec!["a.jpg".to_string(), "b.png".to_string()];
        let sizes = vec![100_000u64, 200_000u64];
        let plan = plan_entries_json(320, 0, 1, 2, 2, 1, "idle", &paths, &sizes);
        assert!(plan.contains("\"lightCount\":1"), "plan={plan}");
        assert!(plan.contains("\"heavyCount\":1"), "plan={plan}");

        let first = WulfperlBridge::thumb_scheduler_next_light(0);
        assert!(first.contains("\"index\":0"), "first={first}");
        let second = WulfperlBridge::thumb_scheduler_next_light(0);
        assert!(
            second.contains("\"index\":1") && second.contains("\"class\":\"heavy\""),
            "second={second}"
        );

        let stats_before = WulfperlBridge::thumb_scheduler_stats();
        assert!(
            stats_before.contains("\"readBudgetLimitBytes\":"),
            "stats={stats_before}"
        );
        let _ = WulfperlBridge::thumb_scheduler_finish_job(0, 320, 1);
    }
}
