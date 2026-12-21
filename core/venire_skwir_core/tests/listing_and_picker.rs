// Integration tests for Task 3.2 (incremental listing, visible hydration, event coalescing,
// timeout, volume-offline, stale replacement, closed-list guard) and Task 3.4 (windowless picker
// session: single/dir/multi-image order, illegal types, cancel race, shortcut admission gate).
use std::fs;
use std::io;
use std::num::NonZeroUsize;
use std::path::PathBuf;
use std::time::Duration;

use venire_skwir_core::{
    CancelToken, Changes, Dir, EntryKind, ListingError, ListingSession, Location, PickerCommand,
    PickerError, PickerReply, PickerRequest, PickerSession, Watch,
};

struct TempDir(PathBuf);

impl TempDir {
    fn new(tag: &str) -> Self {
        let dir = std::env::temp_dir().join(format!(
            "venire_skwir_32_34_{tag}_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        Self(dir)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

// =========================================================================
// Task 3.2 tests
// =========================================================================

#[test]
fn task32_incremental_batches_and_visible_hydration_only_stats_visible_slice() {
    let tmp = TempDir::new("incremental");
    for i in 0..7 {
        fs::write(tmp.0.join(format!("page_{i:02}.png")), format!("img-{i}")).unwrap();
    }

    let loc = Location::from_path(&tmp.0);
    let dir = Dir::at(&loc).unwrap();
    let mut session = ListingSession::new(loc, 1);

    let mut batch_sizes = Vec::new();
    let total = session
        .load_incremental(&dir, NonZeroUsize::new(3).unwrap(), |batch| {
            batch_sizes.push(batch.len());
            true
        })
        .unwrap();

    assert_eq!(total, 7);
    assert_eq!(batch_sizes, vec![3, 3, 1]);
    assert_eq!(session.entries().len(), 7);

    // Hydrate only visible range 1..4 (3 items)
    let report = session
        .hydrate_visible(&dir, 1..4, Duration::from_secs(2))
        .unwrap();
    assert_eq!(report.hydrated, 3);
    assert_eq!(report.already_hydrated, 0);
    assert_eq!(report.stale_removed, 0);
    assert!(!report.timed_out);

    assert!(session.metadata_of(session.entries()[0].id()).is_none());
    assert!(session.metadata_of(session.entries()[1].id()).is_some());
    assert!(session.metadata_of(session.entries()[3].id()).is_some());
    assert!(session.metadata_of(session.entries()[4].id()).is_none());

    // Zero timeout triggers clean timed_out without losing prior hydrated metadata
    let timed = session
        .hydrate_visible(&dir, 4..7, Duration::ZERO)
        .unwrap();
    assert!(timed.timed_out);
    assert!(session.metadata_of(session.entries()[1].id()).is_some());
}

#[test]
fn task32_event_backlog_coalescing_rename_and_same_name_replacement() {
    let tmp = TempDir::new("coalesce");
    fs::write(tmp.0.join("01.png"), b"v1").unwrap();
    fs::write(tmp.0.join("02.png"), b"v2").unwrap();

    let loc = Location::from_path(&tmp.0);
    let dir = Dir::at(&loc).unwrap();
    let mut session = ListingSession::new(loc.clone(), 1);
    session
        .load_incremental(&dir, NonZeroUsize::new(4).unwrap(), |_| true)
        .unwrap();

    // Watch coalescing across rename + create backlog
    let mut watch = Watch::start(Dir::at(&loc).unwrap(), CancelToken::new()).unwrap();
    fs::rename(tmp.0.join("01.png"), tmp.0.join("01_renamed.png")).unwrap();
    let c1 = watch.poll(Duration::ZERO).unwrap();
    fs::write(tmp.0.join("03.png"), b"v3").unwrap();
    let c2 = watch.poll(Duration::ZERO).unwrap();

    session.enqueue_changes(1, c1).unwrap();
    session.enqueue_changes(1, c2).unwrap();
    assert_eq!(session.backlog_merges(), 2);
    let drained = session.drain_pending_changes();
    assert!(drained.names.contains(std::ffi::OsStr::new("01_renamed.png")));
    assert!(drained.names.contains(std::ffi::OsStr::new("03.png")));
    assert!(drained.renamed.contains(std::ffi::OsStr::new("01_renamed.png")));
    assert_eq!(session.backlog_merges(), 0);

    // Same-name replacement on 02.png (new inode) is detected during hydration and evicted
    fs::write(tmp.0.join("02.tmp"), b"replacement").unwrap();
    fs::rename(tmp.0.join("02.tmp"), tmp.0.join("02.png")).unwrap();
    let idx_02 = session
        .entries()
        .iter()
        .position(|e| e.name() == "02.png")
        .unwrap();
    let id_02 = session.entries()[idx_02].id();
    let report = session
        .hydrate_visible(&dir, idx_02..idx_02 + 1, Duration::from_secs(2))
        .unwrap();
    assert_eq!(report.stale_removed, 1);
    assert!(session.metadata_of(id_02).is_none());
    assert!(session.entries().iter().all(|e| e.id() != id_02));
}

#[test]
fn task32_closed_list_and_stale_generation_reject_late_results_and_volume_offline() {
    let tmp = TempDir::new("closed_guard");
    fs::write(tmp.0.join("a.png"), b"a").unwrap();
    let loc = Location::from_path(&tmp.0);
    let dir = Dir::at(&loc).unwrap();

    let mut session = ListingSession::new(loc.clone(), 1);
    let stale_entries = dir.list(&CancelToken::new()).unwrap();
    let entry_id = stale_entries[0].id();
    let meta = dir.metadata(&stale_entries[0]).unwrap();

    // Reload bumps generation to 2; generation-1 late results must be rejected
    let gen2 = session.reset_for_reload(loc.clone());
    assert_eq!(gen2, 2);
    assert_eq!(
        session.apply_batch(1, stale_entries.clone()),
        Err(ListingError::StaleGeneration {
            expected: 2,
            actual: 1
        })
    );
    assert!(session.entries().is_empty());

    // Close session; even generation-2 late batches, metadata, and changes are rejected
    session.close();
    assert!(session.is_closed());
    assert!(session.cancel_token().is_cancelled());
    assert_eq!(
        session.apply_batch(2, stale_entries),
        Err(ListingError::Closed)
    );
    assert_eq!(
        session.apply_metadata(2, entry_id, meta),
        Err(ListingError::Closed)
    );
    assert_eq!(
        session.enqueue_changes(2, Changes::default()),
        Err(ListingError::Closed)
    );

    // Volume offline / missing mount classification
    let missing_err = Dir::at(&Location::from_path(tmp.0.join("unmounted_vol")))
        .err()
        .unwrap();
    assert!(matches!(
        ListingError::from_io(missing_err),
        ListingError::VolumeOffline { .. }
    ));
    let estale = io::Error::from_raw_os_error(70);
    assert!(matches!(
        ListingError::from_io(estale),
        ListingError::VolumeOffline { .. }
    ));
}

// =========================================================================
// Task 3.4 tests
// =========================================================================

#[test]
fn task34_single_directory_multi_image_order_and_illegal_type_rejection() {
    let tmp = TempDir::new("picker");
    fs::create_dir_all(tmp.0.join("chapter_01")).unwrap();
    fs::write(tmp.0.join("01.png"), b"1").unwrap();
    fs::write(tmp.0.join("02.webp"), b"2").unwrap();
    fs::write(tmp.0.join("03.jpg"), b"3").unwrap();
    fs::write(tmp.0.join("readme.txt"), b"txt").unwrap();
    fs::write(tmp.0.join(".secret.png"), b"hidden").unwrap();

    let dir = Dir::at(&Location::from_path(&tmp.0)).unwrap();
    let entries = dir.list(&CancelToken::new()).unwrap();

    let find_id = |name: &str| {
        entries
            .iter()
            .find(|e| e.name() == name)
            .unwrap()
            .id()
    };

    // 1. SingleFile mode rejects directory and disallowed extension (.txt)
    let mut single = PickerSession::new(PickerRequest::single_file(["png", "webp", "jpg"]), entries.clone());
    assert!(matches!(
        single.select(find_id("chapter_01")),
        Err(PickerError::UnsupportedKind { kind: EntryKind::Directory, .. })
    ));
    assert!(matches!(
        single.select(find_id("readme.txt")),
        Err(PickerError::UnsupportedExtension { extension: Some(ref ext), .. }) if ext == "txt"
    ));
    single.select(find_id("01.png")).unwrap();
    single.select(find_id("02.webp")).unwrap(); // replaces prior single selection
    assert_eq!(single.selected_ids(), &[find_id("02.webp")]);

    // Filter hides non-matching items & hidden files by default
    single.set_filter("webp").unwrap();
    assert_eq!(single.visible_entries().len(), 1);
    assert_eq!(single.visible_entries()[0].1.name(), "02.webp");

    // 2. SingleDirectory mode accepts directory and rejects regular file
    let mut dir_picker = PickerSession::new(PickerRequest::single_directory(), entries.clone());
    assert!(matches!(
        dir_picker.select(find_id("01.png")),
        Err(PickerError::UnsupportedKind { kind: EntryKind::File, .. })
    ));
    dir_picker.select(find_id("chapter_01")).unwrap();
    let dir_reply = dir_picker.confirm().unwrap();
    match dir_reply {
        PickerReply::Confirmed(items) => {
            assert_eq!(items.len(), 1);
            assert_eq!(items[0].display_name, "chapter_01");
            assert_eq!(items[0].kind, EntryKind::Directory);
        }
        PickerReply::Cancelled => panic!("expected confirmed directory"),
    }

    // 3. MultiImage preserves exact selection order (03 -> 01 -> 02, toggle off 01 => [03, 02])
    let mut multi = PickerSession::new(
        PickerRequest::multi_image(["png", "webp", "jpg"]),
        entries.clone(),
    );
    multi.select(find_id("03.jpg")).unwrap();
    multi.select(find_id("01.png")).unwrap();
    multi.select(find_id("02.webp")).unwrap();
    assert!(!multi.toggle_select(find_id("01.png")).unwrap());
    let reply = multi.confirm().unwrap();
    match reply {
        PickerReply::Confirmed(items) => {
            let names: Vec<&str> = items.iter().map(|i| i.display_name.as_str()).collect();
            assert_eq!(names, vec!["03.jpg", "02.webp"]);
        }
        PickerReply::Cancelled => panic!("expected confirmed multi-image"),
    }
}

#[test]
fn task34_cancel_race_once_only_reply_and_shortcut_cannot_bypass_hidden_commands() {
    let tmp = TempDir::new("picker_negative");
    fs::write(tmp.0.join("01.png"), b"1").unwrap();
    let dir = Dir::at(&Location::from_path(&tmp.0)).unwrap();
    let entries = dir.list(&CancelToken::new()).unwrap();
    let id_01 = entries[0].id();

    let mut req = PickerRequest::single_file(["png"]);
    req.hidden_commands.insert(PickerCommand::ToggleHidden);
    let mut session = PickerSession::new(req, entries.clone());

    // Negative: shortcuts for hidden/disabled commands are rejected
    assert_eq!(
        session.dispatch_shortcut("Cmd+Backspace"),
        Err(PickerError::CommandNotAllowed(PickerCommand::Delete))
    );
    assert_eq!(
        session.dispatch_shortcut("F2"),
        Err(PickerError::CommandNotAllowed(PickerCommand::Rename))
    );
    assert_eq!(
        session.dispatch_shortcut("Cmd+Shift+N"),
        Err(PickerError::CommandNotAllowed(PickerCommand::NewFolder))
    );
    assert_eq!(
        session.dispatch_shortcut("Cmd+Shift+."),
        Err(PickerError::CommandNotAllowed(PickerCommand::ToggleHidden))
    );

    // Negative: confirming with empty selection fails without settling
    assert_eq!(session.confirm(), Err(PickerError::EmptySelection));
    assert!(!session.is_settled());

    // Cancel race #1: confirm wins, subsequent cancel fails with AlreadySettled
    session.select(id_01).unwrap();
    let confirmed = session.dispatch_shortcut("Enter").unwrap().unwrap();
    assert!(matches!(confirmed, PickerReply::Confirmed(_)));
    assert_eq!(session.cancel(), Err(PickerError::AlreadySettled));
    assert_eq!(session.confirm(), Err(PickerError::AlreadySettled));
    assert_eq!(session.select(id_01), Err(PickerError::AlreadySettled));

    // Cancel race #2: cancel wins, subsequent confirm fails with AlreadySettled
    let mut s2 = PickerSession::new(PickerRequest::single_file(["png"]), entries);
    s2.select(id_01).unwrap();
    assert_eq!(
        s2.dispatch_shortcut("Escape").unwrap(),
        Some(PickerReply::Cancelled)
    );
    assert_eq!(s2.confirm(), Err(PickerError::AlreadySettled));
    assert_eq!(s2.cancel(), Err(PickerError::AlreadySettled));
}
