// Adapted from Skwir v0.10.0, crates/core/src/fs/watch.rs (Apache-2.0).
// Modified for Venire mobile read-only use. See UPSTREAM.md.
use crate::{CancelToken, Dir, FileId, Metadata, fs::active};
use std::collections::{HashMap, HashSet};
use std::ffi::OsString;
use std::io;
use std::time::Duration;

/// A coalesced change: the names in the watched directory that were touched.
#[derive(Default, Debug)]
pub struct Changes {
    pub names: HashSet<OsString>,
    pub renamed: HashSet<OsString>,
}

impl Changes {
    /// What `later` says added to this: changes not applied yet, taken as
    /// one.
    pub fn merge(&mut self, later: Changes) {
        self.names.extend(later.names);
        self.renamed.extend(later.renamed);
    }
}

type Snapshot = HashMap<OsString, (FileId, Metadata)>;

/// A non-recursive, pull-driven watcher for one authorized local directory.
/// Call on a worker when visible. No hidden threads or unbounded event queue.
pub struct Watch {
    dir: Dir,
    previous: Snapshot,
    cancel: CancelToken,
}

fn snapshot(dir: &Dir, cancel: &CancelToken) -> io::Result<Snapshot> {
    let mut files = HashMap::new();
    for entry in dir.list(cancel)? {
        active(cancel)?;
        let metadata = dir.metadata(&entry)?;
        files.insert(entry.name().to_owned(), (entry.id().file, metadata));
    }
    active(cancel)?;
    Ok(files)
}

impl Watch {
    pub fn start(dir: Dir, cancel: CancelToken) -> io::Result<Self> {
        let previous = snapshot(&dir, &cancel)?;
        Ok(Self {
            dir,
            previous,
            cancel,
        })
    }

    /// Wait at most one interval before sampling. Cancellation wakes the wait.
    /// An error leaves the previous complete snapshot intact for a later retry.
    pub fn poll(&mut self, interval: Duration) -> io::Result<Changes> {
        if !interval.is_zero() {
            let signal = self.cancel.subscribe();
            let _ = signal.receiver().recv_timeout(interval);
        }
        let now = snapshot(&self.dir, &self.cancel)?;
        let mut changes = Changes::default();
        let mut lost = HashMap::<FileId, Vec<&OsString>>::new();
        for (name, old) in &self.previous {
            if now.get(name) != Some(old) {
                changes.names.insert(name.clone());
                if now.get(name).map(|v| v.0) != Some(old.0) {
                    lost.entry(old.0).or_default().push(name);
                }
            }
        }
        for (name, (file, _)) in &now {
            if self.previous.get(name).map(|v| v.0) == Some(*file) {
                continue;
            }
            changes.names.insert(name.clone());
            // Hints only. Hard links mean that a bijection is not guaranteed.
            if let Some(old) = lost.get(file) {
                changes.renamed.extend(old.iter().copied().cloned());
                changes.renamed.insert(name.clone());
            }
        }
        active(&self.cancel)?;
        self.previous = now;
        Ok(changes)
    }
}
