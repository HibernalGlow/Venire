//! Thin Flutter FRB 2.13.0 adapter over pure `core/venire_bubbles_core` (NSH-43).
//!
//! Keeps `pub mod frb_api; mod frb_generated;` and `[lib] name = "venire_bubbles_core"`
//! so legacy Flutter `frb_generated*.dart` bindings and dynamic library loaders stay
//! 100% binary- and API-compatible without touching Dart code.

pub mod frb_api;
mod frb_generated;
