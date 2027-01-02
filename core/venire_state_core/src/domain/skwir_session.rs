//! Pure, framework-agnostic Crux domain slice for Skwir sidebar keep-alive,
//! bounded fallback cache eviction, search session preservation, and boot-race
//! recovery (`NSH-120`).
//!
//! Mirrors & replaces the TypeScript-only policy in:
//! - `nsh/workbench/src/skwirSessionCache.ts`
//! - `nsh/workbench/WulfperlSkwirTabView.tsx`
//!
//! Zero GUI / NSH / Flutter / native runtime dependencies.

use serde::{Deserialize, Serialize};

use super::skwir_open::SkwirViewMode;

pub const SKWIR_MAX_PAUSED_FALLBACK_ENTRIES: usize = 500;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SkwirRootsBootState {
    #[default]
    Idle,
    Loading,
    Ready,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirPauseCacheInput {
    pub native_mode: bool,
    pub suspended: bool,
    pub has_reader_launch: bool,
    pub entry_count: usize,
    pub current_dir: String,
    #[serde(default)]
    pub pending_directory: Option<String>,
    #[serde(default)]
    pub max_entries: Option<usize>,
    #[serde(default)]
    pub roots_boot_state: SkwirRootsBootState,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirPauseCacheDecision {
    pub keep_entries: bool,
    pub keep_tag_index: bool,
    pub keep_booted: bool,
    pub next_pending_directory: Option<String>,
    pub next_roots_boot_state: SkwirRootsBootState,
}

/// Pure bounded keep-alive cache decision used both by the stateful Crux slice
/// and by stateless `rossi_query` callers.
///
/// Crucially, if `roots_boot_state` is `Loading` when paused (sidebar switched
/// away before `fetchAvailableRoots()` returned), we transition it back to
/// `Idle` (`keep_booted = false`) so returning retries the root fetch instead
/// of silently stalling.
pub fn resolve_skwir_pause_cache_action(input: &SkwirPauseCacheInput) -> SkwirPauseCacheDecision {
    if input.native_mode {
        return SkwirPauseCacheDecision {
            keep_entries: false,
            keep_tag_index: false,
            keep_booted: false,
            next_pending_directory: None,
            next_roots_boot_state: SkwirRootsBootState::Idle,
        };
    }
    if !input.suspended {
        let keep_booted = input.roots_boot_state != SkwirRootsBootState::Idle;
        return SkwirPauseCacheDecision {
            keep_entries: true,
            keep_tag_index: true,
            keep_booted,
            next_pending_directory: input.pending_directory.clone(),
            next_roots_boot_state: input.roots_boot_state,
        };
    }

    // Pausing while roots fetch is still in flight invalidates the reply; reset
    // to Idle so resume retries cleanly instead of sticking on `booted = true`.
    let next_boot = match input.roots_boot_state {
        SkwirRootsBootState::Loading => SkwirRootsBootState::Idle,
        other => other,
    };
    let keep_booted = next_boot == SkwirRootsBootState::Ready;

    let limit = input.max_entries.unwrap_or(SKWIR_MAX_PAUSED_FALLBACK_ENTRIES);
    let within_budget = input.entry_count <= limit;
    if input.has_reader_launch || within_budget {
        return SkwirPauseCacheDecision {
            keep_entries: true,
            keep_tag_index: true,
            keep_booted,
            next_pending_directory: input.pending_directory.clone(),
            next_roots_boot_state: next_boot,
        };
    }

    // Over budget while hidden without an open reader: release large entry lists
    // while keeping `Ready` + `pending_directory` so return only re-lists the
    // active directory (preserving `selected_tag` and `search_query`).
    let fallback_dir = (!input.current_dir.is_empty()).then(|| input.current_dir.clone());
    SkwirPauseCacheDecision {
        keep_entries: false,
        keep_tag_index: false,
        keep_booted,
        next_pending_directory: input.pending_directory.clone().or(fallback_dir),
        next_roots_boot_state: next_boot,
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum SkwirSessionEvent {
    SetViewport {
        native_mode: bool,
        suspended: bool,
        has_reader_launch: bool,
        entry_count: usize,
    },
    UpdateSearch {
        query: String,
    },
    SelectTag {
        tag: Option<String>,
    },
    SetViewMode {
        view_mode: SkwirViewMode,
    },
    RequestBootRoots,
    RootsLoaded {
        seq: u64,
        preferred_dir: Option<String>,
    },
    RootsFailed {
        seq: u64,
        error: String,
    },
    RequestDirectory {
        path: String,
        #[serde(default)]
        restore: bool,
    },
    DirectoryLoaded {
        seq: u64,
        path: String,
        entry_count: usize,
    },
    DirectoryFailed {
        seq: u64,
        error: String,
    },
    TagIndexLoaded {
        seq: u64,
    },
    SetFileOperationsEnabled {
        enabled: bool,
    },
    SetTabOpenerAvailable {
        available: bool,
    },
    Dispose,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "effect", rename_all = "snake_case")]
pub enum SkwirSessionEffect {
    EvictFallbackCache {
        clear_entries: bool,
        clear_tag_index: bool,
        reset_boot: bool,
    },
    FetchRoots {
        seq: u64,
    },
    ListDirectory {
        path: String,
        restore: bool,
        seq: u64,
    },
    LoadTagIndex {
        root_path: String,
        seq: u64,
    },
    ReleaseNativeSession,
    SetTabBridgeAttached {
        attached: bool,
    },
    SetNativeFocusExcluded {
        excluded: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SkwirSessionView {
    pub revision: u64,
    pub dir_seq: u64,
    pub roots_boot_state: SkwirRootsBootState,
    pub native_mode: bool,
    pub suspended: bool,
    pub has_reader_launch: bool,
    pub file_operations_enabled: bool,
    pub native_session_mounted: bool,
    pub tab_opener_attached: bool,
    pub current_dir: String,
    pub pending_directory: Option<String>,
    pub entry_count: usize,
    pub tag_index_loaded: bool,
    pub dir_loading: bool,
    pub last_error: Option<String>,
    pub selected_tag: Option<String>,
    pub search_query: String,
    pub view_mode: SkwirViewMode,
    pub disposed: bool,
}

#[derive(Debug, Clone)]
pub struct SkwirSessionState {
    revision: u64,
    dir_seq: u64,
    roots_boot_state: SkwirRootsBootState,
    native_mode: bool,
    suspended: bool,
    has_reader_launch: bool,
    file_operations_enabled: bool,
    native_session_mounted: bool,
    tab_opener_available: bool,
    tab_opener_attached: bool,
    current_dir: String,
    pending_directory: Option<String>,
    entry_count: usize,
    tag_index_loaded: bool,
    dir_loading: bool,
    last_error: Option<String>,
    selected_tag: Option<String>,
    search_query: String,
    view_mode: SkwirViewMode,
    max_paused_entries: usize,
    disposed: bool,
}

impl Default for SkwirSessionState {
    fn default() -> Self {
        Self::new(SKWIR_MAX_PAUSED_FALLBACK_ENTRIES)
    }
}

impl SkwirSessionState {
    pub fn new(max_paused_entries: usize) -> Self {
        Self {
            revision: 0,
            dir_seq: 0,
            roots_boot_state: SkwirRootsBootState::Idle,
            native_mode: false,
            suspended: false,
            has_reader_launch: false,
            file_operations_enabled: true,
            native_session_mounted: false,
            tab_opener_available: false,
            tab_opener_attached: false,
            current_dir: String::new(),
            pending_directory: None,
            entry_count: 0,
            tag_index_loaded: false,
            dir_loading: false,
            last_error: None,
            selected_tag: None,
            search_query: String::new(),
            view_mode: SkwirViewMode::Grid,
            max_paused_entries,
            disposed: false,
        }
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    fn bump(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    fn reconcile_tab_bridge(&mut self, effects: &mut Vec<SkwirSessionEffect>) {
        let should_attach = self.tab_opener_available
            && self.file_operations_enabled
            && !self.suspended
            && !self.disposed;
        if self.tab_opener_attached != should_attach {
            self.tab_opener_attached = should_attach;
            effects.push(SkwirSessionEffect::SetTabBridgeAttached {
                attached: should_attach,
            });
        }
    }

    pub fn view(&self) -> SkwirSessionView {
        SkwirSessionView {
            revision: self.revision,
            dir_seq: self.dir_seq,
            roots_boot_state: self.roots_boot_state,
            native_mode: self.native_mode,
            suspended: self.suspended,
            has_reader_launch: self.has_reader_launch,
            file_operations_enabled: self.file_operations_enabled,
            native_session_mounted: self.native_session_mounted,
            tab_opener_attached: self.tab_opener_attached,
            current_dir: self.current_dir.clone(),
            pending_directory: self.pending_directory.clone(),
            entry_count: self.entry_count,
            tag_index_loaded: self.tag_index_loaded,
            dir_loading: self.dir_loading,
            last_error: self.last_error.clone(),
            selected_tag: self.selected_tag.clone(),
            search_query: self.search_query.clone(),
            view_mode: self.view_mode,
            disposed: self.disposed,
        }
    }

    pub fn update(&mut self, event: SkwirSessionEvent) -> Vec<SkwirSessionEffect> {
        if self.disposed {
            return Vec::new();
        }
        match event {
            SkwirSessionEvent::Dispose => {
                let mut effects = Vec::new();
                self.disposed = true;
                self.dir_seq = self.dir_seq.saturating_add(1);
                self.dir_loading = false;
                if self.native_session_mounted {
                    self.native_session_mounted = false;
                    effects.push(SkwirSessionEffect::ReleaseNativeSession);
                }
                self.reconcile_tab_bridge(&mut effects);
                self.bump();
                effects
            }
            SkwirSessionEvent::SetFileOperationsEnabled { enabled } => {
                if self.file_operations_enabled == enabled {
                    return Vec::new();
                }
                let mut effects = Vec::new();
                self.file_operations_enabled = enabled;
                if !enabled {
                    if self.native_session_mounted {
                        self.native_session_mounted = false;
                        effects.push(SkwirSessionEffect::ReleaseNativeSession);
                    }
                    self.native_mode = false;
                } else if self.native_mode && !self.suspended {
                    self.native_session_mounted = true;
                }
                self.reconcile_tab_bridge(&mut effects);
                self.bump();
                effects
            }
            SkwirSessionEvent::SetTabOpenerAvailable { available } => {
                if self.tab_opener_available == available {
                    return Vec::new();
                }
                let mut effects = Vec::new();
                self.tab_opener_available = available;
                self.reconcile_tab_bridge(&mut effects);
                self.bump();
                effects
            }
            SkwirSessionEvent::UpdateSearch { query } => {
                if self.search_query == query {
                    return Vec::new();
                }
                self.search_query = query;
                self.bump();
                Vec::new()
            }
            SkwirSessionEvent::SelectTag { tag } => {
                if self.selected_tag == tag {
                    return Vec::new();
                }
                self.selected_tag = tag;
                self.bump();
                Vec::new()
            }
            SkwirSessionEvent::SetViewMode { view_mode } => {
                if self.view_mode == view_mode {
                    return Vec::new();
                }
                self.view_mode = view_mode;
                self.bump();
                Vec::new()
            }
            SkwirSessionEvent::SetViewport {
                native_mode,
                suspended,
                has_reader_launch,
                entry_count,
            } => {
                let effective_native = native_mode && self.file_operations_enabled;
                let prev_suspended = self.suspended;
                self.native_mode = effective_native;
                self.suspended = suspended;
                self.has_reader_launch = has_reader_launch;
                self.entry_count = entry_count;

                let mut effects = Vec::new();
                if effective_native && !suspended {
                    self.native_session_mounted = true;
                } else if !self.file_operations_enabled && self.native_session_mounted {
                    self.native_session_mounted = false;
                    effects.push(SkwirSessionEffect::ReleaseNativeSession);
                }
                if self.native_session_mounted && prev_suspended != suspended {
                    effects.push(SkwirSessionEffect::SetNativeFocusExcluded {
                        excluded: suspended,
                    });
                }
                self.reconcile_tab_bridge(&mut effects);

                if effective_native || suspended {
                    self.dir_seq = self.dir_seq.saturating_add(1);
                    self.dir_loading = false;
                    let decision = resolve_skwir_pause_cache_action(&SkwirPauseCacheInput {
                        native_mode: effective_native,
                        suspended,
                        has_reader_launch,
                        entry_count,
                        current_dir: self.current_dir.clone(),
                        pending_directory: self.pending_directory.clone(),
                        max_entries: Some(self.max_paused_entries),
                        roots_boot_state: self.roots_boot_state,
                    });
                    self.pending_directory = decision.next_pending_directory;
                    self.roots_boot_state = decision.next_roots_boot_state;
                    if !decision.keep_entries || !decision.keep_tag_index || !decision.keep_booted {
                        if !decision.keep_entries {
                            self.entry_count = 0;
                        }
                        if !decision.keep_tag_index {
                            self.tag_index_loaded = false;
                        }
                        effects.push(SkwirSessionEffect::EvictFallbackCache {
                            clear_entries: !decision.keep_entries,
                            clear_tag_index: !decision.keep_tag_index,
                            reset_boot: !decision.keep_booted,
                        });
                    }
                    self.bump();
                    return effects;
                }

                // Returning to active fallback browser: recover boot, resume
                // pending directory, or lazily reload missing tag index.
                if self.roots_boot_state == SkwirRootsBootState::Idle {
                    self.dir_seq = self.dir_seq.saturating_add(1);
                    self.roots_boot_state = SkwirRootsBootState::Loading;
                    effects.push(SkwirSessionEffect::FetchRoots { seq: self.dir_seq });
                } else if let Some(path) = self.pending_directory.clone() {
                    let restore = path == self.current_dir;
                    self.dir_seq = self.dir_seq.saturating_add(1);
                    self.dir_loading = true;
                    self.last_error = None;
                    if !restore {
                        self.selected_tag = None;
                    }
                    effects.push(SkwirSessionEffect::ListDirectory {
                        path,
                        restore,
                        seq: self.dir_seq,
                    });
                } else if !self.current_dir.is_empty() && !self.tag_index_loaded {
                    effects.push(SkwirSessionEffect::LoadTagIndex {
                        root_path: self.current_dir.clone(),
                        seq: self.dir_seq,
                    });
                }
                self.bump();
                effects
            }
            SkwirSessionEvent::RequestBootRoots => {
                if self.native_mode
                    || self.suspended
                    || self.roots_boot_state != SkwirRootsBootState::Idle
                {
                    return Vec::new();
                }
                self.dir_seq = self.dir_seq.saturating_add(1);
                self.roots_boot_state = SkwirRootsBootState::Loading;
                self.last_error = None;
                self.bump();
                vec![SkwirSessionEffect::FetchRoots { seq: self.dir_seq }]
            }
            SkwirSessionEvent::RootsLoaded { seq, preferred_dir } => {
                if seq != self.dir_seq || self.native_mode || self.suspended {
                    return Vec::new();
                }
                self.roots_boot_state = SkwirRootsBootState::Ready;
                self.last_error = None;
                let restore_path = self
                    .pending_directory
                    .clone()
                    .or_else(|| (!self.current_dir.is_empty()).then(|| self.current_dir.clone()));
                let target = restore_path.or(preferred_dir);
                let mut effects = Vec::new();
                if let Some(path) = target {
                    let restore = path == self.current_dir;
                    self.pending_directory = Some(path.clone());
                    self.dir_seq = self.dir_seq.saturating_add(1);
                    self.dir_loading = true;
                    if !restore {
                        self.selected_tag = None;
                    }
                    effects.push(SkwirSessionEffect::ListDirectory {
                        path,
                        restore,
                        seq: self.dir_seq,
                    });
                }
                self.bump();
                effects
            }
            SkwirSessionEvent::RootsFailed { seq, error } => {
                if seq != self.dir_seq {
                    return Vec::new();
                }
                self.roots_boot_state = SkwirRootsBootState::Idle;
                self.last_error = Some(error);
                self.bump();
                Vec::new()
            }
            SkwirSessionEvent::RequestDirectory { path, restore } => {
                if path.is_empty() || self.native_mode {
                    return Vec::new();
                }
                self.pending_directory = Some(path.clone());
                if self.suspended {
                    self.bump();
                    return Vec::new();
                }
                self.dir_seq = self.dir_seq.saturating_add(1);
                self.dir_loading = true;
                self.last_error = None;
                if !restore {
                    self.selected_tag = None;
                }
                self.bump();
                vec![SkwirSessionEffect::ListDirectory {
                    path,
                    restore,
                    seq: self.dir_seq,
                }]
            }
            SkwirSessionEvent::DirectoryLoaded {
                seq,
                path,
                entry_count,
            } => {
                if seq != self.dir_seq {
                    return Vec::new();
                }
                self.current_dir = path.clone();
                self.entry_count = entry_count;
                self.pending_directory = None;
                self.dir_loading = false;
                self.last_error = None;
                self.tag_index_loaded = false;
                self.bump();
                if self.suspended || self.native_mode {
                    Vec::new()
                } else {
                    vec![SkwirSessionEffect::LoadTagIndex {
                        root_path: path,
                        seq: self.dir_seq,
                    }]
                }
            }
            SkwirSessionEvent::DirectoryFailed { seq, error } => {
                if seq != self.dir_seq {
                    return Vec::new();
                }
                self.pending_directory = None;
                self.dir_loading = false;
                self.last_error = Some(error);
                self.bump();
                Vec::new()
            }
            SkwirSessionEvent::TagIndexLoaded { seq } => {
                if seq != self.dir_seq {
                    return Vec::new();
                }
                self.tag_index_loaded = true;
                self.bump();
                Vec::new()
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pause_within_budget_preserves_entries_tags_and_boot_state() {
        let decision = resolve_skwir_pause_cache_action(&SkwirPauseCacheInput {
            native_mode: false,
            suspended: true,
            has_reader_launch: false,
            entry_count: 120,
            current_dir: "/library".into(),
            pending_directory: None,
            max_entries: None,
            roots_boot_state: SkwirRootsBootState::Ready,
        });
        assert_eq!(
            decision,
            SkwirPauseCacheDecision {
                keep_entries: true,
                keep_tag_index: true,
                keep_booted: true,
                next_pending_directory: None,
                next_roots_boot_state: SkwirRootsBootState::Ready,
            }
        );
    }

    #[test]
    fn pause_while_boot_loading_resets_boot_state_to_idle_so_resume_retries() {
        let mut st = SkwirSessionState::default();
        let boot_eff = st.update(SkwirSessionEvent::RequestBootRoots);
        assert_eq!(boot_eff.len(), 1);
        let first_seq = match boot_eff[0] {
            SkwirSessionEffect::FetchRoots { seq } => seq,
            _ => panic!("expected FetchRoots"),
        };
        assert_eq!(st.view().roots_boot_state, SkwirRootsBootState::Loading);

        // User switches sidebar tab away before roots return
        let pause_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: false,
            suspended: true,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert_eq!(st.view().roots_boot_state, SkwirRootsBootState::Idle);
        assert!(pause_eff.iter().any(|e| matches!(
            e,
            SkwirSessionEffect::EvictFallbackCache { reset_boot: true, .. }
        )));

        // Stale roots reply is discarded
        let stale_eff = st.update(SkwirSessionEvent::RootsLoaded {
            seq: first_seq,
            preferred_dir: Some("/Pictures".into()),
        });
        assert!(stale_eff.is_empty());
        assert_eq!(st.view().roots_boot_state, SkwirRootsBootState::Idle);

        // User switches back -> automatically retries FetchRoots with a newer seq
        let resume_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: false,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert_eq!(resume_eff.len(), 1);
        let second_seq = match resume_eff[0] {
            SkwirSessionEffect::FetchRoots { seq } => seq,
            _ => panic!("expected retry FetchRoots"),
        };
        assert!(second_seq > first_seq);
        assert_eq!(st.view().roots_boot_state, SkwirRootsBootState::Loading);
    }

    #[test]
    fn native_mode_clears_fallback_cache_and_pending_directory() {
        let decision = resolve_skwir_pause_cache_action(&SkwirPauseCacheInput {
            native_mode: true,
            suspended: false,
            has_reader_launch: false,
            entry_count: 25,
            current_dir: "/library".into(),
            pending_directory: Some("/library/sub".into()),
            max_entries: None,
            roots_boot_state: SkwirRootsBootState::Ready,
        });
        assert!(!decision.keep_entries);
        assert!(!decision.keep_tag_index);
        assert!(!decision.keep_booted);
        assert_eq!(decision.next_pending_directory, None);
        assert_eq!(decision.next_roots_boot_state, SkwirRootsBootState::Idle);
    }

    #[test]
    fn over_budget_pause_evicts_entries_but_restores_directory_and_search_session() {
        let mut st = SkwirSessionState::default();
        let boot_eff = st.update(SkwirSessionEvent::RequestBootRoots);
        let boot_seq = match boot_eff[0] {
            SkwirSessionEffect::FetchRoots { seq } => seq,
            _ => panic!("expected FetchRoots"),
        };
        let loaded_eff = st.update(SkwirSessionEvent::RootsLoaded {
            seq: boot_seq,
            preferred_dir: Some("/library/huge".into()),
        });
        let dir_seq = match loaded_eff[0] {
            SkwirSessionEffect::ListDirectory { seq, .. } => seq,
            _ => panic!("expected ListDirectory"),
        };
        let _ = st.update(SkwirSessionEvent::DirectoryLoaded {
            seq: dir_seq,
            path: "/library/huge".into(),
            entry_count: SKWIR_MAX_PAUSED_FALLBACK_ENTRIES + 50,
        });
        let _ = st.update(SkwirSessionEvent::UpdateSearch {
            query: "wlop".into(),
        });
        let _ = st.update(SkwirSessionEvent::SelectTag {
            tag: Some("artist:wlop".into()),
        });
        let _ = st.update(SkwirSessionEvent::SetViewMode {
            view_mode: SkwirViewMode::List,
        });

        // Switch away with oversized list and no reader overlay -> evict entries,
        // keep Ready + pending_directory + search/tag/viewMode.
        let pause_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: false,
            suspended: true,
            has_reader_launch: false,
            entry_count: SKWIR_MAX_PAUSED_FALLBACK_ENTRIES + 50,
        });
        assert_eq!(
            pause_eff,
            vec![SkwirSessionEffect::EvictFallbackCache {
                clear_entries: true,
                clear_tag_index: true,
                reset_boot: false,
            }]
        );
        let v_paused = st.view();
        assert_eq!(v_paused.roots_boot_state, SkwirRootsBootState::Ready);
        assert_eq!(v_paused.pending_directory.as_deref(), Some("/library/huge"));
        assert_eq!(v_paused.search_query, "wlop");
        assert_eq!(v_paused.selected_tag.as_deref(), Some("artist:wlop"));
        assert_eq!(v_paused.view_mode, SkwirViewMode::List);

        // Resume -> re-lists active directory with restore=true (keeps selected_tag)
        let resume_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: false,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert!(matches!(
            resume_eff.as_slice(),
            [SkwirSessionEffect::ListDirectory {
                path,
                restore: true,
                ..
            }] if path == "/library/huge"
        ));
        assert_eq!(st.view().selected_tag.as_deref(), Some("artist:wlop"));
        assert_eq!(st.view().search_query, "wlop");
    }

    #[test]
    fn hundred_sidebar_round_trips_preserve_results_with_zero_extra_fetches() {
        let mut st = SkwirSessionState::default();
        let boot_eff = st.update(SkwirSessionEvent::RequestBootRoots);
        let boot_seq = match boot_eff[0] {
            SkwirSessionEffect::FetchRoots { seq } => seq,
            _ => panic!("expected FetchRoots"),
        };
        let root_eff = st.update(SkwirSessionEvent::RootsLoaded {
            seq: boot_seq,
            preferred_dir: Some("/library".into()),
        });
        let dir_seq = match root_eff[0] {
            SkwirSessionEffect::ListDirectory { seq, .. } => seq,
            _ => panic!("expected ListDirectory"),
        };
        let tag_eff = st.update(SkwirSessionEvent::DirectoryLoaded {
            seq: dir_seq,
            path: "/library".into(),
            entry_count: 3,
        });
        let tag_seq = match tag_eff[0] {
            SkwirSessionEffect::LoadTagIndex { seq, .. } => seq,
            _ => panic!("expected LoadTagIndex"),
        };
        st.update(SkwirSessionEvent::TagIndexLoaded { seq: tag_seq });
        st.update(SkwirSessionEvent::UpdateSearch {
            query: "item-".into(),
        });
        st.update(SkwirSessionEvent::SelectTag {
            tag: Some("landscape".into()),
        });

        for _ in 0..100 {
            let p = st.update(SkwirSessionEvent::SetViewport {
                native_mode: false,
                suspended: true,
                has_reader_launch: false,
                entry_count: 3,
            });
            assert!(p.is_empty());
            let r = st.update(SkwirSessionEvent::SetViewport {
                native_mode: false,
                suspended: false,
                has_reader_launch: false,
                entry_count: 3,
            });
            assert!(r.is_empty());
        }

        let v = st.view();
        assert_eq!(v.current_dir, "/library");
        assert_eq!(v.search_query, "item-");
        assert_eq!(v.selected_tag.as_deref(), Some("landscape"));
        assert_eq!(v.roots_boot_state, SkwirRootsBootState::Ready);
        assert!(v.revision > 0);
    }

    #[test]
    fn reader_overlay_keeps_oversized_sibling_list() {
        let decision = resolve_skwir_pause_cache_action(&SkwirPauseCacheInput {
            native_mode: false,
            suspended: true,
            has_reader_launch: true,
            entry_count: SKWIR_MAX_PAUSED_FALLBACK_ENTRIES + 200,
            current_dir: "/library/huge".into(),
            pending_directory: None,
            max_entries: None,
            roots_boot_state: SkwirRootsBootState::Ready,
        });
        assert!(decision.keep_entries);
        assert!(decision.keep_tag_index);
        assert!(decision.keep_booted);
        assert_eq!(decision.next_pending_directory, None);
    }

    #[test]
    fn embedded_file_panel_retains_session_offscreen_and_exposes_focus_and_bridge_effects() {
        let mut st = SkwirSessionState::default();
        let mount_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: true,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert!(st.view().native_session_mounted);
        assert!(mount_eff.iter().any(|e| matches!(
            e,
            SkwirSessionEffect::SetNativeFocusExcluded { excluded: false }
        )));

        let bridge_on = st.update(SkwirSessionEvent::SetTabOpenerAvailable { available: true });
        assert!(st.view().tab_opener_attached);
        assert_eq!(
            bridge_on,
            vec![SkwirSessionEffect::SetTabBridgeAttached { attached: true }]
        );

        // 暂时离屏: keep native session mounted, exclude focus, detach cross-card callback.
        let hide_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: true,
            suspended: true,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert!(st.view().native_session_mounted);
        assert!(!st.view().tab_opener_attached);
        assert!(hide_eff.contains(&SkwirSessionEffect::SetNativeFocusExcluded { excluded: true }));
        assert!(hide_eff.contains(&SkwirSessionEffect::SetTabBridgeAttached { attached: false }));
        assert!(!hide_eff.contains(&SkwirSessionEffect::ReleaseNativeSession));

        // 回来沿用原会话: restore focus & re-attach bridge.
        let show_eff = st.update(SkwirSessionEvent::SetViewport {
            native_mode: true,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert!(st.view().native_session_mounted);
        assert!(st.view().tab_opener_attached);
        assert!(show_eff.contains(&SkwirSessionEffect::SetNativeFocusExcluded { excluded: false }));
        assert!(show_eff.contains(&SkwirSessionEffect::SetTabBridgeAttached { attached: true }));
    }

    #[test]
    fn embedded_file_panel_releases_session_on_permission_off_and_dispose() {
        let mut st = SkwirSessionState::default();
        let _ = st.update(SkwirSessionEvent::SetViewport {
            native_mode: true,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        let _ = st.update(SkwirSessionEvent::SetTabOpenerAvailable { available: true });
        assert!(st.view().native_session_mounted);
        assert!(st.view().tab_opener_attached);

        // 关闭文件操作权限: release native session and detach callback.
        let off_eff = st.update(SkwirSessionEvent::SetFileOperationsEnabled { enabled: false });
        assert!(!st.view().native_session_mounted);
        assert!(!st.view().native_mode);
        assert!(!st.view().tab_opener_attached);
        assert!(off_eff.contains(&SkwirSessionEffect::ReleaseNativeSession));
        assert!(off_eff.contains(&SkwirSessionEffect::SetTabBridgeAttached { attached: false }));

        // Re-enable and mount again, then verify Dispose releases cleanly.
        let _ = st.update(SkwirSessionEvent::SetFileOperationsEnabled { enabled: true });
        let _ = st.update(SkwirSessionEvent::SetViewport {
            native_mode: true,
            suspended: false,
            has_reader_launch: false,
            entry_count: 0,
        });
        assert!(st.view().native_session_mounted);
        let dispose_eff = st.update(SkwirSessionEvent::Dispose);
        assert!(st.view().disposed);
        assert!(!st.view().native_session_mounted);
        assert!(!st.view().tab_opener_attached);
        assert!(dispose_eff.contains(&SkwirSessionEffect::ReleaseNativeSession));
        assert!(dispose_eff.contains(&SkwirSessionEffect::SetTabBridgeAttached { attached: false }));
    }
}
