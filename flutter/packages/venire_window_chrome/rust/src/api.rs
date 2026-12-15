#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WindowMaterial {
    None,
    Blur,
    Mica,
    Glass,
}

#[flutter_rust_bridge::frb(init)]
pub fn init_window_material_frb() {
    flutter_rust_bridge::setup_default_user_utils();
}

/// Supported effects for a host window ID obtained from window_manager.
pub fn supported_window_materials(window_id: u64) -> Vec<WindowMaterial> {
    #[cfg(target_os = "macos")]
    return crate::macos::supported_materials(window_id);
    #[cfg(windows)]
    return crate::windows::supported_materials(window_id);
    #[cfg(not(any(target_os = "macos", windows)))]
    #[allow(unreachable_code)]
    vec![WindowMaterial::None]
}

/// Applies an effect to a host window. Unsupported effects return an error so
/// Dart can safely retry with the next preference or disable materials.
pub fn apply_window_material(
    window_id: u64,
    effect: WindowMaterial,
    tint_argb: u32,
    dark: bool,
) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    return crate::macos::apply_material(window_id, effect, tint_argb, dark);
    #[cfg(windows)]
    return crate::windows::apply_material(window_id, effect, tint_argb, dark);
    #[cfg(not(any(target_os = "macos", windows)))]
    #[allow(unreachable_code)]
    {
        let _ = (window_id, effect, tint_argb, dark);
        Ok(())
    }
}
