/// Pure-logic dwell timer that fires once after a 60ms settle window plus a configurable delay.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct WorkspaceDwell {
    pending_id: Option<String>,
    armed_ms: i64,
    deadline_ms: i64,
    delay_ms: i64,
    suppressed: bool,
}

impl WorkspaceDwell {
    pub const SETTLE_MS: i64 = 60;

    pub fn new() -> Self {
        Self::default()
    }

    pub fn pending_id(&self) -> Option<&str> {
        self.pending_id.as_deref()
    }

    pub fn is_pending(&self) -> bool {
        self.pending_id.is_some()
    }

    pub fn is_suppressed(&self) -> bool {
        self.suppressed
    }

    pub fn enter(&mut self, id: impl Into<String>, now_ms: i64, delay_ms: i64) {
        let id = id.into();
        if self.pending_id.as_deref() == Some(id.as_str()) {
            return;
        }
        self.pending_id = Some(id);
        self.delay_ms = delay_ms.max(1);
        self.retime(now_ms);
    }

    pub fn note_motion(&mut self, now_ms: i64) {
        if self.pending_id.is_none() {
            return;
        }
        self.retime(now_ms);
    }

    fn retime(&mut self, now_ms: i64) {
        self.armed_ms = now_ms + Self::SETTLE_MS;
        self.deadline_ms = self.armed_ms + self.delay_ms;
    }

    pub fn is_armed(&self, now_ms: i64) -> bool {
        !self.suppressed && self.pending_id.is_some() && now_ms >= self.armed_ms
    }

    pub fn leave(&mut self, id: &str) {
        if self.pending_id.as_deref() == Some(id) {
            self.pending_id = None;
        }
    }

    pub fn cancel(&mut self) {
        self.pending_id = None;
    }

    pub fn set_suppressed(&mut self, value: bool) {
        if self.suppressed == value {
            return;
        }
        self.suppressed = value;
        if value {
            self.pending_id = None;
        }
    }

    pub fn is_due(&self, now_ms: i64) -> bool {
        !self.suppressed && self.pending_id.is_some() && now_ms >= self.deadline_ms
    }

    pub fn take_due(&mut self, now_ms: i64) -> Option<String> {
        if !self.is_due(now_ms) {
            return None;
        }
        self.pending_id.take()
    }

    pub fn remaining_ms(&self, now_ms: i64) -> Option<i64> {
        self.pending_id
            .as_ref()
            .map(|_| (self.deadline_ms - now_ms).max(0))
    }
}
