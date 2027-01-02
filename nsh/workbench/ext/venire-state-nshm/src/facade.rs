use super::*;
use venire_state_core::domain::scroll_chrome::ScrollChromeEvent;
/// Stable UI-facing state facade backed by Crux `core/venire_state_core` (`NSH-44`).
#[module]
pub struct StateFacade;

#[module]
impl StateFacade {
    /// Resolve desktop sidebar group names and membership for one site.
    pub fn sidebar_groups(request_json: String) -> String {
        use venire_state_core::domain::sidebar_groups::resolve;
        wire::response(wire::decode(&request_json).and_then(resolve))
    }

    /// Project one brightness profile and optionally apply a background edit.
    pub fn system_material(request_json: String) -> String {
        use venire_state_core::domain::system_material::resolve;
        wire::response(
            wire::decode(&request_json)
                .map(resolve)
                .map_err(|_| "invalid_material_request".into()),
        )
    }

    /// Resolve the canonical M3E `MotionConfigSnapshot` JSON from Rust Core (`NSH-68`).
    pub fn motion_config(request_json: String) -> String {
        wire::response(motion_config::request(&request_json))
    }

    /// Resolve canonical `ShapeConfigSnapshot` JSON from Rust Core (`NSH-36`).
    pub fn shape_config(request_json: String) -> String {
        wire::response(shape_config::request(&request_json))
    }

    /// Resolve canonical `ThemePackSnapshot` and `SeedResolution` from Rust Core (`NSH-37`).
    pub fn theme_pack(request_json: String) -> String {
        wire::response(theme_pack::request(&request_json))
    }

    /// Resolve detail edits and deliver only the current Crux operation.
    pub fn detail_panel(request_json: String) -> String {
        detail_panel::request(&request_json)
    }

    /// Create an isolated Crux gesture session for a mounted inspector.
    pub fn detail_gesture_create() -> u64 {
        detail_gesture::create()
    }
    /// Drop the session and ignore late samples for this handle.
    pub fn detail_gesture_dispose(handle: u64) {
        detail_gesture::dispose(handle);
    }
    /// Apply a wheel, gesture lifecycle or toolbar event to the inspector.
    pub fn detail_gesture(handle: u64, request: String) -> String {
        serde_json::from_str(&request)
            .map(|event| detail_gesture::dispatch(handle, event))
            .unwrap_or_default()
    }
    /// Apply absolute travel in points and a millisecond timestamp. Empty means no change.
    pub fn detail_gesture_sample(handle: u64, dx: f64, dy: f64, time: f64, end: bool) -> String {
        use venire_state_core::domain::detail_gesture::Event;
        let event = if end {
            Event::End { dx, dy, time }
        } else {
            Event::Move { dx, dy, time }
        };
        detail_gesture::dispatch(handle, event)
    }

    /// Create an isolated Crux titlebar double-click deduplication session.
    pub fn titlebar_gesture_create() -> u64 {
        titlebar_gesture::create()
    }
    /// Dispose the titlebar gesture session and ignore late events for this handle.
    pub fn titlebar_gesture_dispose(handle: u64) {
        titlebar_gesture::dispose(handle);
    }
    /// Dispatch a titlebar gesture event JSON payload to the Rust Crux slice.
    pub fn titlebar_gesture(handle: u64, request: String) -> String {
        serde_json::from_str(&request)
            .map(|event| titlebar_gesture::dispatch(handle, event))
            .unwrap_or_default()
    }

    /// Allocate an independent navigation projection for one mounted shell.
    pub fn scroll_chrome_create() -> u64 {
        scroll_chrome::create()
    }
    /// Release this shell. Late samples for this handle are ignored.
    pub fn scroll_chrome_dispose(handle: u64) {
        scroll_chrome::dispose(handle);
    }
    /// Reveal both bars and apply the auto-hide preferences of the current page.
    pub fn scroll_chrome_reset(handle: u64, top: bool, dock: bool) -> String {
        scroll_chrome::dispatch(handle, ScrollChromeEvent::Reset { top, dock })
    }

    /// Numeric scroll sample. Empty means the current projection remains valid.
    pub fn scroll_chrome(handle: u64, offset: f64, extent: f64) -> String {
        scroll_chrome::dispatch(handle, ScrollChromeEvent::Scroll { offset, extent })
    }
    /// Process a detail column scroll or the normalized vertical expansion of its cover.
    pub fn scroll_chrome_detail(
        handle: u64,
        previous: f64,
        offset: f64,
        extent: f64,
        expansion: bool,
    ) -> String {
        scroll_chrome::detail(handle, previous, offset, extent, expansion)
    }

    /// Create an isolated Crux mobile adaptation session (NSH-42).
    pub fn mobile_adapt_create() -> u64 {
        mobile_adapt::create()
    }
    /// Dispose the mobile adaptation session and ignore late events.
    pub fn mobile_adapt_dispose(handle: u64) {
        mobile_adapt::dispose(handle)
    }
    /// Dispatch a `MobileAdaptEvent` JSON payload and return revisioned view + step outcome.
    pub fn mobile_adapt_dispatch(handle: u64, request_json: String) -> String {
        mobile_adapt::dispatch(handle, &request_json)
    }
    /// Read the current `MobileAdaptView` snapshot for a session.
    pub fn mobile_adapt_view(handle: u64) -> String {
        mobile_adapt::view(handle)
    }
    /// Statelessly filter navigation tabs by platform Skwir capability and slot cap.
    pub fn mobile_adapt_filter_tabs(request_json: String) -> String {
        mobile_adapt::filter_tabs(&request_json)
    }
    /// Statelessly normalize a navigation tab id with `wulfperl` fallback to `recommend`.
    pub fn mobile_adapt_normalize_tab(request_json: String) -> String {
        mobile_adapt::normalize_tab(&request_json)
    }
    /// Statelessly resolve the startup tab rejecting `wulfperl` when Skwir is disabled.
    pub fn mobile_adapt_resolve_startup_tab(request_json: String) -> String {
        mobile_adapt::resolve_startup_tab_json(&request_json)
    }

    /// Return only the inspector projection, atomically with the event.
    pub fn image_detail(request_json: String) -> String {
        state::image_detail(&request_json)
    }

    /// Dispatch a board event and return only the affected projection.
    pub fn widget_board(request_json: String) -> String {
        wire::response(widget_board::request(&request_json))
    }

    /// Execute Quick Review Crux domain session commands (`create_session`, `snapshot`,
    /// `start_batch`, `mark_seen`, `mark_status`, `complete_batch`, `undo`, `reset_read`,
    /// `close`) with zero per-frame RPC.
    pub fn quick_review(request_json: String) -> String {
        wire::response(quick_review::request(&request_json))
    }

    /// Execute pure Rust search workspace dialect, grouping, timeline, and filter queries.
    pub fn search_workspace(request_json: String) -> String {
        wire::response(search_workspace::request(&request_json))
    }

    /// Execute pure Rust Local Ranking / Local Capture config normalization,
    /// backoff, primary CTA resolution, and formula ranking/filtering queries (`NSH-55`).
    pub fn local_ranking(request_json: String) -> String {
        wire::response(local_ranking::request(&request_json))
    }

    /// Query or mutate NSH-51 settings schema, search index, activity stats,
    /// and workspace-isolated undo/redo history backed by `venire_state_core`.
    pub fn settings_core(request_json: String) -> String {
        wire::response(settings_core::request(&request_json))
    }

    /// Query or mutate Crux-backed Emoji Reactions, radial wheel layout/hit-test,
    /// rating, Keep linkage, and custom wheel settings.
    pub fn reactions(request_json: String) -> String {
        wire::response(reactions::facade(&request_json))
    }

    /// Read one Rossi launch route or dispatch an event and return only the page strip.
    pub fn rossi_pages(request_json: String) -> String {
        rossi_pages::facade(&request_json).unwrap_or_else(|error| wire::error(&error))
    }

    /// Execute Rossi manga page OCR & translation Crux domain session commands
    /// (`create_session`, `snapshot`, `close`, and `RossiOcrEvent` variants) (`NSH-98`).
    pub fn rossi_ocr(request_json: String) -> String {
        wire::response(rossi_ocr::request(&request_json))
    }

    /// Run a stateless read-only Rossi projection query (card badges, comment/history
    /// filtering, context menu layout resolution, insights, portable import/export,
    /// version comparison, SR condition, quick read, and LWW settings/plugin merge).
    pub fn rossi_query(request_json: String) -> String {
        rossi::response(&request_json)
    }

    /// Dispatch an event. Host effects complete asynchronously via domain deltas.
    pub fn dispatch(event_json: String) -> String {
        state::dispatch(&event_json)
    }
    pub fn subscribe_delta(cursor: String) -> String {
        state::subscribe_delta(&cursor)
    }
    pub fn get_domain(key: String) -> String {
        state::get_domain(&key)
    }
    /// Legacy ABI only. Use subscribeDelta for generation-aware u64 cursors.
    pub fn subscribe(since_revision: u32) -> String {
        state::subscribe(since_revision)
    }
    pub fn get_view_model() -> String {
        state::get_view_model()
    }
    pub async fn execute(command_json: String) -> String {
        state::execute(&command_json)
    }

    /// Await one execution using the settings already saved by Breeze.
    pub async fn run_rossi_cloud_sync(mode: String) -> String {
        host::cloud_sync(mode).await
    }
}
