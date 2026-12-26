use std::fs::{self, File};
use std::io;
use std::path::Path;

/// Keep the lock independent of the JSON inode replaced by atomic publication.
pub(crate) struct MetadataLock {
    _file: File,
    #[cfg(target_os = "android")]
    _fallback: Option<std::os::unix::net::UnixDatagram>,
}

pub(crate) fn lock_metadata(path: &Path) -> io::Result<MetadataLock> {
    let lock_path = path.with_extension("lock");
    if let Some(parent) = lock_path.parent() {
        fs::create_dir_all(parent)?;
    }
    let file = File::options()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(lock_path)?;
    #[cfg(target_os = "android")]
    let fallback = match file.lock() {
        Ok(()) => None,
        Err(err) if unsupported_lock(&err) => Some(android_lock(&file)?),
        Err(err) => return Err(err),
    };
    #[cfg(not(target_os = "android"))]
    file.lock()?;
    Ok(MetadataLock {
        _file: file,
        #[cfg(target_os = "android")]
        _fallback: fallback,
    })
}

#[cfg(any(target_os = "android", test))]
fn unsupported_lock(err: &io::Error) -> bool {
    // Android ENOSYS and EOPNOTSUPP. Never mask permission or storage errors.
    matches!(err.raw_os_error(), Some(38 | 95)) || err.kind() == io::ErrorKind::Unsupported
}

// Some Android emulated storage mounts reject flock. Binding an abstract Unix
// address provides cross-process exclusion without a stale sentinel on crash.
// No messages are exchanged and no path or user data is exposed in the name.
#[cfg(target_os = "android")]
fn android_lock(file: &File) -> io::Result<std::os::unix::net::UnixDatagram> {
    use std::os::android::net::SocketAddrExt;
    use std::os::unix::fs::MetadataExt;
    use std::os::unix::net::{SocketAddr, UnixDatagram};

    let meta = file.metadata()?;
    let name = format!("freya.download.lock.{}.{}", meta.dev(), meta.ino());
    let addr = SocketAddr::from_abstract_name(name.as_bytes())?;
    bind_with_retry(|| UnixDatagram::bind_addr(&addr))
}

#[cfg(any(target_os = "android", test))]
fn bind_with_retry<T>(mut bind: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    use std::time::{Duration, Instant};
    let start = Instant::now();
    loop {
        match bind() {
            Err(e)
                if e.kind() == io::ErrorKind::AddrInUse
                    && start.elapsed() < Duration::from_secs(5) =>
            {
                std::thread::sleep(Duration::from_millis(5));
            }
            result => return result,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::ErrorKind;

    #[test]
    fn only_unsupported_android_locks_may_use_the_fallback() {
        for code in [38, 95] {
            assert!(unsupported_lock(&io::Error::from_raw_os_error(code)));
        }
        for kind in [
            ErrorKind::PermissionDenied,
            ErrorKind::WouldBlock,
            ErrorKind::Other,
        ] {
            assert!(!unsupported_lock(&io::Error::from(kind)));
        }
    }

    #[test]
    fn retry_only_while_another_writer_owns_the_address() {
        let mut attempts = 0;
        let result = bind_with_retry(|| {
            attempts += 1;
            match attempts {
                1 => Err(io::Error::from(ErrorKind::AddrInUse)),
                2 => Ok(42),
                _ => panic!("retried after success"),
            }
        });
        assert_eq!(result.unwrap(), 42);
        let err = bind_with_retry(|| Err::<(), _>(io::Error::from(ErrorKind::PermissionDenied)));
        assert_eq!(err.unwrap_err().kind(), ErrorKind::PermissionDenied);
    }
}
