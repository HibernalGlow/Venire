use std::fs;
use std::num::NonZeroUsize;
use std::path::PathBuf;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use venire_skwir_core::{
    Dir, EntryKind, ListingSession, Location, PickerCommand, PickerError, PickerReply,
    PickerRequest,
};
use venire_skwir_panel::{
    AddressBarError, AddressBarState, FocusToken, ListNavKey, PanelAction, PanelError,
    SkwirPanelController, SortOrder, ViewportClip,
};

fn temp_dir(tag: &str) -> PathBuf {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let path = std::env::temp_dir().join(format!("venire_skwir_panel_{tag}_{nanos}"));
    fs::create_dir_all(&path).unwrap();
    path
}

#[test]
fn address_bar_clamps_to_authorized_root_and_rejects_escape() {
    let root = PathBuf::from("/authorized/books");
    let nested = root.join("vol1/ch2");
    let mut bar = AddressBarState::new(&root, &nested);

    let crumbs = bar.breadcrumbs();
    assert_eq!(crumbs.len(), 3);
    assert!(crumbs[0].is_root);
    assert_eq!(crumbs[0].label, "books");
    assert_eq!(crumbs[1].label, "vol1");
    assert_eq!(crumbs[2].label, "ch2");
    assert!(crumbs[2].is_current);

    assert_eq!(bar.navigate_up(), Some(root.join("vol1").as_path()));
    assert_eq!(bar.navigate_up(), Some(root.as_path()));
    assert_eq!(bar.navigate_up(), None);

    bar.begin_edit();
    bar.update_draft("/authorized/other");
    assert!(matches!(
        bar.commit_edit(),
        Err(AddressBarError::OutsideAuthorizedRoot { .. })
    ));

    bar.update_draft("../escape");
    assert!(matches!(
        bar.commit_edit(),
        Err(AddressBarError::OutsideAuthorizedRoot { .. })
    ));

    bar.update_draft("vol1");
    assert_eq!(bar.commit_edit().unwrap(), root.join("vol1"));
    assert!(!bar.is_editing());
}

#[test]
fn virtualized_list_hydrates_only_visible_window_and_uses_natural_sort() {
    let root = temp_dir("virtual");
    fs::create_dir(root.join("folder_a")).unwrap();
    for i in [1, 2, 10, 3, 11, 4, 5, 6, 7, 8, 9, 12] {
        fs::write(root.join(format!("page{i}.png")), vec![0u8; i]).unwrap();
    }

    let loc = Location::from_path(&root);
    let dir = Dir::open(&root).unwrap();
    let mut listing = ListingSession::new(loc, 1);
    listing
        .load_incremental(&dir, NonZeroUsize::new(4).unwrap(), |_| true)
        .unwrap();

    // Small clipped viewport: height 96px, row 32px => 3 visible rows (+2 overscan = 5 max)
    let viewport = ViewportClip::new(400, 96, 32);
    let mut panel = SkwirPanelController::mount(
        1,
        FocusToken(42),
        &root,
        &root,
        viewport,
        PickerRequest::single_file(["png"]),
        listing.entries().to_vec(),
    );

    let rows = panel.list().rows();
    assert_eq!(rows[0].kind, EntryKind::Directory);
    assert_eq!(rows[0].display_name, "folder_a");
    assert_eq!(rows[1].display_name, "page1.png");
    assert_eq!(rows[2].display_name, "page2.png");
    assert_eq!(rows[3].display_name, "page3.png");
    assert_eq!(rows[10].display_name, "page10.png");

    let range = panel.list().visible_range();
    assert_eq!(range, 0..5);
    let report = listing
        .hydrate_visible(&dir, range.clone(), Duration::from_secs(2))
        .unwrap();
    assert_eq!(report.hydrated, 5);
    assert!(!report.timed_out);

    // Reverse sort flips file order while keeping directories first
    panel.set_sort_order(1, SortOrder::NaturalDesc).unwrap();
    let desc_rows = panel.list().rows();
    assert_eq!(desc_rows[0].display_name, "folder_a");
    assert_eq!(desc_rows[1].display_name, "page12.png");

    let _ = fs::remove_dir_all(&root);
}

#[test]
fn escape_priority_closes_preview_then_address_edit_then_cancels_and_restores_focus() {
    let root = temp_dir("escape");
    fs::write(root.join("01.png"), b"img1").unwrap();
    fs::write(root.join("02.png"), b"img2").unwrap();

    let dir = Dir::open(&root).unwrap();
    let entries = dir.list(&Default::default()).unwrap();

    let host_focus = FocusToken(777);
    let mut panel = SkwirPanelController::mount(
        1,
        host_focus,
        &root,
        &root,
        ViewportClip::new(640, 320, 32),
        PickerRequest::single_file(["png"]),
        entries,
    );

    // Open preview and start address bar edit
    assert!(matches!(
        panel.toggle_preview(1).unwrap(),
        PanelAction::PreviewChanged(Some(_))
    ));
    panel.begin_address_edit(1).unwrap();

    // 1st Escape: closes preview only
    assert_eq!(
        panel.handle_escape(1).unwrap(),
        PanelAction::PreviewChanged(None)
    );
    assert!(panel.address_bar().is_editing());
    assert!(!panel.is_released());

    // 2nd Escape: cancels address edit only
    assert_eq!(
        panel.handle_escape(1).unwrap(),
        PanelAction::AddressEditCancelled
    );
    assert!(!panel.address_bar().is_editing());
    assert!(!panel.is_released());

    // 3rd Escape: cancels picker once and returns host focus token
    assert_eq!(
        panel.handle_escape(1).unwrap(),
        PanelAction::Settled {
            generation: 1,
            reply: PickerReply::Cancelled,
            restore_focus: host_focus,
        }
    );
    assert!(panel.is_released());
    assert!(!panel.is_focused());

    // Post-release input rejected
    assert_eq!(
        panel.handle_escape(1),
        Err(PanelError::Released)
    );

    let _ = fs::remove_dir_all(&root);
}

#[test]
fn keyboard_confirm_blocks_hidden_write_shortcuts_and_supports_20_remounts() {
    let root = temp_dir("remount");
    fs::write(root.join("01.png"), b"a").unwrap();
    fs::write(root.join("02.png"), b"b").unwrap();

    let dir = Dir::open(&root).unwrap();
    let entries = dir.list(&Default::default()).unwrap();

    for cycle in 1..=20u64 {
        let focus = FocusToken(1000 + cycle);
        let mut panel = SkwirPanelController::mount(
            cycle,
            focus,
            &root,
            &root,
            ViewportClip::new(500, 200, 32),
            PickerRequest::single_file(["png"]),
            entries.clone(),
        );

        // Stale generation is rejected
        assert_eq!(
            panel.navigate_key(cycle - 1, ListNavKey::Down),
            Err(PanelError::StaleGeneration {
                expected: cycle,
                actual: cycle - 1,
            })
        );

        // Hidden write shortcuts cannot bypass readonly admission
        assert_eq!(
            panel.dispatch_shortcut(cycle, "cmd+backspace"),
            Err(PanelError::Picker(PickerError::CommandNotAllowed(
                PickerCommand::Delete
            )))
        );
        assert_eq!(
            panel.dispatch_shortcut(cycle, "f2"),
            Err(PanelError::Picker(PickerError::CommandNotAllowed(
                PickerCommand::Rename
            )))
        );

        // Unfocused panel rejects keyboard interaction until refocused
        panel.set_focus(false);
        assert_eq!(
            panel.navigate_key(cycle, ListNavKey::Down),
            Err(PanelError::Unfocused)
        );
        panel.set_focus(true);

        panel.navigate_key(cycle, ListNavKey::Down).unwrap();
        let action = panel.dispatch_shortcut(cycle, "enter").unwrap();
        match action {
            PanelAction::Settled {
                generation,
                reply: PickerReply::Confirmed(items),
                restore_focus,
            } => {
                assert_eq!(generation, cycle);
                assert_eq!(restore_focus, focus);
                assert_eq!(items.len(), 1);
                assert_eq!(items[0].display_name, "02.png");
            }
            other => panic!("unexpected action: {other:?}"),
        }
        assert!(panel.is_released());
    }

    let _ = fs::remove_dir_all(&root);
}
