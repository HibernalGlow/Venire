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

#[test]
fn checkpoints_follow_page_identity_across_hosts_eviction_and_reader() {
    let mut pages = Pages::default();
    pages.apply(open("a", "Ranking"));
    let id = pages.view().active.unwrap();
    let position = FeedPosition {
        first: 12,
        last: 14,
        y: 2841,
        width: 430,
        height: 8051,
        anchor: None,
    };
    let save = |y| Checkpoint {
        id: id.clone(),
        position: FeedPosition {
            y,
            ..position.clone()
        },
    };
    assert!(pages.apply(save(position.y)));
    assert!(!pages.apply(save(position.y)));
    assert!(!pages.apply(save(9000)));
    pages.apply(ResumeReader);
    assert!(!pages.apply(save(0)));
    pages.apply(Back);
    for _ in 0..LIVE_LIMIT {
        pages.apply(open("a", "Ranking"));
    }
    assert!(!pages.view().mounted.contains(&id));
    assert!(!pages.apply(save(0)));
    assert!(pages.view().tabs[1..].iter().all(|p| p.position.is_none()));
    pages.apply(Select { id: id.clone() });
    pages.apply(Detach { id: id.clone() });
    assert_eq!(pages.view().bubbles[0].position, Some(position.clone()));
    pages.apply(Dock { id: id.clone() });
    assert_eq!(pages.view().tabs[0].position, Some(position.clone()));
    assert!(pages.apply(save(0)));
    pages.apply(Close { id: id.clone() });
    assert!(pages.validate(&save(42)).is_err());
}

#[test]
fn new_search_forgets_the_old_window_and_rejects_an_append() {
    let mut pages = Pages::default();
    pages.apply(Open {
        plugin_id: "a".into(),
        title: "a".into(),
        route: Destination::Search {
            keyword: "a".into(),
            extern_args: Value::Null,
        },
    });
    let id = pages.view().active.unwrap();
    let save = |last| Checkpoint {
        id: id.clone(),
        position: FeedPosition {
            first: 4,
            last,
            y: 500,
            width: 440,
            height: 1500,
            anchor: None,
        },
    };
    assert!(!pages.apply(save(5)));
    assert!(pages.apply(save(4)));
    assert!(pages.apply(Rename {
        id,
        title: "b".into()
    }));
    assert_eq!(pages.view().tabs[0].position, None);
}

#[test]
fn home_scroll_is_separate_from_its_opened_ranking() {
    let mut pages = Pages::default();
    let save = |y| Checkpoint {
        id: "home".into(),
        position: FeedPosition {
            first: 1,
            last: 1,
            y,
            width: 430,
            height: 2000,
            anchor: None,
        },
    };
    assert!(pages.apply(save(700)));
    pages.apply(open("a", "Ranking"));
    assert!(!pages.apply(save(0)));
    assert_eq!(pages.view().tabs[0].position, None);
    pages.apply(Back);
    assert_eq!(pages.view().home_position.unwrap().y, 700);
}

#[test]
fn horizontal_swipes_follow_tab_order_and_leave_detached_bubbles_alone() {
    let mut pages = Pages::default();
    assert!(!pages.apply(CycleTabs { step: 1 }));
    for title in ["ranking", "book", "latest"] {
        pages.apply(open("source", title));
    }
    let tabs = pages.view().tabs;
    let select = |index: usize| tabs[index].id.clone();
    pages.apply(Detach { id: select(1) });
    pages.apply(Home);
    assert!(pages.apply(CycleTabs { step: 1 }));
    assert_eq!(pages.view().active, Some(select(0)));
    assert!(pages.apply(CycleTabs { step: -1 }));
    assert_eq!(pages.view().active, Some(select(2)));
    assert!(pages.apply(CycleTabs { step: 1 }));
    assert_eq!(pages.view().active, Some(select(0)));
    assert_eq!(pages.view().bubbles[0].id, select(1));
    assert!(pages.view().floating.is_none());
    assert!(pages.validate(&CycleTabs { step: 0 }).is_err());
    pages.apply(ResumeReader);
    assert!(pages.apply(CycleTabs { step: -1 }));
    assert!(!pages.view().reader_active);
    assert_eq!(pages.view().active, Some(select(2)));
}

#[test]
fn close_others_is_atomic_keeps_bubbles_and_preserves_reader() {
    let mut pages = Pages::default();
    for title in ["ranking", "book", "latest", "recent"] {
        pages.apply(open("source", title));
    }
    let tabs = pages.view().tabs;
    let id = |i: usize| tabs[i].id.clone();
    pages.apply(Detach { id: id(1) });
    assert!(pages.validate(&CloseOthers { id: "missing".into() }).is_err());

    // Closing others from an inactive docked tab removes only other docked tabs,
    // preserves detached bubbles, and promotes the kept tab to active.
    assert!(pages.apply(CloseOthers { id: id(0) }));
    let view = pages.view();
    assert_eq!(view.tabs.len(), 1);
    assert_eq!(view.tabs[0].id, id(0));
    assert_eq!(view.active, Some(id(0)));
    assert_eq!(view.bubbles.len(), 1);
    assert_eq!(view.bubbles[0].id, id(1));

    // No-op when no other docked tabs exist.
    assert!(!pages.apply(CloseOthers { id: id(0) }));

    // When a second docked tab is opened while Reader is active, closing others
    // keeps Reader active and leaves only the kept docked tab.
    pages.apply(open("source", "search"));
    let second = pages.view().tabs[1].id.clone();
    pages.apply(ResumeReader);
    assert!(pages.apply(CloseOthers { id: second.clone() }));
    let after = pages.view();
    assert!(after.reader_active);
    assert_eq!(after.tabs.len(), 1);
    assert_eq!(after.tabs[0].id, second);
    assert_eq!(after.bubbles.len(), 1);
}
