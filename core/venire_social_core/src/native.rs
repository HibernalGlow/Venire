//! The only C ABI boundary. No executable lookup or user-provided library paths.
use crate::XTransportError as Error;
use std::ffi::{CStr, c_char};
use std::sync::{
    OnceLock,
    atomic::{AtomicU64, Ordering},
};
use zeroize::Zeroizing;

struct Api {
    begin: unsafe extern "C" fn(u64),
    call: unsafe extern "C" fn(u64, *const c_char, i32) -> *mut c_char,
    cancel: unsafe extern "C" fn(u64),
    free: unsafe extern "C" fn(*mut c_char),
    #[cfg(target_os = "android")]
    _library: libloading::Library,
}

#[cfg(xsh_archive)]
fn load() -> Option<Api> {
    unsafe extern "C" {
        fn VenireXBegin(id: u64);
        fn VenireXCall(id: u64, p: *const c_char, size: i32) -> *mut c_char;
        fn VenireXCancel(id: u64);
        fn VenireXFree(p: *mut c_char);
    }
    Some(Api {
        begin: VenireXBegin,
        call: VenireXCall,
        cancel: VenireXCancel,
        free: VenireXFree,
    })
}

#[cfg(target_os = "android")]
fn load() -> Option<Api> {
    // SAFETY: bundled library in the app linker namespace, kept for process lifetime.
    unsafe {
        let lib = libloading::Library::new("libvenire_xsh.so").ok()?;
        Some(Api {
            begin: *lib.get(b"VenireXBegin").ok()?,
            cancel: *lib.get(b"VenireXCancel").ok()?,
            call: *lib.get(b"VenireXCall").ok()?,
            free: *lib.get(b"VenireXFree").ok()?,
            _library: lib,
        })
    }
}

#[cfg(not(any(xsh_archive, target_os = "android")))]
fn load() -> Option<Api> {
    None
}

fn api() -> Option<&'static Api> {
    static API: OnceLock<Option<Api>> = OnceLock::new();
    API.get_or_init(load).as_ref()
}

pub fn available() -> bool {
    api().is_some()
}

struct Guard(&'static Api, u64);
impl Drop for Guard {
    fn drop(&mut self) {
        // SAFETY: id belongs to this call. Go cancels even if the worker is queued.
        unsafe { (self.0.cancel)(self.1) }
    }
}

pub async fn invoke(raw: Zeroizing<Vec<u8>>) -> Result<Vec<u8>, Error> {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    if raw.is_empty() || raw.len() > 65536 {
        return Err(Error::InvalidArgument);
    }
    let api = api().ok_or(Error::Unavailable)?;
    let id = NEXT.fetch_add(1, Ordering::Relaxed);
    // SAFETY: the guard owns this unique operation until completion or future drop.
    unsafe { (api.begin)(id) };
    let _guard = Guard(api, id);
    tokio::task::spawn_blocking(move || {
        // SAFETY: Go copies input before returning, C.CString output is NUL-terminated
        // and released exactly once by the same library. No pointer escapes this scope.
        unsafe {
            let ptr = (api.call)(id, raw.as_ptr().cast(), raw.len() as i32);
            if ptr.is_null() {
                return Err(Error::Request);
            }
            let result = CStr::from_ptr(ptr).to_bytes().to_vec();
            (api.free)(ptr);
            Ok(result)
        }
    })
    .await
    .map_err(|_| Error::Request)?
}
