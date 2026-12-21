// Adapted from Skwir v0.10.0, crates/core/src/location.rs (Apache-2.0).
// Modified for Venire mobile read-only use. See UPSTREAM.md.
use std::path::{Path, PathBuf};
use std::sync::Arc;
/// The scheme used for plain filesystem paths.
pub const PATH_SCHEME: &str = "path";

/// A parsed location string.
///
/// A path location keeps its exact path: a name that is not valid UTF-8 has
/// no faithful string form. Never reconstruct a path from its display text.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct Location {
    /// `path` for filesystem paths, otherwise a plugin's scheme.
    scheme: Arc<str>,
    /// Everything after the scheme; the path itself for `path` (a display
    /// form when the path is not valid UTF-8).
    rest: String,
    /// The exact path, only when `rest` cannot hold it.
    raw: Option<PathBuf>,
}

impl Location {
    fn new(scheme: &str, rest: impl Into<String>) -> Self {
        Location {
            scheme: scheme.into(),
            rest: rest.into(),
            raw: None,
        }
    }
    /// A path location, exact whatever bytes the path holds.
    pub fn from_path(p: impl AsRef<Path>) -> Self {
        let p = p.as_ref();
        match p.to_str() {
            Some(text) => Location::new(PATH_SCHEME, text),
            None => Location {
                scheme: PATH_SCHEME.into(),
                rest: p.to_string_lossy().into_owned(),
                raw: Some(PathBuf::from(p)),
            },
        }
    }

    pub fn is_path(&self) -> bool {
        &*self.scheme == PATH_SCHEME
    }
    pub fn path(&self) -> Option<PathBuf> {
        if !self.is_path() {
            return None;
        }
        if let Some(raw) = &self.raw {
            return Some(raw.to_path_buf());
        }
        Some(PathBuf::from(&self.rest))
    }
}
