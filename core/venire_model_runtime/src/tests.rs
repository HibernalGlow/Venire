use super::*;

fn store() -> (tempfile::TempDir, ModelStore) {
    let tmp = tempfile::tempdir().unwrap();
    let s = ModelStore::open(tmp.path().join("shared/models")).unwrap();
    (tmp, s)
}

#[test]
fn install_list_path_remove() {
    let (_t, s) = store();
    let e = s
        .install(
            "tiny",
            Engine::Gguf,
            "model.gguf",
            &b"abc"[..],
            None,
            vec!["translation".into()],
            Some("ptilo".into()),
        )
        .unwrap();
    assert_eq!(e.file, "gguf/tiny/model.gguf");
    assert_eq!(e.size_bytes, 3);
    assert_eq!(
        e.sha256,
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
    assert_eq!(s.list().unwrap().len(), 1);
    assert!(s.path_of("tiny").unwrap().ends_with("gguf/tiny/model.gguf"));
    // A second store (another Freya app) sees the same manifest.
    let other = ModelStore::open(s.root().to_path_buf()).unwrap();
    assert_eq!(
        other.list().unwrap()[0].installed_by.as_deref(),
        Some("ptilo")
    );
    s.remove("tiny").unwrap();
    assert!(matches!(s.path_of("tiny"), Err(Error::NotInstalled(_))));
}

#[test]
fn checksum_mismatch_leaves_nothing() {
    let (_t, s) = store();
    let r = s.install(
        "bad",
        Engine::Gguf,
        "m.gguf",
        &b"abc"[..],
        Some("00"),
        vec![],
        None,
    );
    assert!(matches!(r, Err(Error::Checksum(_))));
    assert!(s.list().unwrap().is_empty());
    assert!(!s.root().join("gguf/bad/m.gguf").exists());
    assert!(!s.root().join("gguf/bad/m.gguf.part").exists());
}

#[test]
fn rejects_path_traversal_and_relative_root() {
    let (_t, s) = store();
    assert!(
        s.install("../x", Engine::Gguf, "m.gguf", &b""[..], None, vec![], None)
            .is_err()
    );
    assert!(
        s.install("x", Engine::Gguf, "../m", &b""[..], None, vec![], None)
            .is_err()
    );
    assert!(ModelStore::open("relative/models").is_err());
}

#[test]
fn idle_slot_loads_once_switches_and_unloads() {
    let slot = IdleSlot::<u32>::new(Duration::ZERO);
    let mut loads = 0;
    slot.with(
        "a",
        || {
            loads += 1;
            Ok(1)
        },
        |_| (),
    )
    .unwrap();
    slot.with(
        "a",
        || {
            loads += 1;
            Ok(1)
        },
        |_| (),
    )
    .unwrap();
    assert_eq!(loads, 1);
    slot.with(
        "b",
        || {
            loads += 1;
            Ok(2)
        },
        |_| (),
    )
    .unwrap();
    assert_eq!(loads, 2);
    assert_eq!(slot.loaded_key().as_deref(), Some("b"));
    assert!(slot.sweep());
    assert_eq!(slot.loaded_key(), None);
}
