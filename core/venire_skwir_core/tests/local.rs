use std::ffi::{OsStr, OsString};
use std::fs;
use std::io::{ErrorKind, Read};
use std::os::unix::{ffi::OsStringExt, fs::symlink};
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;
use venire_skwir_core::{CancelToken, Dir, EntryKind, Location, Priority, Scheduler, Watch};

struct Root(PathBuf);
impl Root {
    fn new() -> Self {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let path = std::env::temp_dir().join(format!(
            "skwir-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir(&path).unwrap();
        Self(path)
    }

    fn open(&self) -> Dir {
        Dir::at(&Location::from_path(&self.0)).unwrap()
    }
}

impl Drop for Root {
    fn drop(&mut self) {
        fs::remove_dir_all(&self.0).unwrap();
    }
}

#[test]
fn hard_links_are_distinct_and_an_ancestor_rename_preserves_identity() {
    let root = Root::new();
    let parent = root.0.join("folder");
    fs::create_dir(&parent).unwrap();
    fs::write(parent.join("a"), b"comic").unwrap();
    fs::hard_link(parent.join("a"), parent.join("b")).unwrap();
    let dir = Dir::open(&parent).unwrap();
    let token = CancelToken::new();
    let entries = dir.list(&token).unwrap();
    assert_eq!(entries.len(), 2);
    assert_ne!(entries[0].id(), entries[1].id());
    assert_eq!(entries[0].id().file, entries[1].id().file);
    let moved = root.0.join("moved");
    fs::rename(&parent, &moved).unwrap();
    let fresh = Dir::open(&moved).unwrap().list(&token).unwrap();
    for old in entries {
        assert!(
            fresh
                .iter()
                .any(|new| old.id() == new.id() && old.name() == new.name())
        );
        let mut text = String::new();
        dir.open_file(&old)
            .unwrap()
            .read_to_string(&mut text)
            .unwrap();
        assert_eq!(text, "comic");
    }
}

#[test]
fn a_stale_name_or_foreign_directory_cannot_open_a_replacement() {
    let root = Root::new();
    let dir = root.open();
    let target = root.0.join("a");
    fs::write(&target, "old").unwrap();
    let old = dir.list(&CancelToken::new()).unwrap().pop().unwrap();
    fs::rename(&target, root.0.join("other")).unwrap();
    fs::write(&target, "new").unwrap();
    assert_eq!(
        dir.open_file(&old).unwrap_err().kind(),
        ErrorKind::InvalidData
    );
    assert_eq!(
        Root::new().open().metadata(&old).unwrap_err().kind(),
        ErrorKind::InvalidInput
    );
}

#[test]
fn non_unicode_paths_round_trip_in_memory() {
    let root = Root::new();
    let path = root.0.join(OsString::from_vec(vec![0xff, b'a']));
    let location = Location::from_path(&path);
    assert_eq!(location.path().unwrap(), path);
}

#[test]
fn links_are_listed_without_following() {
    let root = Root::new();
    let path = root.0.join("folder");
    let location = Location::from_path(&path);
    let target = root.0.join("outside");
    fs::write(&target, b"unread").unwrap();
    fs::create_dir(&path).unwrap();
    let link = path.join("link");
    symlink(&target, &link).unwrap();
    let dir = Dir::at(&location).unwrap();
    let entry = dir.list(&CancelToken::new()).unwrap().pop().unwrap();
    assert_eq!(entry.kind(), EntryKind::Symlink);
    assert_eq!(dir.metadata(&entry).unwrap().kind, EntryKind::Symlink);
    assert!(dir.open_file(&entry).is_err());
    let linked_folder = root.0.join("alias");
    symlink(&path, &linked_folder).unwrap();
    assert!(Dir::open(&linked_folder).is_err());
}

#[test]
fn watch_tracks_create_resize_rename_delete_and_coalesces() {
    let root = Root::new();
    let mut watch = Watch::start(root.open(), CancelToken::new()).unwrap();
    let a = root.0.join("a");
    let b = root.0.join("b");
    let mut poll = || watch.poll(Duration::ZERO).unwrap();
    fs::write(&a, b"a").unwrap();
    let mut changes = poll();
    assert!(changes.names.contains(OsStr::new("a")));
    assert!(poll().names.is_empty());
    fs::write(&a, b"longer").unwrap();
    assert!(poll().names.contains(OsStr::new("a")));
    fs::rename(&a, &b).unwrap();
    let renamed = poll();
    assert_eq!(
        renamed.renamed,
        [OsString::from("a"), OsString::from("b")].into()
    );
    changes.merge(renamed);
    fs::remove_file(&b).unwrap();
    let deleted = poll();
    assert!(deleted.names.contains(OsStr::new("b")));
    assert!(deleted.renamed.is_empty());
    changes.merge(deleted);
    assert_eq!(changes.names, changes.renamed);
    assert!(poll().names.is_empty());
}

#[test]
fn cancellation_interrupts_the_wait_and_stops_new_reads() {
    let root = Root::new();
    let token = CancelToken::new();
    let mut watch = Watch::start(root.open(), token.child()).unwrap();
    let (tx, rx) = std::sync::mpsc::channel();
    let worker = std::thread::spawn(move || {
        tx.send(watch.poll(Duration::from_secs(30)).unwrap_err().kind())
            .unwrap();
    });
    token.cancel();
    assert_eq!(
        rx.recv_timeout(Duration::from_secs(2)).unwrap(),
        ErrorKind::Interrupted
    );
    worker.join().unwrap();
    assert_eq!(
        root.open().list(&token).unwrap_err().kind(),
        ErrorKind::Interrupted
    );
}

#[test]
fn bounded_queue_skips_cancelled_reads_and_prioritizes_recent_visible_work() {
    let root = Root::new();
    fs::write(root.0.join("01.png"), b"page").unwrap();
    let mut queue = Scheduler::new(4.try_into().unwrap());
    let cancel = CancelToken::new();
    let (tx, rx) = std::sync::mpsc::channel();
    for (i, priority) in [
        Priority::Background,
        Priority::Visible,
        Priority::Normal,
        Priority::Visible,
    ]
    .into_iter()
    .enumerate()
    {
        let tx = tx.clone();
        let dir = root.open();
        let token = if i == 2 {
            cancel.child()
        } else {
            CancelToken::new()
        };
        queue
            .spawn(priority, token, move |job| {
                let page = dir.list(&job).unwrap().pop().unwrap();
                tx.send((i, page.name().to_owned())).unwrap();
            })
            .unwrap();
    }
    assert_eq!(
        queue
            .spawn(Priority::Normal, CancelToken::new(), |_| {})
            .unwrap_err()
            .kind(),
        ErrorKind::WouldBlock
    );
    cancel.cancel();
    drop(tx);
    while queue.run_next() {}
    let ids = rx
        .into_iter()
        .map(|(i, name)| {
            assert_eq!(name, "01.png");
            i
        })
        .collect::<Vec<_>>();
    assert_eq!(ids, [3, 1, 0]);
}
