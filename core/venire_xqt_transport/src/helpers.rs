//! Mirrors Flare's `XQTSeenTweetTracker.kt` and `XTextLength.kt`.

use std::collections::{HashMap, VecDeque};
use std::sync::Mutex;

const X_URL_WEIGHTED_LENGTH: usize = 23;
const MAX_SEEN_IDS_PER_SESSION: usize = 256;

/// Mirrors `XQTSeenTweetTracker.kt`: tracks recently seen tweet IDs per session
/// so HomeTimeline / ForYou requests avoid duplicate recommendations.
#[derive(Debug, Default)]
pub struct SeenTweetTracker {
    by_session: Mutex<HashMap<String, VecDeque<String>>>,
}

impl SeenTweetTracker {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn record(&self, session_key: &str, ids: impl IntoIterator<Item = String>) {
        let mut map = self.by_session.lock().unwrap();
        let queue = map.entry(session_key.to_owned()).or_default();
        for id in ids {
            if id.is_empty() || queue.iter().any(|existing| existing == &id) {
                continue;
            }
            if queue.len() >= MAX_SEEN_IDS_PER_SESSION {
                queue.pop_front();
            }
            queue.push_back(id);
        }
    }

    pub fn snapshot(&self, session_key: &str) -> Vec<String> {
        self.by_session
            .lock()
            .unwrap()
            .get(session_key)
            .map(|q| q.iter().cloned().collect())
            .unwrap_or_default()
    }
}

/// Mirrors `XTextLength.kt`: calculates X's 280 weighted character count.
/// URLs count as 23 weighted chars; BMP Latin/punctuation ranges count as 1;
/// CJK, emoji, and supplementary planes count as 2.
pub fn x_weighted_length(text: &str) -> usize {
    let mut total = 0usize;
    for token in text.split_inclusive(char::is_whitespace) {
        let trimmed = token.trim_end();
        let trailing_ws = token.len() - trimmed.len();
        if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
            total += X_URL_WEIGHTED_LENGTH;
        } else {
            total += weighted_unicode_length(trimmed);
        }
        total += trailing_ws;
    }
    total
}

fn weighted_unicode_length(segment: &str) -> usize {
    segment
        .chars()
        .map(|ch| {
            let cp = ch as u32;
            if (0x0000..=0x10FF).contains(&cp)
                || (0x2000..=0x200D).contains(&cp)
                || (0x2010..=0x201F).contains(&cp)
                || (0x2032..=0x2037).contains(&cp)
            {
                1
            } else {
                2
            }
        })
        .sum()
}
