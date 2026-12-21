// Adapted from Skwir v0.10.0, crates/core/src/entry.rs (Apache-2.0).
// Modified for Venire mobile read-only use. See UPSTREAM.md.
use std::ffi::OsStr;

/// Identity within one local mount session. Never persist across remounts.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct FileId {
    pub dev: u64,
    pub ino: u64,
}
impl FileId {
    pub const fn new(dev: u64, ino: u64) -> FileId {
        FileId { dev, ino }
    }
}

/// An entry: a file under one of its names, where a location lists it.
/// Two names of one file (hard links) are two entries; one name is one
/// entry, however its folder is reached. What belongs to the name is kept
/// by the entry: its row, the selection, the cut, its sidecars (ADR-049).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct EntryId {
    /// The file named.
    pub file: FileId,
    /// Which of its names: a hash of the folder holding the name (that
    /// folder’s own file) and the name. Renaming an ancestor preserves it.
    pub at: u64,
}

impl EntryId {
    /// The entry `name` in the folder `folder` is, of the file `file`.
    pub fn in_folder(file: FileId, folder: FileId, name: &OsStr) -> EntryId {
        EntryId {
            file,
            at: fnv(&[
                &folder.dev.to_le_bytes(),
                &folder.ino.to_le_bytes(),
                name.as_encoded_bytes(),
            ]),
        }
    }
}
/// FNV-1a of `parts`: a name's hash, the same in every process.
fn fnv(parts: &[&[u8]]) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for &b in parts.iter().flat_map(|p| p.iter()) {
        h = (h ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3);
    }
    h
}

/// Kind as reported by the directory listing (`d_type`), before any stat.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum EntryKind {
    File,
    Directory,
    Symlink,
    /// A named pipe: opening it to read waits for a writer.
    Fifo,
    Socket,
    CharDevice,
    BlockDevice,
    /// The filesystem did not report a type; a stat will resolve it.
    Unknown,
}
