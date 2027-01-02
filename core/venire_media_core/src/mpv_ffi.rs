//! Dynamic `dlopen`/`dlsym` `libmpv` 2 C-API loader and `MpvDriver` abstraction.
//!
//! Zero compile-time linking against `libmpv`: builds and runs unit tests cleanly
//! even on hosts without `libmpv`, and degrades gracefully (`available: false`) at runtime.

use std::path::PathBuf;

#[cfg(not(unix))]
use crate::contracts::{MediaBackendCapabilities, MpvProbeResult};
use crate::mpv_commands::MpvOp;

/// Abstract driver boundary so `MediaPlayerSession` works with both `LiveMpvDriver`
/// (real `libmpv.2.dylib`) and `MockMpvDriver` (pure deterministic unit tests).
pub trait MpvDriver: Send {
    fn backend_id(&self) -> &'static str;
    fn apply_op(&mut self, op: &MpvOp) -> Result<(), String>;
    fn bind_wid(&mut self, _wid: i64) -> Result<(), String> {
        Ok(())
    }
    fn close_media(&mut self) -> Result<(), String> {
        self.apply_op(&MpvOp::Command {
            args: vec!["stop".to_string()],
        })
    }
}

/// Deterministic in-memory driver recording every applied `MpvOp` for unit testing.
#[derive(Debug, Default)]
pub struct MockMpvDriver {
    pub ops: Vec<MpvOp>,
    pub bound_wid: Option<i64>,
    pub fail_next: Option<String>,
}

impl MockMpvDriver {
    pub fn new() -> Self {
        Self::default()
    }
}

impl MpvDriver for MockMpvDriver {
    fn backend_id(&self) -> &'static str {
        "rossi.mpv.mock"
    }

    fn apply_op(&mut self, op: &MpvOp) -> Result<(), String> {
        if let Some(err) = self.fail_next.take() {
            return Err(err);
        }
        self.ops.push(op.clone());
        Ok(())
    }

    fn bind_wid(&mut self, wid: i64) -> Result<(), String> {
        self.bound_wid = Some(wid);
        Ok(())
    }
}

/// Standard candidate search order for `libmpv` dynamic library resolution.
pub fn default_libmpv_candidates() -> Vec<PathBuf> {
    let mut out = Vec::new();
    if let Some(env_path) = std::env::var_os("VENIRE_LIBMPV_PATH") {
        out.push(PathBuf::from(env_path));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(contents) = exe.parent().and_then(|p| p.parent()) {
            out.push(contents.join("Frameworks").join("libmpv.2.dylib"));
            out.push(contents.join("Frameworks").join("libmpv.dylib"));
        }
        if let Some(exe_dir) = exe.parent() {
            out.push(exe_dir.join("Frameworks").join("libmpv.2.dylib"));
        }
    }
    #[cfg(target_os = "macos")]
    {
        out.push(PathBuf::from("/opt/homebrew/lib/libmpv.2.dylib"));
        out.push(PathBuf::from("/opt/homebrew/lib/libmpv.dylib"));
        out.push(PathBuf::from("/usr/local/lib/libmpv.2.dylib"));
        out.push(PathBuf::from("/usr/local/lib/libmpv.dylib"));
    }
    #[cfg(target_os = "linux")]
    {
        out.push(PathBuf::from("/usr/lib/libmpv.so.2"));
        out.push(PathBuf::from("/usr/lib/x86_64-linux-gnu/libmpv.so.2"));
        out.push(PathBuf::from("/usr/lib/aarch64-linux-gnu/libmpv.so.2"));
        out.push(PathBuf::from("/usr/local/lib/libmpv.so.2"));
    }
    out
}

pub fn format_mpv_api_version(version: u64) -> String {
    let major = version >> 16;
    let minor = version & 0xFFFF;
    format!("{major}.{minor}")
}

#[cfg(unix)]
mod unix_ffi {
    mod software {
        include!("software.rs");
    }
    pub use software::SoftwarePlayer;
    use std::ffi::{CStr, CString, c_char, c_double, c_int, c_ulong, c_void};
    use std::path::{Path, PathBuf};
    use std::ptr;

    use crate::contracts::{MediaBackendCapabilities, MpvProbeResult};
    use crate::mpv_commands::MpvOp;

    use super::{MpvDriver, default_libmpv_candidates, format_mpv_api_version};

    #[repr(C)]
    pub struct MpvHandle {
        _private: [u8; 0],
    }

    /// Subset of `mpv_format` enum from `<mpv/client.h>`.
    const MPV_FORMAT_STRING: c_int = 1;
    const MPV_FORMAT_FLAG: c_int = 3;
    const MPV_FORMAT_INT64: c_int = 4;
    const MPV_FORMAT_DOUBLE: c_int = 5;
    const MPV_FORMAT_NODE_ARRAY: c_int = 7;

    #[repr(C)]
    struct MpvNodeList {
        num: c_int,
        values: *mut MpvNode,
        keys: *mut *mut c_char,
    }

    #[repr(C)]
    union MpvNodeData {
        string: *const c_char,
        list: *mut MpvNodeList,
        _padding: u64,
    }

    #[repr(C)]
    struct MpvNode {
        u: MpvNodeData,
        format: c_int,
    }

    #[derive(Clone, Copy)]
    pub struct DynamicLibMpv {
        _dl_handle: *mut c_void,
        pub client_api_version: unsafe extern "C" fn() -> c_ulong,
        pub error_string: unsafe extern "C" fn(c_int) -> *const c_char,
        pub create: unsafe extern "C" fn() -> *mut MpvHandle,
        pub initialize: unsafe extern "C" fn(*mut MpvHandle) -> c_int,
        pub terminate_destroy: unsafe extern "C" fn(*mut MpvHandle),
        pub set_option_string:
            unsafe extern "C" fn(*mut MpvHandle, *const c_char, *const c_char) -> c_int,
        pub set_property:
            unsafe extern "C" fn(*mut MpvHandle, *const c_char, c_int, *mut c_void) -> c_int,
        pub set_property_string:
            unsafe extern "C" fn(*mut MpvHandle, *const c_char, *const c_char) -> c_int,
        pub command: unsafe extern "C" fn(*mut MpvHandle, *const *const c_char) -> c_int,
        pub wakeup: unsafe extern "C" fn(*mut MpvHandle),
    }

    unsafe impl Send for DynamicLibMpv {}
    unsafe impl Sync for DynamicLibMpv {}

    impl DynamicLibMpv {
        pub fn load_from_path(path: &Path) -> Result<Self, String> {
            let cpath = CString::new(path.to_string_lossy().as_bytes())
                .map_err(|e| format!("invalid path {}: {e}", path.display()))?;
            let handle = unsafe { libc::dlopen(cpath.as_ptr(), libc::RTLD_NOW | libc::RTLD_LOCAL) };
            if handle.is_null() {
                let err_ptr = unsafe { libc::dlerror() };
                let msg = if err_ptr.is_null() {
                    "dlopen returned null".to_string()
                } else {
                    unsafe { CStr::from_ptr(err_ptr) }
                        .to_string_lossy()
                        .into_owned()
                };
                return Err(format!("dlopen {}: {msg}", path.display()));
            }

            let load_sym = |name: &str| -> Result<*mut c_void, String> {
                let cname = CString::new(name).map_err(|e| e.to_string())?;
                let sym = unsafe { libc::dlsym(handle, cname.as_ptr()) };
                if sym.is_null() {
                    return Err(format!("missing libmpv symbol `{name}`"));
                }
                Ok(sym)
            };

            Ok(Self {
                _dl_handle: handle,
                client_api_version: unsafe {
                    std::mem::transmute(load_sym("mpv_client_api_version")?)
                },
                error_string: unsafe { std::mem::transmute(load_sym("mpv_error_string")?) },
                create: unsafe { std::mem::transmute(load_sym("mpv_create")?) },
                initialize: unsafe { std::mem::transmute(load_sym("mpv_initialize")?) },
                terminate_destroy: unsafe {
                    std::mem::transmute(load_sym("mpv_terminate_destroy")?)
                },
                set_option_string: unsafe {
                    std::mem::transmute(load_sym("mpv_set_option_string")?)
                },
                set_property: unsafe { std::mem::transmute(load_sym("mpv_set_property")?) },
                set_property_string: unsafe {
                    std::mem::transmute(load_sym("mpv_set_property_string")?)
                },
                command: unsafe { std::mem::transmute(load_sym("mpv_command")?) },
                wakeup: unsafe { std::mem::transmute(load_sym("mpv_wakeup")?) },
            })
        }

        pub fn api_version(&self) -> u64 {
            unsafe { (self.client_api_version)() as u64 }
        }

        fn check(&self, code: c_int, context: &str) -> Result<(), String> {
            if code >= 0 {
                return Ok(());
            }
            let ptr = unsafe { (self.error_string)(code) };
            let detail = if ptr.is_null() {
                format!("error code {code}")
            } else {
                unsafe { CStr::from_ptr(ptr) }
                    .to_string_lossy()
                    .into_owned()
            };
            Err(format!("libmpv {context} failed ({code}): {detail}"))
        }
    }

    pub fn probe_libmpv(custom_paths: Option<&[PathBuf]>) -> MpvProbeResult {
        let candidates: Vec<PathBuf> = match custom_paths {
            Some(paths) => paths.to_vec(),
            None => default_libmpv_candidates(),
        };
        let mut last_error: Option<String> = None;

        for candidate in candidates {
            if !candidate.is_file() {
                continue;
            }
            match DynamicLibMpv::load_from_path(&candidate) {
                Ok(lib) => {
                    let api_version = lib.api_version();
                    return MpvProbeResult {
                        available: true,
                        dylib_path: Some(candidate.to_string_lossy().into_owned()),
                        api_version: Some(api_version),
                        api_version_string: Some(format_mpv_api_version(api_version)),
                        capabilities: MediaBackendCapabilities::LIBMPV_DEFAULT,
                        error: None,
                    };
                }
                Err(err) => {
                    last_error = Some(err);
                }
            }
        }

        MpvProbeResult {
            available: false,
            dylib_path: None,
            api_version: None,
            api_version_string: None,
            capabilities: MediaBackendCapabilities::L1_MINIMAL,
            error: Some(
                last_error.unwrap_or_else(|| "libmpv dynamic library not found".to_string()),
            ),
        }
    }

    pub struct LiveMpvDriver {
        lib: DynamicLibMpv,
        handle: *mut MpvHandle,
    }

    unsafe impl Send for LiveMpvDriver {}

    impl LiveMpvDriver {
        pub fn open_default() -> Result<Self, String> {
            static LIB: std::sync::OnceLock<DynamicLibMpv> = std::sync::OnceLock::new();
            let lib = if let Some(lib) = LIB.get() {
                *lib
            } else {
                let probe = probe_libmpv(None);
                let path = probe.dylib_path.ok_or_else(|| {
                    probe
                        .error
                        .unwrap_or_else(|| "libmpv unavailable".to_string())
                })?;
                let lib = DynamicLibMpv::load_from_path(Path::new(&path))?;
                *LIB.get_or_init(|| lib)
            };
            let handle = unsafe { (lib.create)() };
            if handle.is_null() {
                return Err("mpv_create returned null".to_string());
            }
            // Safe headless/embedded defaults before initialize.
            let _ = Self::set_opt_raw(&lib, handle, "terminal", "no");
            let _ = Self::set_opt_raw(&lib, handle, "input-default-bindings", "no");
            let _ = Self::set_opt_raw(&lib, handle, "input-vo-keyboard", "no");
            let _ = Self::set_opt_raw(&lib, handle, "osc", "no");
            let _ = Self::set_opt_raw(&lib, handle, "vo", "libmpv");

            let rc = unsafe { (lib.initialize)(handle) };
            if let Err(err) = lib.check(rc, "mpv_initialize") {
                unsafe { (lib.terminate_destroy)(handle) };
                return Err(err);
            }
            Ok(Self { lib, handle })
        }

        fn set_opt_raw(
            lib: &DynamicLibMpv,
            handle: *mut MpvHandle,
            name: &str,
            val: &str,
        ) -> Result<(), String> {
            let cname = CString::new(name).map_err(|e| e.to_string())?;
            let cval = CString::new(val).map_err(|e| e.to_string())?;
            let rc = unsafe { (lib.set_option_string)(handle, cname.as_ptr(), cval.as_ptr()) };
            lib.check(rc, &format!("set_option_string({name})"))
        }
    }

    impl MpvDriver for LiveMpvDriver {
        fn backend_id(&self) -> &'static str {
            "rossi.mpv"
        }

        fn apply_op(&mut self, op: &MpvOp) -> Result<(), String> {
            match op {
                MpvOp::SetOptionString { name, value } => {
                    Self::set_opt_raw(&self.lib, self.handle, name, value)
                }
                MpvOp::SetPropertyString { name, value } => {
                    let cname = CString::new(name.as_str()).map_err(|e| e.to_string())?;
                    let cval = CString::new(value.as_str()).map_err(|e| e.to_string())?;
                    let rc = unsafe {
                        (self.lib.set_property_string)(self.handle, cname.as_ptr(), cval.as_ptr())
                    };
                    self.lib.check(rc, &format!("set_property_string({name})"))
                }
                MpvOp::SetPropertyStringList { name, values } => {
                    let cname = CString::new(name.as_str()).map_err(|e| e.to_string())?;
                    let cvalues: Vec<CString> = values
                        .iter()
                        .map(|v| CString::new(v.as_str()).map_err(|e| e.to_string()))
                        .collect::<Result<Vec<_>, _>>()?;
                    let mut nodes: Vec<MpvNode> = cvalues
                        .iter()
                        .map(|s| MpvNode {
                            u: MpvNodeData {
                                string: s.as_ptr(),
                            },
                            format: MPV_FORMAT_STRING,
                        })
                        .collect();
                    let mut list = MpvNodeList {
                        num: nodes.len() as c_int,
                        values: if nodes.is_empty() {
                            ptr::null_mut()
                        } else {
                            nodes.as_mut_ptr()
                        },
                        keys: ptr::null_mut(),
                    };
                    let mut root = MpvNode {
                        u: MpvNodeData { list: &mut list },
                        format: MPV_FORMAT_NODE_ARRAY,
                    };
                    let rc = unsafe {
                        (self.lib.set_property)(
                            self.handle,
                            cname.as_ptr(),
                            MPV_FORMAT_NODE_ARRAY,
                            (&mut root as *mut MpvNode).cast(),
                        )
                    };
                    self.lib
                        .check(rc, &format!("set_property_string_list({name})"))
                }
                MpvOp::SetPropertyDouble { name, value } => {
                    let cname = CString::new(name.as_str()).map_err(|e| e.to_string())?;
                    let mut val: c_double = *value;
                    let rc = unsafe {
                        (self.lib.set_property)(
                            self.handle,
                            cname.as_ptr(),
                            MPV_FORMAT_DOUBLE,
                            (&mut val as *mut c_double).cast(),
                        )
                    };
                    self.lib.check(rc, &format!("set_property_double({name})"))
                }
                MpvOp::SetPropertyFlag { name, value } => {
                    let cname = CString::new(name.as_str()).map_err(|e| e.to_string())?;
                    let mut val: c_int = i32::from(*value);
                    let rc = unsafe {
                        (self.lib.set_property)(
                            self.handle,
                            cname.as_ptr(),
                            MPV_FORMAT_FLAG,
                            (&mut val as *mut c_int).cast(),
                        )
                    };
                    self.lib.check(rc, &format!("set_property_flag({name})"))
                }
                MpvOp::Command { args } => {
                    let cstrings: Vec<CString> = args
                        .iter()
                        .map(|a| CString::new(a.as_str()).map_err(|e| e.to_string()))
                        .collect::<Result<Vec<_>, _>>()?;
                    let mut ptrs: Vec<*const c_char> =
                        cstrings.iter().map(|s| s.as_ptr()).collect();
                    ptrs.push(ptr::null());
                    let rc = unsafe { (self.lib.command)(self.handle, ptrs.as_ptr()) };
                    self.lib.check(rc, &format!("command({:?})", args.first()))
                }
            }
        }

        fn bind_wid(&mut self, wid: i64) -> Result<(), String> {
            let cname = CString::new("wid").map_err(|e| e.to_string())?;
            let mut val: i64 = wid;
            let rc = unsafe {
                (self.lib.set_property)(
                    self.handle,
                    cname.as_ptr(),
                    MPV_FORMAT_INT64,
                    (&mut val as *mut i64).cast(),
                )
            };
            self.lib.check(rc, "set_property(wid)")
        }
    }

    impl Drop for LiveMpvDriver {
        fn drop(&mut self) {
            if !self.handle.is_null() {
                unsafe {
                    (self.lib.wakeup)(self.handle);
                    (self.lib.terminate_destroy)(self.handle);
                }
                self.handle = ptr::null_mut();
            }
        }
    }
}

#[cfg(unix)]
pub use unix_ffi::{DynamicLibMpv, LiveMpvDriver, SoftwarePlayer, probe_libmpv};

#[cfg(not(unix))]
pub fn probe_libmpv(_custom_paths: Option<&[PathBuf]>) -> MpvProbeResult {
    MpvProbeResult {
        available: false,
        dylib_path: None,
        api_version: None,
        api_version_string: None,
        capabilities: MediaBackendCapabilities::L1_MINIMAL,
        error: Some("dynamic libmpv probe not implemented for this target".to_string()),
    }
}
