use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum NovelProgressEvent {
    UpdateProgress {
        novel_id: String,
        #[serde(default)]
        chapter_index: u32,
        #[serde(default)]
        char_offset: u64,
        #[serde(default)]
        total_chars: Option<u64>,
        progress: f32,
    },
    MarkFinished {
        novel_id: String,
    },
    ResetProgress {
        novel_id: String,
    },
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct NovelProgressEntry {
    pub novel_id: String,
    pub chapter_index: u32,
    pub char_offset: u64,
    pub total_chars: Option<u64>,
    pub progress: f32,
    pub finished: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct NovelProgressView {
    pub last_read_novel_id: Option<String>,
    pub total_tracked: usize,
    pub finished_count: usize,
    pub entries: Vec<NovelProgressEntry>,
}

#[derive(Debug, Clone, Default)]
pub struct NovelProgressState {
    pub last_read_novel_id: Option<String>,
    pub entries: BTreeMap<String, NovelProgressEntry>,
}

impl NovelProgressState {
    pub fn validate(&self, event: &NovelProgressEvent) -> Result<(), StateError> {
        match event {
            NovelProgressEvent::UpdateProgress {
                novel_id, progress, ..
            } => {
                if novel_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "novel_id".into(),
                    });
                }
                if !progress.is_finite() {
                    return Err(StateError::NonFiniteProgress);
                }
                Ok(())
            }
            NovelProgressEvent::MarkFinished { novel_id }
            | NovelProgressEvent::ResetProgress { novel_id } => {
                if novel_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "novel_id".into(),
                    });
                }
                Ok(())
            }
        }
    }

    pub fn apply(&mut self, event: NovelProgressEvent) -> Result<bool, StateError> {
        self.validate(&event)?;
        match event {
            NovelProgressEvent::UpdateProgress {
                novel_id,
                chapter_index,
                char_offset,
                total_chars,
                progress,
            } => {
                let id = novel_id.trim().to_string();
                let clamped = progress.clamp(0.0, 1.0);
                let finished = (clamped - 1.0).abs() < f32::EPSILON;
                let entry = NovelProgressEntry {
                    novel_id: id.clone(),
                    chapter_index,
                    char_offset,
                    total_chars,
                    progress: clamped,
                    finished,
                };
                let changed = self.entries.get(&id) != Some(&entry)
                    || self.last_read_novel_id.as_deref() != Some(id.as_str());
                if !changed {
                    return Ok(false);
                }
                self.last_read_novel_id = Some(id.clone());
                self.entries.insert(id, entry);
                Ok(true)
            }
            NovelProgressEvent::MarkFinished { novel_id } => {
                let id = novel_id.trim().to_string();
                let entry = self
                    .entries
                    .entry(id.clone())
                    .or_insert_with(|| NovelProgressEntry {
                        novel_id: id.clone(),
                        chapter_index: 0,
                        char_offset: 0,
                        total_chars: None,
                        progress: 0.0,
                        finished: false,
                    });
                if entry.finished && (entry.progress - 1.0).abs() < f32::EPSILON {
                    return Ok(false);
                }
                entry.progress = 1.0;
                entry.finished = true;
                self.last_read_novel_id = Some(id);
                Ok(true)
            }
            NovelProgressEvent::ResetProgress { novel_id } => {
                let id = novel_id.trim();
                let removed = self.entries.remove(id).is_some();
                let cleared_last = if self.last_read_novel_id.as_deref() == Some(id) {
                    self.last_read_novel_id = None;
                    true
                } else {
                    false
                };
                Ok(removed || cleared_last)
            }
        }
    }

    pub fn view(&self) -> NovelProgressView {
        let entries: Vec<NovelProgressEntry> = self.entries.values().cloned().collect();
        let finished_count = entries.iter().filter(|e| e.finished).count();
        NovelProgressView {
            last_read_novel_id: self.last_read_novel_id.clone(),
            total_tracked: entries.len(),
            finished_count,
            entries,
        }
    }
}
