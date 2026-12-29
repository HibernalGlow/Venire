use serde::{Deserialize, Serialize};
use std::ffi::{CStr, CString, c_char};

use crate::engine::BubbleEngine;
use crate::model::{
    BubbleBarVisualState, BubbleEngineSnapshot, PersistedBubbleState, SpecialPanelKind,
    WorkspaceBubbleItem, WorkspaceWindowMode,
};
use crate::placement::{MobileBubblePlacementInput, resolve_mobile_bubble_placement};
use crate::retention::{
    WorkspaceMemorySnapshot, WorkspaceRetentionConfig, estimate_artist_workspace_bytes,
    estimate_novel_workspace_bytes, estimate_special_panel_bytes,
};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EngineInitPayload {
    #[serde(default)]
    initial_workspaces: Vec<WorkspaceBubbleItem>,
    #[serde(default)]
    initial_selected_id: Option<String>,
    #[serde(default)]
    retention_config: WorkspaceRetentionConfig,
    #[serde(rename = "singleBubbleWindowMode", default)]
    single_bubble_window_mode: Option<WorkspaceWindowMode>,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
enum EngineCommand {
    OpenArtist {
        #[serde(rename = "artistId")]
        artist_id: String,
        #[serde(rename = "artistName")]
        artist_name: String,
        #[serde(rename = "avatarUrl", default)]
        avatar_url: String,
        #[serde(rename = "forceNew", default)]
        force_new: bool,
        #[serde(default = "default_true")]
        focus: bool,
        #[serde(rename = "initialWindowMode", default)]
        initial_window_mode: Option<WorkspaceWindowMode>,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    OpenNovel {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "novelTitle")]
        novel_title: String,
        #[serde(rename = "coverUrl", default)]
        cover_url: String,
        #[serde(default)]
        progress: f64,
        #[serde(default = "default_true")]
        focus: bool,
        #[serde(rename = "initialWindowMode", default)]
        initial_window_mode: Option<WorkspaceWindowMode>,
        #[serde(rename = "pinnedAsBubble", default)]
        pinned_as_bubble: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    OpenNovelSeries {
        #[serde(rename = "seriesId")]
        series_id: String,
        #[serde(rename = "seriesTitle")]
        series_title: String,
        #[serde(rename = "coverUrl", default)]
        cover_url: String,
        #[serde(rename = "chapterCount", default)]
        chapter_count: i64,
        #[serde(default = "default_true")]
        focus: bool,
        #[serde(rename = "initialWindowMode", default = "default_fullscreen")]
        initial_window_mode: WorkspaceWindowMode,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    OpenSpecialPanel {
        #[serde(rename = "panelKind")]
        panel_kind: SpecialPanelKind,
        #[serde(rename = "singleInstance", default = "default_true")]
        single_instance: bool,
        #[serde(default = "default_true")]
        focus: bool,
        #[serde(rename = "initialWindowMode", default)]
        initial_window_mode: Option<WorkspaceWindowMode>,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    OpenOrFocus {
        item: WorkspaceBubbleItem,
        #[serde(default = "default_true")]
        focus: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SelectWorkspace {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "collapseBar", default)]
        collapse_bar: bool,
        #[serde(rename = "recordCurrentInBackStack", default = "default_true")]
        record_current_in_back_stack: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SwipeCycleWorkspace {
        step: i32,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SetWindowMode {
        mode: WorkspaceWindowMode,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    ToggleFloatingMode {
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SetSingleBubbleWindowMode {
        mode: WorkspaceWindowMode,
    },
    CollapseToFeed,
    PinWorkspaceAsBubble {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    OpenLocalDetail {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "workId")]
        work_id: String,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    PopLocalDetail {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
    },
    CloseAllLocalDetails {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
    },
    NavigateBackInWorkspace {
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    DismissWorkspace {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SetBarState {
        state: BubbleBarVisualState,
    },
    ToggleBarExpanded,
    ToggleOverflow,
    ConsumeWakeupMessage,
    UpdateWorkspaceMeta {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "displayTitle", default)]
        display_title: Option<String>,
        #[serde(rename = "avatarUrl", default)]
        avatar_url: Option<String>,
        #[serde(default)]
        progress: Option<f64>,
        #[serde(rename = "itemCount", default)]
        item_count: Option<i64>,
        #[serde(rename = "chapterCount", default)]
        chapter_count: Option<i64>,
    },
    ReportWorkspaceUsage {
        #[serde(rename = "workspaceId")]
        workspace_id: String,
        #[serde(rename = "estimatedBytes")]
        estimated_bytes: i64,
        #[serde(rename = "itemCount", default)]
        item_count: i64,
        #[serde(rename = "isLoading", default)]
        is_loading: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    TrimUnderMemoryPressure {
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    ToPersistedJson,
    RestoreFromPersisted {
        state: Option<PersistedBubbleState>,
        #[serde(rename = "collapseWindowOnRestore", default)]
        collapse_window_on_restore: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    SaveToFile {
        path: String,
    },
    LoadFromFile {
        path: String,
        #[serde(rename = "restoreEnabled", default = "default_true")]
        restore_enabled: bool,
        #[serde(rename = "collapseWindowOnRestore", default = "default_true")]
        collapse_window_on_restore: bool,
        #[serde(rename = "memorySnapshot", default)]
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    ClearPersistedFile {
        path: String,
    },
}

fn default_true() -> bool {
    true
}

fn default_fullscreen() -> WorkspaceWindowMode {
    WorkspaceWindowMode::Fullscreen
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DispatchResponse {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    result: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    snapshot: Option<BubbleEngineSnapshot>,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
enum EstimateBytesRequest {
    Artist {
        #[serde(rename = "worksCount")]
        works_count: i64,
        #[serde(rename = "bookmarksCount")]
        bookmarks_count: i64,
        #[serde(rename = "artworkTabsCount")]
        artwork_tabs_count: i64,
    },
    Novel {
        #[serde(rename = "textChars")]
        text_chars: i64,
        #[serde(rename = "imageCount")]
        image_count: i64,
    },
    SpecialPanel {
        #[serde(rename = "itemCount")]
        item_count: i64,
        #[serde(rename = "hasDetailOpen")]
        has_detail_open: bool,
    },
}

fn into_c_string(s: String) -> *mut c_char {
    CString::new(s)
        .unwrap_or_else(|_| CString::new("{\"ok\":false,\"error\":\"null byte\"}").unwrap())
        .into_raw()
}

unsafe fn read_c_str<'a>(ptr: *const c_char) -> Option<&'a str> {
    if ptr.is_null() {
        return None;
    }
    unsafe { CStr::from_ptr(ptr).to_str().ok() }
}

/// 供 FRB、NSH (`nshm`) 与 C-ABI 共享的纯 Rust 引擎构造入口。
pub fn create_engine_from_json(raw: &str) -> BubbleEngine {
    match serde_json::from_str::<EngineInitPayload>(raw) {
        Ok(p) => {
            let mut engine = BubbleEngine::new(
                p.initial_workspaces,
                p.initial_selected_id,
                p.retention_config,
            );
            if let Some(mode) = p.single_bubble_window_mode {
                engine.set_single_bubble_window_mode(mode);
            }
            engine
        }
        Err(_) => BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default()),
    }
}

/// 供 FRB、NSH (`nshm`) 与 C-ABI 共享的纯 Rust 命令分发入口。
pub fn dispatch_engine_json(engine: &mut BubbleEngine, raw: &str) -> String {
    let cmd: EngineCommand = match serde_json::from_str(raw) {
        Ok(c) => c,
        Err(err) => {
            return serde_json::to_string(&DispatchResponse {
                ok: false,
                error: Some(format!("parse error: {err}")),
                result: None,
                snapshot: Some(engine.snapshot()),
            })
            .unwrap();
        }
    };

    let result = execute_engine_command(engine, cmd);
    serde_json::to_string(&DispatchResponse {
        ok: true,
        error: None,
        result,
        snapshot: Some(engine.snapshot()),
    })
    .unwrap()
}

/// 供 FRB、NSH (`nshm`) 与 C-ABI 共享的纯 Rust 快照序列化入口。
pub fn snapshot_engine_json(engine: &BubbleEngine) -> String {
    serde_json::to_string(&engine.snapshot()).unwrap()
}

/// 供 FRB、NSH (`nshm`) 与 C-ABI 共享的纯 Rust 摆位裁决入口。
pub fn resolve_placement_json(raw: &str) -> String {
    let Ok(input) = serde_json::from_str::<MobileBubblePlacementInput>(raw) else {
        return "{}".to_string();
    };
    let decision = resolve_mobile_bubble_placement(input);
    serde_json::to_string(&decision).unwrap()
}

/// 供 FRB、NSH (`nshm`) 与 C-ABI 共享的纯 Rust 内存估算入口。
pub fn estimate_bytes_json(raw: &str) -> i64 {
    match serde_json::from_str::<EstimateBytesRequest>(raw) {
        Ok(EstimateBytesRequest::Artist {
            works_count,
            bookmarks_count,
            artwork_tabs_count,
        }) => estimate_artist_workspace_bytes(works_count, bookmarks_count, artwork_tabs_count),
        Ok(EstimateBytesRequest::Novel {
            text_chars,
            image_count,
        }) => estimate_novel_workspace_bytes(text_chars, image_count),
        Ok(EstimateBytesRequest::SpecialPanel {
            item_count,
            has_detail_open,
        }) => estimate_special_panel_bytes(item_count, has_detail_open),
        Err(_) => crate::retention::DEFAULT_WORKSPACE_BASE_BYTES,
    }
}

/// 创建 Rust 气泡状态机实例。`init_json` 为空指针时使用默认配置。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_engine_new(init_json: *const c_char) -> *mut BubbleEngine {
    let engine = match unsafe { read_c_str(init_json) } {
        Some(raw) => create_engine_from_json(raw),
        None => BubbleEngine::new(Vec::new(), None, WorkspaceRetentionConfig::default()),
    };
    Box::into_raw(Box::new(engine))
}

/// 销毁 Rust 气泡状态机实例。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_engine_free(engine: *mut BubbleEngine) {
    if !engine.is_null() {
        drop(unsafe { Box::from_raw(engine) });
    }
}

/// 分发一条 JSON 命令到 Rust 气泡状态机并返回最新完整快照 JSON。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_engine_dispatch(
    engine: *mut BubbleEngine,
    command_json: *const c_char,
) -> *mut c_char {
    if engine.is_null() {
        return into_c_string(
            serde_json::to_string(&DispatchResponse {
                ok: false,
                error: Some("null engine pointer".to_string()),
                result: None,
                snapshot: None,
            })
            .unwrap(),
        );
    }
    let engine = unsafe { &mut *engine };
    let Some(raw) = (unsafe { read_c_str(command_json) }) else {
        return into_c_string(
            serde_json::to_string(&DispatchResponse {
                ok: false,
                error: Some("invalid utf-8 command".to_string()),
                result: None,
                snapshot: Some(engine.snapshot()),
            })
            .unwrap(),
        );
    };
    into_c_string(dispatch_engine_json(engine, raw))
}

fn execute_engine_command(
    engine: &mut BubbleEngine,
    cmd: EngineCommand,
) -> Option<serde_json::Value> {
    match cmd {
        EngineCommand::OpenArtist {
            artist_id,
            artist_name,
            avatar_url,
            force_new,
            focus,
            initial_window_mode,
            memory_snapshot,
        } => {
            let item = engine.open_artist(
                artist_id,
                artist_name,
                avatar_url,
                force_new,
                focus,
                initial_window_mode,
                memory_snapshot,
            );
            serde_json::to_value(item).ok()
        }
        EngineCommand::OpenNovel {
            workspace_id,
            novel_title,
            cover_url,
            progress,
            focus,
            initial_window_mode,
            pinned_as_bubble,
            memory_snapshot,
        } => {
            let item = engine.open_novel(
                workspace_id,
                novel_title,
                cover_url,
                progress,
                focus,
                initial_window_mode,
                pinned_as_bubble,
                memory_snapshot,
            );
            serde_json::to_value(item).ok()
        }
        EngineCommand::OpenNovelSeries {
            series_id,
            series_title,
            cover_url,
            chapter_count,
            focus,
            initial_window_mode,
            memory_snapshot,
        } => {
            let item = engine.open_novel_series(
                series_id,
                series_title,
                cover_url,
                chapter_count,
                focus,
                initial_window_mode,
                memory_snapshot,
            );
            serde_json::to_value(item).ok()
        }
        EngineCommand::OpenSpecialPanel {
            panel_kind,
            single_instance,
            focus,
            initial_window_mode,
            memory_snapshot,
        } => {
            let item = engine.open_special_panel(
                panel_kind,
                single_instance,
                focus,
                initial_window_mode,
                memory_snapshot,
            );
            serde_json::to_value(item).ok()
        }
        EngineCommand::OpenOrFocus {
            item,
            focus,
            memory_snapshot,
        } => {
            let out = engine.open_or_focus(item, focus, memory_snapshot);
            serde_json::to_value(out).ok()
        }
        EngineCommand::SelectWorkspace {
            workspace_id,
            collapse_bar,
            record_current_in_back_stack,
            memory_snapshot,
        } => {
            let ok = engine.select_workspace(
                &workspace_id,
                collapse_bar,
                record_current_in_back_stack,
                memory_snapshot,
            );
            Some(serde_json::Value::Bool(ok))
        }
        EngineCommand::SwipeCycleWorkspace {
            step,
            memory_snapshot,
        } => Some(serde_json::Value::Bool(
            engine.swipe_cycle_workspace(step, memory_snapshot),
        )),
        EngineCommand::SetWindowMode {
            mode,
            memory_snapshot,
        } => {
            engine.set_window_mode(mode, memory_snapshot);
            None
        }
        EngineCommand::ToggleFloatingMode { memory_snapshot } => {
            engine.toggle_floating_mode(memory_snapshot);
            None
        }
        EngineCommand::SetSingleBubbleWindowMode { mode } => {
            engine.set_single_bubble_window_mode(mode);
            None
        }
        EngineCommand::CollapseToFeed => {
            engine.collapse_to_feed();
            None
        }
        EngineCommand::PinWorkspaceAsBubble {
            workspace_id,
            memory_snapshot,
        } => {
            engine.pin_workspace_as_bubble(&workspace_id, memory_snapshot);
            None
        }
        EngineCommand::OpenLocalDetail {
            workspace_id,
            work_id,
            memory_snapshot,
        } => Some(serde_json::Value::Bool(engine.open_local_detail(
            &workspace_id,
            work_id,
            memory_snapshot,
        ))),
        EngineCommand::PopLocalDetail { workspace_id } => Some(serde_json::Value::Bool(
            engine.pop_local_detail(&workspace_id),
        )),
        EngineCommand::CloseAllLocalDetails { workspace_id } => Some(serde_json::Value::Bool(
            engine.close_all_local_details(&workspace_id),
        )),
        EngineCommand::NavigateBackInWorkspace { memory_snapshot } => Some(
            serde_json::Value::Bool(engine.navigate_back_in_workspace(memory_snapshot)),
        ),
        EngineCommand::DismissWorkspace {
            workspace_id,
            memory_snapshot,
        } => Some(serde_json::Value::Bool(
            engine.dismiss_workspace(&workspace_id, memory_snapshot),
        )),
        EngineCommand::SetBarState { state } => {
            engine.set_bar_state(state);
            None
        }
        EngineCommand::ToggleBarExpanded => {
            engine.toggle_bar_expanded();
            None
        }
        EngineCommand::ToggleOverflow => {
            engine.toggle_overflow();
            None
        }
        EngineCommand::ConsumeWakeupMessage => {
            engine.consume_wakeup_message();
            None
        }
        EngineCommand::UpdateWorkspaceMeta {
            workspace_id,
            display_title,
            avatar_url,
            progress,
            item_count,
            chapter_count,
        } => Some(serde_json::Value::Bool(engine.update_workspace_meta(
            &workspace_id,
            display_title,
            avatar_url,
            progress,
            item_count,
            chapter_count,
        ))),
        EngineCommand::ReportWorkspaceUsage {
            workspace_id,
            estimated_bytes,
            item_count,
            is_loading,
            memory_snapshot,
        } => Some(serde_json::Value::from(engine.report_workspace_usage(
            &workspace_id,
            estimated_bytes,
            item_count,
            is_loading,
            memory_snapshot,
        ))),
        EngineCommand::TrimUnderMemoryPressure { memory_snapshot } => Some(
            serde_json::Value::from(engine.trim_under_memory_pressure(memory_snapshot)),
        ),
        EngineCommand::ToPersistedJson => serde_json::to_value(engine.to_persisted_state()).ok(),
        EngineCommand::RestoreFromPersisted {
            mut state,
            collapse_window_on_restore,
            memory_snapshot,
        } => {
            if collapse_window_on_restore {
                if let Some(ref mut s) = state {
                    s.window_mode = WorkspaceWindowMode::Collapsed;
                    s.bar_state = BubbleBarVisualState::Collapsed;
                }
            }
            engine.restore_from_persisted(state, memory_snapshot);
            None
        }
        EngineCommand::SaveToFile { path } => {
            let ok = engine.save_to_file(std::path::Path::new(&path)).is_ok();
            Some(serde_json::Value::Bool(ok))
        }
        EngineCommand::LoadFromFile {
            path,
            restore_enabled,
            collapse_window_on_restore,
            memory_snapshot,
        } => {
            let restored = engine
                .load_from_file(
                    std::path::Path::new(&path),
                    restore_enabled,
                    collapse_window_on_restore,
                    memory_snapshot,
                )
                .unwrap_or(false);
            Some(serde_json::Value::Bool(restored))
        }
        EngineCommand::ClearPersistedFile { path } => {
            let ok = BubbleEngine::clear_persisted_file(std::path::Path::new(&path)).is_ok();
            Some(serde_json::Value::Bool(ok))
        }
    }
}

/// 读取当前引擎快照 JSON。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_engine_snapshot(engine: *const BubbleEngine) -> *mut c_char {
    if engine.is_null() {
        return into_c_string("{}".to_string());
    }
    let engine = unsafe { &*engine };
    into_c_string(serde_json::to_string(&engine.snapshot()).unwrap())
}

/// 纯函数裁决手机/平板/桌面气泡摆位与 Dock 隐藏规则。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_resolve_placement(input_json: *const c_char) -> *mut c_char {
    let Some(raw) = (unsafe { read_c_str(input_json) }) else {
        return into_c_string("{}".to_string());
    };
    let Ok(input) = serde_json::from_str::<MobileBubblePlacementInput>(raw) else {
        return into_c_string("{}".to_string());
    };
    let decision = resolve_mobile_bubble_placement(input);
    into_c_string(serde_json::to_string(&decision).unwrap())
}

/// 纯函数估算工作区缓存占用字节数。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_estimate_bytes(input_json: *const c_char) -> i64 {
    let Some(raw) = (unsafe { read_c_str(input_json) }) else {
        return crate::retention::DEFAULT_WORKSPACE_BASE_BYTES;
    };
    match serde_json::from_str::<EstimateBytesRequest>(raw) {
        Ok(EstimateBytesRequest::Artist {
            works_count,
            bookmarks_count,
            artwork_tabs_count,
        }) => estimate_artist_workspace_bytes(works_count, bookmarks_count, artwork_tabs_count),
        Ok(EstimateBytesRequest::Novel {
            text_chars,
            image_count,
        }) => estimate_novel_workspace_bytes(text_chars, image_count),
        Ok(EstimateBytesRequest::SpecialPanel {
            item_count,
            has_detail_open,
        }) => estimate_special_panel_bytes(item_count, has_detail_open),
        Err(_) => crate::retention::DEFAULT_WORKSPACE_BASE_BYTES,
    }
}

/// 释放 Rust FFI 返回的字符串。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_string_free(ptr: *mut c_char) {
    if !ptr.is_null() {
        drop(unsafe { CString::from_raw(ptr) });
    }
}

/// 分配临时字节缓冲区供 Dart FFI 写入 UTF-8 CString（零外部 Dart 依赖）。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_alloc(len: usize) -> *mut u8 {
    let mut buf = Vec::<u8>::with_capacity(len.max(1));
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

/// 释放由 `venire_bubbles_alloc` 分配的字节缓冲区。
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_bubbles_dealloc(ptr: *mut u8, cap: usize) {
    if !ptr.is_null() {
        drop(unsafe { Vec::from_raw_parts(ptr, 0, cap.max(1)) });
    }
}
