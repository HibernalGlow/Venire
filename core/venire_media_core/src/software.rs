// libmpv render.h. One worker owns the context, client handle and all calls.
// Only immutable BGRA buffers leave this module. Never send pixels through JS.
use super::*;
use std::ffi::c_void;

#[repr(C)]
struct Param(i32, *mut c_void);
const END: Param = Param(0, ptr::null_mut());
#[repr(C)]
struct Event {
    id: i32,
    error: i32,
    userdata: u64,
    data: *mut c_void,
}

type Context = *mut c_void;
type Create = unsafe extern "C" fn(*mut Context, *mut MpvHandle, *mut Param) -> i32;
type Update = unsafe extern "C" fn(Context) -> u64;
type Render = unsafe extern "C" fn(Context, *mut Param) -> i32;
type Free = unsafe extern "C" fn(Context);
type Get = unsafe extern "C" fn(*mut MpvHandle, *const c_char, i32, *mut c_void) -> i32;
type Wait = unsafe extern "C" fn(*mut MpvHandle, f64) -> *const Event;

pub struct SoftwarePlayer {
    client: LiveMpvDriver,
    context: Context,
    update: Update,
    render: Render,
    free: Free,
    get: Get,
    wait: Wait,
}

impl SoftwarePlayer {
    pub fn new() -> Result<Self, String> {
        let client = LiveMpvDriver::open_default()?;
        macro_rules! sym {
            ($name:expr, $ty:ty) => {{
                // The loader keeps libmpv open for the lifetime of the process.
                let addr = unsafe { libc::dlsym(client.lib._dl_handle, $name.as_ptr()) };
                if addr.is_null() {
                    return Err(format!("Missing {:?}", $name));
                }
                unsafe { std::mem::transmute::<*mut c_void, $ty>(addr) }
            }};
        }
        let create = sym!(c"mpv_render_context_create", Create);
        let update = sym!(c"mpv_render_context_update", Update);
        let render = sym!(c"mpv_render_context_render", Render);
        let free = sym!(c"mpv_render_context_free", Free);
        let get = sym!(c"mpv_get_property", Get);
        let wait = sym!(c"mpv_wait_event", Wait);
        let mut context = ptr::null_mut();
        let mut params = [Param(1, c"sw".as_ptr().cast_mut().cast()), END];
        client.lib.check(
            unsafe { create(&mut context, client.handle, params.as_mut_ptr()) },
            "create render context",
        )?;
        Ok(Self {
            client,
            context,
            update,
            render,
            free,
            get,
            wait,
        })
    }

    pub fn op(&mut self, op: MpvOp) -> Result<(), String> {
        self.client.apply_op(&op)
    }
    pub fn set(&mut self, name: &str, value: &str) -> Result<(), String> {
        self.op(MpvOp::SetPropertyString {
            name: name.into(),
            value: value.into(),
        })
    }
    pub fn number(&self, name: &CStr) -> Option<f64> {
        let mut value = 0_f64;
        let rc = unsafe {
            (self.get)(
                self.client.handle,
                name.as_ptr(),
                MPV_FORMAT_DOUBLE,
                (&mut value as *mut f64).cast(),
            )
        };
        (rc >= 0 && value.is_finite()).then_some(value)
    }
    pub fn flag(&self, name: &CStr) -> bool {
        let mut value = 0_i32;
        let rc = unsafe {
            (self.get)(
                self.client.handle,
                name.as_ptr(),
                MPV_FORMAT_FLAG,
                (&mut value as *mut i32).cast(),
            )
        };
        rc >= 0 && value != 0
    }
    pub fn poll(&self) -> Result<bool, String> {
        let mut loaded = false;
        loop {
            // Event data belongs to libmpv until the next wait_event.
            let event = unsafe { &*(self.wait)(self.client.handle, 0.) };
            match event.id {
                0 => return Ok(loaded),
                8 => loaded = true,
                7 if !event.data.is_null() => {
                    // mpv_event_end_file begins with reason, error.
                    let reason = event.data.cast::<i32>();
                    if unsafe { *reason } == 4 {
                        self.client
                            .lib
                            .check(unsafe { *reason.add(1) }, "load media")?;
                    }
                }
                _ => {}
            }
        }
    }

    pub fn frame(&mut self) -> Result<Option<(u32, u32, Vec<u8>)>, String> {
        if unsafe { (self.update)(self.context) } & 1 == 0 {
            return Ok(None);
        }
        let w = self.number(c"dwidth").unwrap_or(0.);
        let h = self.number(c"dheight").unwrap_or(0.);
        if w < 1. || h < 1. {
            return Ok(None);
        }
        let scale = (1920. / w.max(h)).min(1.);
        let width = (w * scale).round().max(1.) as u32;
        let height = (h * scale).round().max(1.) as u32;
        let mut size = [width as i32, height as i32];
        let mut stride = width as usize * 4;
        let mut pixels = vec![0u8; stride * height as usize];
        let mut params = [
            Param(17, size.as_mut_ptr().cast()),
            Param(18, c"bgr0".as_ptr().cast_mut().cast()),
            Param(19, (&mut stride as *mut usize).cast()),
            Param(20, pixels.as_mut_ptr().cast()),
            END,
        ];
        self.client.lib.check(
            unsafe { (self.render)(self.context, params.as_mut_ptr()) },
            "render",
        )?;
        for a in pixels[3..].iter_mut().step_by(4) {
            *a = 255;
        }
        Ok(Some((width, height, pixels)))
    }
}

impl Drop for SoftwarePlayer {
    fn drop(&mut self) {
        unsafe { (self.free)(self.context) }
    }
}
