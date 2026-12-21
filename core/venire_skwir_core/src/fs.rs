// Adapted from Skwir v0.10.0, crates/core/src/fs/dir.rs and fs/stat.rs (Apache-2.0).
// Modified for Venire mobile read-only use. See UPSTREAM.md.
use crate::{CancelToken, EntryId, EntryKind, FileId, Location};
use rustix::fd::OwnedFd;
use rustix::fs::{FileType, Mode, OFlags};
use std::ffi::OsString;
use std::io;
use std::path::Path;

fn kind_of(t: FileType) -> EntryKind {
    match t {
        FileType::RegularFile => EntryKind::File,
        FileType::Directory => EntryKind::Directory,
        FileType::Symlink => EntryKind::Symlink,
        FileType::Fifo => EntryKind::Fifo,
        FileType::Socket => EntryKind::Socket,
        FileType::CharacterDevice => EntryKind::CharDevice,
        FileType::BlockDevice => EntryKind::BlockDevice,
        FileType::Unknown => EntryKind::Unknown,
    }
}

pub struct Dir(OwnedFd);
struct Listed {
    name: OsString,
    ino: u64,
    kind: EntryKind,
}
/// The device number a [`FileId`] carries, from a stat's `st_dev`.
#[cfg(unix)]
fn device_number(dev: rustix::fs::Dev) -> u64 {
    #[cfg(target_os = "linux")]
    {
        dev
    }
    #[cfg(not(target_os = "linux"))]
    {
        // Signed on macOS: widened as `MetadataExt::dev` widens it, so
        // both say the same of a file.
        dev as u64
    }
}
impl Dir {
    /// Open an authorized local folder on a worker. NOFOLLOW protects the
    /// last component only. The caller resolves and validates all ancestors.
    ///
    /// # Errors
    /// When it is no folder, or cannot be opened.
    pub fn open(path: &Path) -> io::Result<Self> {
        let fd = rustix::fs::open(
            path,
            OFlags::RDONLY | OFlags::DIRECTORY | OFlags::CLOEXEC | OFlags::NOFOLLOW,
            Mode::empty(),
        )?;
        Ok(Self(fd))
    }
    /// The names the folder holds now, `.` and `..` left out, read as
    /// the iterator is walked. An entry whose kind the folder does not
    /// say (`DT_UNKNOWN`: XFS without `ftype`, some network and FUSE
    /// filesystems) is stat-ed for it, without following a link: else
    /// a folder there would show, sort and open as a file until its
    /// row was drawn.
    ///
    /// # Errors
    /// When the folder cannot be read; each name read may fail too.
    fn read(&self) -> io::Result<impl Iterator<Item = io::Result<Listed>> + use<>> {
        let mut dir = rustix::fs::Dir::read_from(&self.0)?;
        let fd = self.0.try_clone()?;
        Ok(std::iter::from_fn(move || {
            loop {
                let ent = match dir.next()? {
                    Ok(ent) => ent,
                    Err(e) => return Some(Err(e.into())),
                };
                let name = ent.file_name();
                if name == c"." || name == c".." {
                    continue;
                }
                let mut kind = kind_of(ent.file_type());
                if kind == EntryKind::Unknown
                    && let Ok(st) =
                        rustix::fs::statat(&fd, name, rustix::fs::AtFlags::SYMLINK_NOFOLLOW)
                {
                    kind = kind_of(FileType::from_raw_mode(st.st_mode));
                }
                return Some(Ok(Listed {
                    name: std::os::unix::ffi::OsStringExt::from_vec(name.to_bytes().to_vec()),
                    ino: ent.ino(),
                    kind,
                }));
            }
        }))
    }

    /// For a local path that the caller has already resolved and authorized.
    pub fn at(location: &Location) -> io::Result<Self> {
        let path = location.path().ok_or(io::ErrorKind::Unsupported)?;
        Self::open(&path)
    }

    pub fn identity(&self) -> io::Result<FileId> {
        Ok(file_id(&rustix::fs::fstat(&self.0)?))
    }

    /// Entries are provisional until checked with metadata(). Keep names in Rust.
    pub fn list(&self, cancel: &CancelToken) -> io::Result<Vec<Entry>> {
        let mut entries = Vec::new();
        self.list_batched(
            std::num::NonZeroUsize::new(usize::MAX).expect("MAX is non-zero"),
            cancel,
            |mut batch| {
                entries.append(&mut batch);
                true
            },
        )?;
        Ok(entries)
    }

    /// Stream directory entries in bounded incremental batches while walking the OS directory fd.
    /// Stops early if `cancel` is triggered or `on_batch` returns `false`.
    pub fn list_batched(
        &self,
        batch_size: std::num::NonZeroUsize,
        cancel: &CancelToken,
        mut on_batch: impl FnMut(Vec<Entry>) -> bool,
    ) -> io::Result<()> {
        active(cancel)?;
        let folder = self.identity()?;
        let limit = batch_size.get();
        let mut batch = Vec::with_capacity(limit.min(256));
        for item in self.read()? {
            active(cancel)?;
            let Listed { name, ino, kind } = item?;
            let file = FileId::new(folder.dev, ino);
            batch.push(Entry {
                id: EntryId::in_folder(file, folder, &name),
                name,
                kind,
                folder,
            });
            if batch.len() >= limit {
                let emit = std::mem::replace(&mut batch, Vec::with_capacity(limit.min(256)));
                if !on_batch(emit) {
                    return Ok(());
                }
            }
        }
        active(cancel)?;
        if !batch.is_empty() {
            let _ = on_batch(batch);
        }
        Ok(())
    }

    /// Read the link itself, never its destination. Reject a replaced name.
    pub fn metadata(&self, entry: &Entry) -> io::Result<Metadata> {
        if self.identity()? != entry.folder {
            return Err(io::ErrorKind::InvalidInput.into());
        }
        let st = rustix::fs::statat(&self.0, &entry.name, rustix::fs::AtFlags::SYMLINK_NOFOLLOW)?;
        if file_id(&st) != entry.id.file {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "stale entry"));
        }
        Ok(Metadata {
            kind: kind_of(FileType::from_raw_mode(st.st_mode)),
            size: u64::try_from(st.st_size).unwrap_or(0),
            modified: (st.st_mtime, st.st_mtime_nsec),
            changed: (st.st_ctime, st.st_ctime_nsec),
        })
    }

    /// Open only a regular file still matching this listing, relative to its directory.
    pub fn open_file(&self, entry: &Entry) -> io::Result<std::fs::File> {
        if self.metadata(entry)?.kind != EntryKind::File {
            return Err(io::ErrorKind::InvalidInput.into());
        }
        let fd = rustix::fs::openat(
            &self.0,
            &entry.name,
            OFlags::RDONLY | OFlags::CLOEXEC | OFlags::NOFOLLOW | OFlags::NONBLOCK,
            Mode::empty(),
        )?;
        let st = rustix::fs::fstat(&fd)?;
        if file_id(&st) != entry.id.file
            || FileType::from_raw_mode(st.st_mode) != FileType::RegularFile
        {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "stale file"));
        }
        Ok(fd.into())
    }
}

fn file_id(st: &rustix::fs::Stat) -> FileId {
    FileId::new(device_number(st.st_dev), st.st_ino)
}

pub(crate) fn active(cancel: &CancelToken) -> io::Result<()> {
    if cancel.is_cancelled() {
        return Err(io::ErrorKind::Interrupted.into());
    }
    Ok(())
}

#[derive(Clone, Debug)]
pub struct Entry {
    name: OsString,
    folder: FileId,
    id: EntryId,
    kind: EntryKind,
}

impl Entry {
    pub fn name(&self) -> &std::ffi::OsStr {
        &self.name
    }
    pub fn id(&self) -> EntryId {
        self.id
    }
    pub fn kind(&self) -> EntryKind {
        self.kind
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Metadata {
    pub kind: EntryKind,
    pub size: u64,
    pub modified: (i64, i64),
    pub changed: (i64, i64),
}
