//! Session checkpoints belong to a page ID, independent of its native host
//! and of the small LRU of decoded viewports. No cards cross this boundary.
use super::Destination;
use serde::{Deserialize, Serialize};

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CardAnchor {
    pub key: String,
    pub inset: i32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FeedPosition {
    /// First page of the current run, including an explicit jump.
    pub first: u32,
    /// Last successful append. Search replaces its window on every page.
    pub last: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub anchor: Option<CardAnchor>,
}

impl FeedPosition {
    pub(super) fn valid_for(&self, route: Option<&Destination>) -> bool {
        self.first > 0
            && self.last >= self.first
            && (self.height == 0 || self.y <= self.height)
            && self
                .anchor
                .as_ref()
                .is_none_or(|a| self.y > 0 && !a.key.is_empty() && a.key.len() <= 1024)
            && match route {
                Some(Destination::Shortcut { .. } | Destination::Bundle { .. }) => true,
                Some(Destination::Search { .. }) => self.first == self.last,
                _ => false,
            }
    }
}
