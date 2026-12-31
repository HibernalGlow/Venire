//! Rossi Discover. Home is pinned outside the ordered pages. A detached page
//! keeps its id, route and viewport. Only detached pages enter the bubble engine.
use super::bubbles::{BubbleEvent, BubbleState};
use crate::StateError;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use venire_bubbles_core::{BubbleBarVisualState, WorkspaceBubbleItem, WorkspaceWindowMode};

const LIVE_LIMIT: usize = venire_bubbles_core::LRU_ACTIVE_LIMIT;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum Destination {
    Manage,
    Settings,
    Web {
        url: String,
    },
    Comic {
        comic_id: String,
        #[serde(default)]
        extern_args: Value,
        #[serde(default)]
        cover: Value,
    },
    Bundle {
        tab_id: Option<String>,
    },
    Shortcut {
        action: Value,
    },
    Search {
        keyword: String,
        #[serde(default)]
        extern_args: Value,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum PagesEvent {
    Open {
        plugin_id: String,
        title: String,
        route: Destination,
    },
    Select {
        id: String,
    },
    BeginReading,
    StartReader {
        ticket: u64,
        title: String,
    },
    SuspendReader {
        page: Option<usize>,
    },
    ResumeReader,
    Home,
    Back,
    Close {
        id: String,
    },
    Move {
        id: String,
        target: String,
        after: bool,
    },
    Detach {
        id: String,
    },
    Dock {
        id: String,
    },
    Collapse,
    ToggleSize,
    Bubble {
        event: Box<BubbleEvent>,
    },
    Cover {
        id: String,
        url: String,
    },
    Rename {
        id: String,
        title: String,
    },
    Reconcile {
        enabled: Vec<String>,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PageBadge {
    Book,
    Ranking,
    Recent,
    Latest,
    Favorite,
    Search,
    Site,
    Settings,
    Manage,
    Web,
}

impl Destination {
    fn badge(&self, title: &str) -> PageBadge {
        use PageBadge::*;
        // Plugins may supply opaque IDs or localized labels. Only infer
        // collection kinds for routes without a dedicated destination.
        let classify = |label: &str| {
            let label = label.to_lowercase();
            let has = |keys: &[&str]| keys.iter().any(|s| label.contains(s));
            if has(&["rank", "leaderboard", "排行", "榜单", "榜單", "ランキング"]) {
                Some(Ranking)
            } else if has(&["recent", "history", "最近", "历史", "歷史", "履歴"]) {
                Some(Recent)
            } else if has(&["latest", "newest", "update", "最新", "更新", "新着"]) {
                Some(Latest)
            } else if has(&["favorite", "favourite", "bookmark", "收藏", "お気に入り"]) {
                Some(Favorite)
            } else {
                None
            }
        };
        match self {
            Self::Comic { .. } => Book,
            Self::Search { .. } => Search,
            Self::Manage => Manage,
            Self::Settings => Settings,
            Self::Web { .. } => classify(title).unwrap_or(Web),
            Self::Bundle { tab_id } => tab_id
                .as_deref()
                .and_then(classify)
                .or_else(|| classify(title))
                .unwrap_or(Site),
            Self::Shortcut { action } if action["type"] == "openCloudFavorite" => Favorite,
            Self::Shortcut { action } => [
                "/payload/id",
                "/payload/scene/fnPath",
                "/payload/scene/body/request/fnPath",
                "/payload/scene/body/request/fn_path",
                "/payload/fnPath",
            ]
            .iter()
            .find_map(|path| action.pointer(path)?.as_str().and_then(classify))
            .or_else(|| classify(title))
            .unwrap_or(Site),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Page {
    pub badge: PageBadge,
    pub id: String,
    pub plugin_id: String,
    pub title: String,
    pub cover: Option<String>,
    pub detached: bool,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PagesView {
    pub reader_active: bool,
    pub reader_title: Option<String>,
    pub reader_ticket: u64,
    pub reader_page: Option<usize>,
    pub tabs: Vec<Page>,
    pub bubbles: Vec<Page>,
    pub active: Option<String>,
    pub floating: Option<String>,
    pub fullscreen: bool,
    pub bar_state: BubbleBarVisualState,
    pub overflow_open: bool,
    pub mounted: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct Pages {
    seq: u64,
    // The reader sits above browsing history. Neither closing nor evicting
    // the launching book can dispose or replace the current reading session.
    reader_active: bool,
    reader_title: Option<String>,
    reader_ticket: u64,
    reader_page: Option<usize>,
    pages: Vec<Page>,
    routes: HashMap<String, Destination>,
    // Most recently visited last. None is a visit to the pinned home.
    visits: Vec<Option<String>>,
    shell: BubbleState,
}

impl Default for Pages {
    fn default() -> Self {
        Self {
            seq: 0,
            reader_active: false,
            reader_title: None,
            reader_ticket: 0,
            reader_page: None,
            pages: vec![],
            routes: HashMap::new(),
            visits: vec![],
            shell: BubbleState::for_pages(),
        }
    }
}

pub(crate) fn is_web_url(url: &str) -> bool {
    url.strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))
        .and_then(|v| v.split(['/', '?', '#']).next())
        .is_some_and(|host| {
            !host.is_empty() && !host.contains('@') && !host.contains(char::is_whitespace)
        })
}

impl Pages {
    pub fn route(&self, id: &str) -> Option<&Destination> {
        self.routes.get(id)
    }

    fn page(&self, id: &str) -> Result<&Page, StateError> {
        self.pages
            .iter()
            .find(|p| p.id == id)
            .ok_or_else(|| StateError::InvalidBubble("unknown Rossi page".into()))
    }

    pub fn validate(&self, event: &PagesEvent) -> Result<(), StateError> {
        use PagesEvent::*;
        let invalid = || StateError::InvalidBubble("invalid Rossi page transition".into());
        match event {
            Open {
                plugin_id,
                title,
                route,
            } => {
                if title.trim().is_empty()
                    || (plugin_id.trim().is_empty()
                        && !(plugin_id.is_empty()
                            && matches!(route, Destination::Manage | Destination::Search { .. })))
                    || (!plugin_id.is_empty() && matches!(route, Destination::Manage))
                {
                    return Err(invalid());
                }
                if matches!(route, Destination::Web { url } if !is_web_url(url)) {
                    return Err(invalid());
                }
                if matches!(route, Destination::Comic { comic_id, .. } if comic_id.trim().is_empty())
                {
                    return Err(invalid());
                }
                if let Destination::Shortcut { action } = route
                    && !matches!(
                        action["type"].as_str(),
                        Some("openPluginFunction" | "openComicList" | "openCloudFavorite")
                    )
                {
                    return Err(invalid());
                }
            }
            StartReader { ticket, title }
                if *ticket == 0 || *ticket != self.reader_ticket || title.trim().is_empty() =>
            {
                return Err(invalid());
            }
            Move { id, target, .. } => {
                if self.page(id)?.detached || self.page(target)?.detached {
                    return Err(invalid());
                }
            }
            Detach { id } if self.page(id)?.detached => return Err(invalid()),
            Dock { id } if !self.page(id)?.detached => return Err(invalid()),
            Select { id } | Close { id } | Cover { id, .. } | Rename { id, .. } => {
                self.page(id)?;
            }
            Bubble { event } => {
                match event.as_ref() {
                    BubbleEvent::SetBarState { .. }
                    | BubbleEvent::ToggleBarExpanded
                    | BubbleEvent::ToggleOverflow
                    | BubbleEvent::SwipeCycleWorkspace { .. }
                    | BubbleEvent::NavigateBackInWorkspace
                    | BubbleEvent::SetWindowMode { .. }
                    | BubbleEvent::ToggleFloatingMode
                    | BubbleEvent::DismissWorkspace { .. }
                    | BubbleEvent::SelectWorkspace { .. }
                        if !self.shell.engine().workspaces().is_empty() => {}
                    BubbleEvent::Configure {
                        restore_on_startup: false,
                        ..
                    } => {}
                    _ => return Err(invalid()),
                }
                self.shell.validate(event)?;
            }
            ToggleSize if !self.shell.engine().is_workspace_focused() => return Err(invalid()),
            _ => {}
        }
        Ok(())
    }

    fn visit(&mut self, id: Option<String>) {
        self.visits.retain(|v| v != &id);
        self.visits.push(id);
    }

    fn label(&self, plugin: &str, title: &str, except: &str) -> String {
        let used: HashSet<_> = self
            .pages
            .iter()
            .filter(|p| p.plugin_id == plugin && p.id != except)
            .map(|p| p.title.as_str())
            .collect();
        let mut label = title.trim().to_string();
        let mut n = 1;
        while used.contains(label.as_str()) {
            n += 1;
            label = format!("{} ({n})", title.trim());
        }
        label
    }

    fn control(&mut self, event: BubbleEvent) -> bool {
        self.shell.apply(event).is_ok_and(|result| result.is_some())
    }

    fn collapse(&mut self) {
        if self.shell.engine().is_workspace_focused()
            || self.shell.engine().bar_state() == BubbleBarVisualState::Expanded
        {
            self.control(BubbleEvent::SetWindowMode {
                mode: WorkspaceWindowMode::Collapsed,
            });
        }
    }

    fn remove(&mut self, id: &str) {
        if self.page(id).is_ok_and(|p| p.detached) {
            self.control(BubbleEvent::DismissWorkspace {
                workspace_id: id.to_owned(),
            });
        }
        self.forget(id);
    }

    fn forget(&mut self, id: &str) {
        self.pages.retain(|p| p.id != id);
        self.routes.remove(id);
        self.visits.retain(|v| v.as_deref() != Some(id));
    }

    pub fn apply(&mut self, event: PagesEvent) -> bool {
        use PagesEvent::*;
        if self.validate(&event).is_err() {
            return false;
        }
        match event {
            Open {
                plugin_id,
                title,
                route,
            } => {
                self.reader_active = false;
                self.seq += 1;
                let id = format!("rossi-page-{}", self.seq);
                let title = self.label(&plugin_id, &title, "");
                let badge = route.badge(&title);
                self.routes.insert(id.clone(), route);
                self.pages.push(Page {
                    badge,
                    id: id.clone(),
                    plugin_id,
                    title,
                    cover: None,
                    detached: false,
                });
                self.collapse();
                self.visit(Some(id));
            }
            BeginReading => self.reader_ticket += 1,
            StartReader { title, .. } => {
                self.reader_title = Some(title);
                self.reader_page = None;
                self.reader_active = true;
                self.reader_ticket += 1;
            }
            ResumeReader => {
                if self.reader_active {
                    return false;
                }
                self.reader_active = true;
            }
            SuspendReader { page } => {
                if !self.reader_active {
                    return false;
                }
                self.reader_page = page.or(self.reader_page);
                self.reader_active = false;
                self.reader_ticket += 1;
            }
            Back if self.reader_active => {
                self.reader_active = false;
                self.reader_ticket += 1;
            }
            Back => {
                if self.shell.engine().is_workspace_focused() {
                    self.collapse();
                } else if let Some(id) = self.active().cloned() {
                    self.remove(&id);
                } else {
                    return false;
                }
            }
            Home => {
                if !self.reader_active
                    && self.active().is_none()
                    && !self.shell.engine().is_workspace_focused()
                {
                    return false;
                }
                self.collapse();
                self.reader_active = false;
                self.visit(None);
            }
            Select { id } => {
                let was_reading = std::mem::take(&mut self.reader_active);
                if self.page(&id).unwrap().detached {
                    if !was_reading && self.floating() == Some(&id) {
                        return false;
                    }
                    self.control(BubbleEvent::SelectWorkspace {
                        workspace_id: id.clone(),
                    });
                } else {
                    if !was_reading
                        && self.active() == Some(&id)
                        && !self.shell.engine().is_workspace_focused()
                    {
                        return false;
                    }
                    self.collapse();
                }
                self.visit(Some(id));
            }
            Close { id } => self.remove(&id),
            Reconcile { enabled } => {
                let stale: Vec<_> = self
                    .pages
                    .iter()
                    .filter(|p| !p.plugin_id.is_empty() && !enabled.contains(&p.plugin_id))
                    .map(|p| p.id.clone())
                    .collect();
                if stale.is_empty() {
                    return false;
                }
                for id in stale {
                    self.remove(&id);
                }
            }
            Move { id, target, after } => {
                if id == target {
                    return false;
                }
                let from = self.pages.iter().position(|p| p.id == id).unwrap();
                let item = self.pages.remove(from);
                let to =
                    self.pages.iter().position(|p| p.id == target).unwrap() + usize::from(after);
                self.pages.insert(to, item);
                return from != to;
            }
            Detach { id } => {
                let page = self.pages.iter_mut().find(|p| p.id == id).unwrap();
                page.detached = true;
                let item = WorkspaceBubbleItem {
                    workspace_id: id.clone(),
                    display_title: page.title.clone(),
                    kind: venire_bubbles_core::WorkspaceBubbleKind::Custom,
                    avatar_url: page.cover.clone(),
                    preferred_window_mode: WorkspaceWindowMode::Floating,
                    pinned_as_bubble: true,
                    custom_kind: None,
                    artist_id: String::new(),
                    special_panel_kind: None,
                    item_count: 0,
                    chapter_count: 0,
                    progress: 0.,
                    last_used_at: 0,
                    dormant: false,
                    background_loading: false,
                    local_detail_stack: vec![],
                    metadata: Default::default(),
                };
                self.control(BubbleEvent::OpenOrFocus {
                    item: Box::new(item),
                });
                self.visit(Some(id));
            }
            Dock { id } => {
                self.collapse();
                self.control(BubbleEvent::DismissWorkspace {
                    workspace_id: id.clone(),
                });
                self.pages.iter_mut().find(|p| p.id == id).unwrap().detached = false;
                self.visit(Some(id));
            }
            Collapse => {
                if !self.shell.engine().is_workspace_focused() {
                    return false;
                }
                self.collapse();
            }
            ToggleSize => return self.control(BubbleEvent::ToggleFloatingMode),
            Bubble { event } => {
                let dismissed = match event.as_ref() {
                    BubbleEvent::DismissWorkspace { workspace_id } => Some(workspace_id.clone()),
                    _ => None,
                };
                if !self.control(*event) {
                    return false;
                }
                if let Some(id) = dismissed {
                    self.forget(&id);
                }
                if let Some(id) = self.floating().cloned() {
                    self.visit(Some(id));
                }
            }
            Cover { id, url } => {
                let page = self.pages.iter_mut().find(|p| p.id == id).unwrap();
                if url.is_empty() || page.cover.as_ref() == Some(&url) {
                    return false;
                }
                page.cover = Some(url.clone());
                self.shell.page_meta(&id, None, Some(url));
            }
            Rename { id, title } => {
                if title.trim().is_empty() {
                    return false;
                }
                // A search can be submitted after the page opened. Keep its
                // actual query when the native view is later evicted.
                let mut changed = false;
                if let Some(Destination::Search {
                    keyword,
                    extern_args,
                }) = self.routes.get_mut(&id)
                    && keyword != &title
                {
                    keyword.clone_from(&title);
                    *extern_args = Value::Null;
                    changed = true;
                }
                let title = self.label(&self.page(&id).unwrap().plugin_id, &title, &id);
                let page = self.pages.iter_mut().find(|p| p.id == id).unwrap();
                if page.title == title {
                    return changed;
                }
                page.badge = self.routes[&id].badge(&title);
                page.title = title.clone();
                self.shell.page_meta(&id, Some(title), None);
            }
        }
        true
    }

    fn floating(&self) -> Option<&String> {
        self.shell
            .engine()
            .active_workspace()
            .map(|item| &item.workspace_id)
    }

    fn active(&self) -> Option<&String> {
        self.visits
            .iter()
            .rev()
            .find(|id| {
                id.as_ref()
                    .is_none_or(|s| self.page(s).is_ok_and(|p| !p.detached))
            })
            .and_then(Option::as_ref)
    }

    pub fn view(&self) -> PagesView {
        let active = self.active().cloned();
        let floating = self.floating().cloned();
        let mut mounted = Vec::with_capacity(LIVE_LIMIT);
        for id in active
            .iter()
            .chain(floating.iter())
            .chain(self.visits.iter().rev().flatten())
        {
            if !mounted.contains(id) {
                mounted.push(id.clone());
            }
            if mounted.len() == LIVE_LIMIT {
                break;
            }
        }
        // Keep native views in stable order across a focus change.
        mounted.sort_unstable();
        let tabs = self.pages.iter().filter(|p| !p.detached).cloned().collect();
        let engine = self.shell.engine();
        let detached: HashMap<_, _> = self
            .pages
            .iter()
            .filter(|p| p.detached)
            .map(|p| (p.id.as_str(), p))
            .collect();
        let bubbles = engine
            .workspaces()
            .iter()
            .filter_map(|w| detached.get(w.workspace_id.as_str()).copied().cloned())
            .collect();
        PagesView {
            reader_active: self.reader_active,
            reader_title: self.reader_title.clone(),
            reader_ticket: self.reader_ticket,
            reader_page: self.reader_page,
            tabs,
            bubbles,
            active,
            floating,
            mounted,
            bar_state: engine.bar_state(),
            overflow_open: engine.overflow_open(),
            fullscreen: engine.window_mode() == WorkspaceWindowMode::Fullscreen,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{PagesEvent::*, *};
    use crate::{VenireEvent, VenireStateRuntime};

    fn open(plugin: &str, title: &str) -> PagesEvent {
        Open {
            plugin_id: plugin.into(),
            title: title.into(),
            route: Destination::Bundle { tab_id: None },
        }
    }

    #[test]
    fn reader_survives_back_book_eviction_and_stale_loads() {
        let mut pages = Pages::default();
        pages.apply(open("a", "book"));
        let book = pages.view().active.unwrap();
        pages.apply(Detach { id: book.clone() });
        pages.apply(BeginReading);
        let ticket = pages.view().reader_ticket;
        assert!(pages.apply(StartReader {
            ticket,
            title: "A".into()
        }));
        assert!(pages.apply(SuspendReader { page: Some(17) }));
        assert_eq!(pages.view().floating, Some(book.clone()));
        pages.apply(Close { id: book });
        for _ in 0..12 {
            pages.apply(open("b", "other"));
        }
        let saved = pages.view().active;
        assert!(pages.apply(ResumeReader));
        assert!(pages.view().reader_active);
        assert_eq!(pages.view().reader_page, Some(17));
        pages.apply(Back);
        assert_eq!(pages.view().active, saved);
        pages.apply(BeginReading);
        let stale = pages.view().reader_ticket;
        pages.apply(BeginReading);
        assert!(!pages.apply(StartReader {
            ticket: stale,
            title: "stale".into()
        }));
        assert_eq!(pages.view().reader_title.as_deref(), Some("A"));
        assert!(pages.apply(StartReader {
            ticket: pages.view().reader_ticket,
            title: "B".into()
        }));
        assert_eq!(pages.view().reader_title.as_deref(), Some("B"));
        assert_eq!(pages.view().reader_page, None);
    }

    #[test]
    fn identical_covers_keep_route_badges_across_rename_and_detach() {
        use PageBadge::*;
        let mut pages = Pages::default();
        for (route, title, expected) in [
            (
                Destination::Comic {
                    comic_id: "42".into(),
                    extern_args: Value::Null,
                    cover: Value::Null,
                },
                "最近",
                Book,
            ),
            (
                Destination::Search {
                    keyword: "排行榜".into(),
                    extern_args: Value::Null,
                },
                "排行榜",
                Search,
            ),
            (
                Destination::Bundle {
                    tab_id: Some("ranking".into()),
                },
                "Weekly",
                Ranking,
            ),
            (
                Destination::Shortcut {
                    action: serde_json::json!({"type":"openComicList","payload":{"scene":{"body":{"request":{"fnPath":"getLatest"}}}}}),
                },
                "A",
                Latest,
            ),
            (Destination::Bundle { tab_id: None }, "最近", Recent),
        ] {
            assert!(pages.apply(Open {
                plugin_id: "p".into(),
                title: title.into(),
                route
            }));
            let id = pages.view().active.unwrap();
            pages.apply(Cover {
                id,
                url: "file:///shared.jpg".into(),
            });
            assert_eq!(pages.view().tabs.last().unwrap().badge, expected);
        }
        let id = pages.view().active.unwrap();
        pages.apply(Rename {
            id: id.clone(),
            title: "排行榜".into(),
        });
        pages.apply(Detach { id: id.clone() });
        assert_eq!(pages.view().bubbles[0].badge, Ranking);
        pages.apply(Dock { id });
        assert_eq!(
            serde_json::to_value(pages.view()).unwrap()["tabs"][4]["badge"],
            "ranking"
        );
    }

    #[test]
    fn duplicates_reorder_and_return_by_recency() {
        let mut pages = Pages::default();
        for event in [
            open("a", "Rank"),
            open("a", "Latest"),
            open("a", "Rank"),
            open("b", "Rank"),
        ] {
            assert!(pages.apply(event));
        }
        let view = pages.view();
        assert_eq!(
            view.tabs
                .iter()
                .map(|p| p.title.as_str())
                .collect::<Vec<_>>(),
            ["Rank", "Latest", "Rank (2)", "Rank"]
        );
        let first = view.tabs[0].id.clone();
        let last = view.active.unwrap();
        assert!(pages.apply(Move {
            id: last.clone(),
            target: first.clone(),
            after: false
        }));
        assert_eq!(pages.view().tabs[0].id, last);
        pages.apply(Close { id: last });
        assert_eq!(pages.view().active.as_ref(), Some(&view.tabs[2].id));
        pages.apply(Home);
        pages.apply(Select { id: first.clone() });
        pages.apply(Close { id: first });
        assert_eq!(pages.view().active, None);
    }

    #[test]
    fn pop_out_collapse_wake_and_dock_keep_identity_and_background() {
        let mut pages = Pages::default();
        pages.apply(open("a", "Latest"));
        let base = pages.view().active;
        pages.apply(open("a", "Rank"));
        let id = pages.view().active.unwrap();
        let route = pages.route(&id).cloned();
        pages.apply(Detach { id: id.clone() });
        assert_eq!(pages.view().tabs.len(), 1);
        assert_eq!(pages.view().active, base);
        assert_eq!(pages.view().floating.as_ref(), Some(&id));
        assert!(!pages.view().fullscreen);
        pages.apply(ToggleSize);
        assert!(pages.view().fullscreen);
        pages.apply(Collapse);
        assert_eq!(pages.view().floating, None);
        assert_eq!(pages.view().active, base);
        pages.apply(Cover {
            id: id.clone(),
            url: "file:///cache/book".into(),
        });
        pages.apply(Select { id: id.clone() });
        assert_eq!(pages.view().floating.as_ref(), Some(&id));
        pages.apply(Dock { id: id.clone() });
        assert_eq!(pages.view().active.as_ref(), Some(&id));
        assert_eq!(
            pages.view().tabs[1].cover.as_deref(),
            Some("file:///cache/book")
        );
        assert_eq!(pages.route(&id).cloned(), route);
        assert!(pages.view().bubbles.is_empty());
    }

    #[test]
    fn stale_events_and_pinned_home_do_not_mutate_revision() {
        let rt = VenireStateRuntime::buffered();
        let send = |e| rt.dispatch(VenireEvent::RossiPages(e));
        let rev = send(open("x", "Rank")).unwrap();
        let id = rt.view().data.rossi_pages.active.unwrap();
        assert!(send(Close { id: "home".into() }).is_err());
        assert!(send(Dock { id: id.clone() }).is_err());
        assert_eq!(send(Select { id: id.clone() }), Ok(rev));
        send(Detach { id: id.clone() }).unwrap();
        send(Reconcile {
            enabled: vec!["y".into()],
        })
        .unwrap();
        let before = rt.view();
        assert!(
            send(Cover {
                id,
                url: "late".into()
            })
            .is_err()
        );
        assert_eq!(rt.view(), before);
        assert_eq!(before.data.rossi_pages, PagesView::default());
    }

    #[test]
    fn every_home_activation_allocates_before_any_content_arrives() {
        let mut pages = Pages::default();
        let mut ids = HashSet::new();
        for route in [
            Destination::Shortcut {
                action: serde_json::json!({"type":"openComicList"}),
            },
            Destination::Shortcut {
                action: serde_json::json!({"type":"openComicList"}),
            },
            Destination::Shortcut {
                action: serde_json::json!({"type":"openCloudFavorite"}),
            },
            Destination::Shortcut {
                action: serde_json::json!({"type":"openPluginFunction"}),
            },
            Destination::Search {
                keyword: String::new(),
                extern_args: Value::Null,
            },
            Destination::Settings,
            Destination::Comic {
                comic_id: "42".into(),
                extern_args: Value::Null,
                cover: Value::Null,
            },
        ] {
            pages.apply(Home);
            assert!(pages.apply(Open {
                plugin_id: "a".into(),
                title: "A".into(),
                route: route.clone()
            }));
            let view = pages.view();
            let id = view.active.unwrap();
            assert_eq!(pages.route(&id), Some(&route));
            assert!(ids.insert(id));
            assert_eq!(view.tabs.len(), ids.len());
            assert!(view.bubbles.is_empty());
        }
        let id = pages.view().active.unwrap();
        pages.apply(Detach { id: id.clone() });
        assert!(pages.apply(Back));
        assert_eq!(pages.view().floating, None);
        assert!(pages.route(&id).is_some());
        pages.apply(Dock { id: id.clone() });
        assert!(pages.apply(Back));
        assert!(pages.route(&id).is_none());
        assert_eq!(pages.view().active, None);
        assert!(!pages.apply(Back));
    }

    #[test]
    fn web_entries_and_updated_search_keep_the_correct_route() {
        let mut pages = Pages::default();
        for (url, valid) in [
            ("file:///tmp/local", false),
            ("javascript:1", false),
            ("https://example.org/path", true),
        ] {
            assert_eq!(
                pages.apply(Open {
                    plugin_id: "x".into(),
                    title: "web".into(),
                    route: Destination::Web { url: url.into() }
                }),
                valid
            );
        }
        pages.apply(Open {
            plugin_id: "x".into(),
            title: "search".into(),
            route: Destination::Search {
                keyword: "".into(),
                extern_args: serde_json::json!({"topic":"a"}),
            },
        });
        let id = pages.view().active.unwrap();
        assert!(pages.apply(Rename {
            id: id.clone(),
            title: "new".into()
        }));
        assert_eq!(
            pages.route(&id),
            Some(&Destination::Search {
                keyword: "new".into(),
                extern_args: Value::Null
            })
        );
    }

    #[test]
    fn many_pages_only_mount_a_bounded_working_set() {
        let mut pages = Pages::default();
        for n in 0..128 {
            pages.apply(open("x", &n.to_string()));
        }
        let id = pages.view().tabs[0].id.clone();
        assert!(!pages.view().mounted.contains(&id));
        pages.apply(Select { id: id.clone() });
        assert!(pages.view().mounted.contains(&id));
        assert_eq!(pages.view().mounted.len(), LIVE_LIMIT);
        assert_eq!(pages.view().tabs.len(), 128);
    }
}
