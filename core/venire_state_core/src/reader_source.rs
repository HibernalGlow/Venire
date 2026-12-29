//! Image Reader source resolution runs on the host's I/O worker. Only metadata
//! crosses the Ptilo RPC boundary. Pixels stay in the reader engine.
use crate::StateError;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::path::PathBuf;

pub fn resolve_image(
    src: &str,
    source_id: &str,
    dispatch: impl FnOnce(String, String) -> String,
) -> Result<PathBuf, String> {
    fn local(raw: &str) -> Result<PathBuf, String> {
        let path = PathBuf::from(raw.strip_prefix("file://").unwrap_or(raw));
        if path.is_absolute() && path.is_file() {
            Ok(path)
        } else {
            Err("Reader image file unavailable".into())
        }
    }
    if src.starts_with("file://") || std::path::Path::new(src).is_absolute() {
        return local(src);
    }
    if !src.starts_with("https://") && !src.starts_with("http://") {
        return Err("Unsupported Reader image source".into());
    }
    let source = source_id.trim().to_ascii_lowercase();
    let (method, args) = if source.is_empty() || source == "pixiv" {
        ("media.fetch_image", json!({"url":src}))
    } else {
        (
            "media.fetch_external_image",
            json!({"url":src,"sourceId":source}),
        )
    };
    let response: Value = serde_json::from_str(&dispatch(method.into(), args.to_string()))
        .map_err(|_| "Invalid Ptilo media response")?;
    if response["ok"] == false {
        return Err(format!("{method} failed"));
    }
    let data = response.get("data").unwrap_or(&response);
    local(data["path"].as_str().ok_or("Missing Ptilo cache path")?)
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
pub enum ReaderProgressEvent {
    Open {
        key: String,
        requested: Option<u32>,
        count: Option<u32>,
    },
    Page {
        key: String,
        page: u32,
    },
    ToggleBookmark {
        key: String,
        page: u32,
    },
}

impl ReaderProgressEvent {
    pub fn validate(&self) -> Result<(), StateError> {
        let key = match self {
            Self::Open { key, .. } | Self::Page { key, .. } | Self::ToggleBookmark { key, .. } => {
                key
            }
        };
        if key.trim().is_empty() {
            return Err(StateError::EmptyIdentifier {
                field: "reader_key".into(),
            });
        }
        Ok(())
    }
}

#[derive(Default, Debug, Clone)]
pub struct ReaderProgress {
    books: BTreeMap<String, ReaderProgressView>,
    active: String,
}

#[derive(Default, Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderProgressView {
    pub key: String,
    pub page: u32,
    pub count: Option<u32>,
    pub bookmarks: Vec<u32>,
}

impl ReaderProgress {
    pub fn view(&self) -> ReaderProgressView {
        self.books.get(&self.active).cloned().unwrap_or_default()
    }

    pub fn apply(&mut self, event: ReaderProgressEvent) -> bool {
        if event.validate().is_err() {
            return false;
        }
        let before = self.view();
        match event {
            ReaderProgressEvent::Open {
                key,
                requested,
                count,
            } => {
                self.active.clone_from(&key);
                let book = self
                    .books
                    .entry(key.clone())
                    .or_insert_with(|| ReaderProgressView {
                        key,
                        ..Default::default()
                    });
                book.count = count;
                book.page = requested.unwrap_or(book.page);
                if let Some(n) = count {
                    book.page = book.page.min(n.saturating_sub(1));
                    book.bookmarks.retain(|p| *p < n);
                }
            }
            ReaderProgressEvent::Page { key, page } if key == self.active => {
                if let Some(book) = self.books.get_mut(&key) {
                    book.page = book.count.map_or(page, |n| page.min(n.saturating_sub(1)));
                }
            }
            ReaderProgressEvent::ToggleBookmark { key, page } if key == self.active => {
                if let Some(book) = self.books.get_mut(&key)
                    && book.count.is_none_or(|n| page < n)
                {
                    match book.bookmarks.binary_search(&page) {
                        Ok(i) => {
                            book.bookmarks.remove(i);
                        }
                        Err(i) => book.bookmarks.insert(i, page),
                    }
                }
            }
            _ => return false,
        }
        before != self.view()
    }
}
