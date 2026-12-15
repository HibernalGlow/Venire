use crate::api::WindowMaterial;
use std::ffi::c_void;
use std::mem::size_of;
use std::sync::OnceLock;
use windows_sys::Win32::Foundation::HWND;
use windows_sys::Win32::Graphics::Dwm::{DwmExtendFrameIntoClientArea, DwmSetWindowAttribute};
use windows_sys::Win32::System::LibraryLoader::{GetModuleHandleW, GetProcAddress};
use windows_sys::Win32::System::SystemInformation::OSVERSIONINFOW;
use windows_sys::Win32::UI::Controls::MARGINS;
use windows_sys::core::BOOL;

const DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1: u32 = 19;
const DWMWA_USE_IMMERSIVE_DARK_MODE: u32 = 20;
const DWMWA_SYSTEMBACKDROP_TYPE: u32 = 38;
const DWMWA_MICA_EFFECT: u32 = 1029;
const DWMSBT_NONE: i32 = 1;
const DWMSBT_MAINWINDOW: i32 = 2;
const SYSTEM_BACKDROP_BUILD: u32 = 22621;
const WINDOWS_11_BUILD: u32 = 22000;
const ACCENT_DISABLED: i32 = 0;
const ACCENT_ENABLE_BLURBEHIND: i32 = 3;
const WCA_ACCENT_POLICY: i32 = 19;

#[repr(C)]
struct AccentPolicy {
    accent_state: i32,
    accent_flags: i32,
    gradient_color: u32,
    animation_id: i32,
}

#[repr(C)]
struct CompositionAttributeData {
    attribute: i32,
    data: *mut c_void,
    size: usize,
}

type SetWindowCompositionAttribute =
    unsafe extern "system" fn(HWND, *mut CompositionAttributeData) -> BOOL;
type RtlGetVersion = unsafe extern "system" fn(*mut OSVERSIONINFOW) -> i32;
type Farproc = unsafe extern "system" fn() -> isize;

fn wide(value: &str) -> Vec<u16> {
    value.encode_utf16().chain(Some(0)).collect()
}

fn composition_attribute() -> Option<SetWindowCompositionAttribute> {
    static FUNCTION: OnceLock<Option<SetWindowCompositionAttribute>> = OnceLock::new();
    *FUNCTION.get_or_init(|| unsafe {
        let user32 = GetModuleHandleW(wide("user32.dll").as_ptr());
        if user32.is_null() {
            return None;
        }
        GetProcAddress(user32, c"SetWindowCompositionAttribute".as_ptr().cast())
            .map(|function| std::mem::transmute::<Farproc, SetWindowCompositionAttribute>(function))
    })
}

fn build_number() -> u32 {
    static BUILD: OnceLock<u32> = OnceLock::new();
    *BUILD.get_or_init(|| unsafe {
        let ntdll = GetModuleHandleW(wide("ntdll.dll").as_ptr());
        if ntdll.is_null() {
            return 0;
        }
        let Some(function) = GetProcAddress(ntdll, c"RtlGetVersion".as_ptr().cast()) else {
            return 0;
        };
        let rtl_get_version = std::mem::transmute::<Farproc, RtlGetVersion>(function);
        let mut info: OSVERSIONINFOW = std::mem::zeroed();
        info.dwOSVersionInfoSize = size_of::<OSVERSIONINFOW>() as u32;
        if rtl_get_version(&mut info) != 0 {
            return 0;
        }
        info.dwBuildNumber
    })
}

fn window_11() -> bool {
    build_number() >= WINDOWS_11_BUILD
}

pub(crate) fn supported_materials(window_id: u64) -> Vec<WindowMaterial> {
    let hwnd = window_id as usize as HWND;
    if hwnd.is_null() {
        return vec![WindowMaterial::None];
    }
    let mut effects = vec![WindowMaterial::None];
    if composition_attribute().is_some() {
        effects.push(WindowMaterial::Blur);
    }
    if window_11() {
        effects.push(WindowMaterial::Mica);
    }
    effects
}

pub(crate) fn apply_material(
    window_id: u64,
    material: WindowMaterial,
    tint_argb: u32,
    dark: bool,
) -> Result<(), String> {
    let hwnd = window_id as usize as HWND;
    if hwnd.is_null() {
        return Err("The host window is not available".into());
    }
    if !supported_materials(window_id).contains(&material) {
        return Err(format!("{material:?} is not supported"));
    }

    let build = build_number();
    unsafe {
        let margins = if material == WindowMaterial::Mica {
            MARGINS {
                cxLeftWidth: -1,
                cxRightWidth: -1,
                cyTopHeight: -1,
                cyBottomHeight: -1,
            }
        } else {
            MARGINS {
                cxLeftWidth: 0,
                cxRightWidth: 0,
                cyTopHeight: 0,
                cyBottomHeight: 0,
            }
        };
        DwmExtendFrameIntoClientArea(hwnd, &margins);

        let mica = material == WindowMaterial::Mica;
        if build >= SYSTEM_BACKDROP_BUILD {
            let backdrop = if mica { DWMSBT_MAINWINDOW } else { DWMSBT_NONE };
            set_attribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, &backdrop);
        } else if window_11() {
            set_attribute(hwnd, DWMWA_MICA_EFFECT, &BOOL::from(mica));
        }

        if build >= 17763 {
            let attribute = if build >= 18985 {
                DWMWA_USE_IMMERSIVE_DARK_MODE
            } else {
                DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1
            };
            set_attribute(hwnd, attribute, &BOOL::from(dark));
        }

        if let Some(set_composition_attribute) = composition_attribute() {
            let (accent_state, gradient_color) = match material {
                WindowMaterial::Blur => (ACCENT_ENABLE_BLURBEHIND, accent_color(tint_argb)),
                _ => (ACCENT_DISABLED, 0),
            };
            let mut policy = AccentPolicy {
                accent_state,
                accent_flags: 2,
                gradient_color,
                animation_id: 0,
            };
            let mut data = CompositionAttributeData {
                attribute: WCA_ACCENT_POLICY,
                data: (&mut policy as *mut AccentPolicy).cast(),
                size: size_of::<AccentPolicy>(),
            };
            set_composition_attribute(hwnd, &mut data);
        }
    }
    Ok(())
}

unsafe fn set_attribute<T>(hwnd: HWND, attribute: u32, value: &T) {
    DwmSetWindowAttribute(
        hwnd,
        attribute,
        (value as *const T).cast(),
        size_of::<T>() as u32,
    );
}

fn accent_color(argb: u32) -> u32 {
    let a = argb >> 24 & 0xFF;
    let r = argb >> 16 & 0xFF;
    let g = argb >> 8 & 0xFF;
    let b = argb & 0xFF;
    a << 24 | b << 16 | g << 8 | r
}

#[cfg(test)]
mod tests {
    use super::accent_color;

    #[test]
    fn composition_color_uses_abgr_channel_order() {
        assert_eq!(accent_color(0x8011_2233), 0x8033_2211);
    }
}
