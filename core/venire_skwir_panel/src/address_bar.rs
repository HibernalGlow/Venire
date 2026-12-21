// Venire Task 3.5: Skwir-aligned address bar model with authorized-root clamping
// and breadcrumb / inline-edit state machine.
// GPL-3.0-or-later.
use std::path::{Component, Path, PathBuf};

/// One clickable breadcrumb segment rendered in the panel address bar.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BreadcrumbSegment {
    pub label: String,
    pub path: PathBuf,
    pub is_root: bool,
    pub is_current: bool,
}

/// Errors produced when committing a user-typed address bar path.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AddressBarError {
    NotEditing,
    EmptyPath,
    OutsideAuthorizedRoot {
        root: PathBuf,
        requested: PathBuf,
    },
}

/// Pure-Rust address bar state clamped to an authorized root directory.
#[derive(Debug, Clone)]
pub struct AddressBarState {
    authorized_root: PathBuf,
    current_path: PathBuf,
    editing: bool,
    draft: String,
}

impl AddressBarState {
    pub fn new(authorized_root: impl Into<PathBuf>, current_path: impl Into<PathBuf>) -> Self {
        let root = normalize_lexical(&authorized_root.into());
        let requested = normalize_lexical(&current_path.into());
        let current = if requested.starts_with(&root) {
            requested
        } else {
            root.clone()
        };
        Self {
            authorized_root: root,
            current_path: current,
            editing: false,
            draft: String::new(),
        }
    }

    pub fn authorized_root(&self) -> &Path {
        &self.authorized_root
    }

    pub fn current_path(&self) -> &Path {
        &self.current_path
    }

    pub fn is_editing(&self) -> bool {
        self.editing
    }

    pub fn draft(&self) -> &str {
        &self.draft
    }

    pub fn can_go_up(&self) -> bool {
        self.current_path != self.authorized_root
            && self
                .current_path
                .parent()
                .is_some_and(|p| p.starts_with(&self.authorized_root))
    }

    /// Breadcrumbs starting at `authorized_root` (never exposing parent directories above it).
    pub fn breadcrumbs(&self) -> Vec<BreadcrumbSegment> {
        let root_label = self
            .authorized_root
            .file_name()
            .map(|s| s.to_string_lossy().into_owned())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "/".to_owned());

        let mut segments = vec![BreadcrumbSegment {
            label: root_label,
            path: self.authorized_root.clone(),
            is_root: true,
            is_current: self.current_path == self.authorized_root,
        }];

        if let Ok(rel) = self.current_path.strip_prefix(&self.authorized_root) {
            let mut acc = self.authorized_root.clone();
            let parts: Vec<_> = rel
                .components()
                .filter_map(|c| match c {
                    Component::Normal(name) => Some(name.to_string_lossy().into_owned()),
                    _ => None,
                })
                .collect();
            for (idx, part) in parts.iter().enumerate() {
                acc.push(part);
                segments.push(BreadcrumbSegment {
                    label: part.clone(),
                    path: acc.clone(),
                    is_root: false,
                    is_current: idx + 1 == parts.len(),
                });
            }
        }
        segments
    }

    /// Navigate to a specific path if it stays within `authorized_root`.
    pub fn navigate_to(&mut self, target: impl Into<PathBuf>) -> Result<&Path, AddressBarError> {
        let normalized = normalize_lexical(&target.into());
        if !normalized.starts_with(&self.authorized_root) {
            return Err(AddressBarError::OutsideAuthorizedRoot {
                root: self.authorized_root.clone(),
                requested: normalized,
            });
        }
        self.current_path = normalized;
        self.editing = false;
        self.draft.clear();
        Ok(&self.current_path)
    }

    /// Navigate one level up, returning `None` if already at `authorized_root`.
    pub fn navigate_up(&mut self) -> Option<&Path> {
        if !self.can_go_up() {
            return None;
        }
        let parent = self.current_path.parent()?.to_path_buf();
        if !parent.starts_with(&self.authorized_root) {
            return None;
        }
        self.current_path = parent;
        self.editing = false;
        self.draft.clear();
        Some(&self.current_path)
    }

    /// Enter inline path editing mode initialized to the current path.
    pub fn begin_edit(&mut self) {
        self.editing = true;
        self.draft = self.current_path.to_string_lossy().into_owned();
    }

    pub fn update_draft(&mut self, text: impl Into<String>) {
        if self.editing {
            self.draft = text.into();
        }
    }

    pub fn cancel_edit(&mut self) -> bool {
        if !self.editing {
            return false;
        }
        self.editing = false;
        self.draft.clear();
        true
    }

    /// Validate and commit the edited path; rejects empty paths or paths escaping `authorized_root`.
    pub fn commit_edit(&mut self) -> Result<PathBuf, AddressBarError> {
        if !self.editing {
            return Err(AddressBarError::NotEditing);
        }
        let trimmed = self.draft.trim();
        if trimmed.is_empty() {
            return Err(AddressBarError::EmptyPath);
        }
        let candidate = PathBuf::from(trimmed);
        let resolved = if candidate.is_absolute() {
            normalize_lexical(&candidate)
        } else {
            normalize_lexical(&self.current_path.join(candidate))
        };
        if !resolved.starts_with(&self.authorized_root) {
            return Err(AddressBarError::OutsideAuthorizedRoot {
                root: self.authorized_root.clone(),
                requested: resolved,
            });
        }
        self.current_path = resolved.clone();
        self.editing = false;
        self.draft.clear();
        Ok(resolved)
    }
}

fn normalize_lexical(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}
