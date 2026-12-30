//! Inspector navigation. Images and URLs stay out of Crux snapshots.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum ImageDetailEvent {
    Open { id: String, count: usize },
    Resize { count: usize },
    Select { index: i64 },
    ToggleTag { tag: String },
    Close,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct ImageDetailView {
    pub id: String,
    pub count: usize,
    pub page: usize,
    pub preload: Vec<usize>,
    pub tags: Vec<String>,
}

impl ImageDetailView {
    pub fn apply(&mut self, event: ImageDetailEvent) -> bool {
        let old = self.clone();
        match event {
            ImageDetailEvent::Open { id, count } => {
                *self = Self {
                    id,
                    count,
                    ..Self::default()
                };
            }
            ImageDetailEvent::Close => *self = Self::default(),
            _ if self.id.is_empty() => return false,
            ImageDetailEvent::Resize { count } => self.count = count,
            ImageDetailEvent::Select { index } => self.page = index.max(0) as usize,
            ImageDetailEvent::ToggleTag { tag } => {
                if let Some(i) = self.tags.iter().position(|t| t == &tag) {
                    self.tags.remove(i);
                } else if !tag.trim().is_empty() {
                    self.tags.push(tag);
                }
            }
        }
        self.page = self.page.min(self.count.saturating_sub(1));
        self.preload = [0, 1, -1, 2, -2, 3, -3]
            .into_iter()
            .filter_map(|offset| self.page.checked_add_signed(offset))
            .filter(|&i| i < self.count)
            .collect();
        *self != old
    }
}

#[cfg(test)]
mod tests {
    use super::ImageDetailEvent::*;
    use crate::{VenireEvent, VenireStateRuntime};

    #[test]
    fn image_detail_preserves_slots_and_resets_on_reopen() {
        let rt = VenireStateRuntime::buffered();
        let send = |event| {
            rt.dispatch(VenireEvent::ImageDetail(event)).unwrap();
            rt.view().data.image_detail
        };
        let open = Open {
            id: "pixiv:12".into(),
            count: 9,
        };
        assert_eq!(send(open.clone()).preload, [0, 1, 2, 3]);
        assert_eq!(send(Select { index: 4 }).preload, [4, 5, 3, 6, 2, 7, 1]);
        assert_eq!(send(Select { index: 99 }).page, 8);
        assert_eq!(send(Resize { count: 2 }).page, 1);
        assert_eq!(send(ToggleTag { tag: "sky".into() }).tags, ["sky"]);
        assert_eq!(
            send(open),
            super::ImageDetailView {
                id: "pixiv:12".into(),
                count: 9,
                preload: vec![0, 1, 2, 3],
                ..Default::default()
            }
        );
        assert!(send(Resize { count: 0 }).preload.is_empty());
        send(Close);
        assert!(send(Select { index: 1 }).id.is_empty());
    }
}
