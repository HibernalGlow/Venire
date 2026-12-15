pub mod api;
mod frb_generated;

#[cfg(target_os = "macos")]
mod macos;
#[cfg(windows)]
mod windows;
