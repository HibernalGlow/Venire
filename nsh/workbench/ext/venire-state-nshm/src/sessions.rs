//! One namespace per runtime kind. A disposed handle is never rebound.
use std::{
    collections::HashMap,
    sync::{
        LazyLock, Mutex,
        atomic::{AtomicU64, Ordering},
    },
};

pub(crate) struct SessionRegistry<T> {
    next: AtomicU64,
    entries: LazyLock<Mutex<HashMap<u64, T>>>,
}

impl<T: Default> SessionRegistry<T> {
    pub const fn new() -> Self {
        Self {
            next: AtomicU64::new(1),
            entries: LazyLock::new(Default::default),
        }
    }

    pub fn create(&self) -> u64 {
        self.insert(T::default())
    }

    pub fn insert(&self, session: T) -> u64 {
        let id = self
            .next
            .try_update(Ordering::Relaxed, Ordering::Relaxed, |id| id.checked_add(1))
            .expect("session handles exhausted");
        self.entries
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(id, session);
        id
    }

    pub fn dispose(&self, id: u64) {
        let _ = self.dispose_checked(id);
    }

    pub fn dispose_checked(&self, id: u64) -> bool {
        self.entries
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&id)
            .is_some()
    }

    pub fn with_session<R>(&self, id: u64, update: impl FnOnce(&mut T) -> R) -> Option<R> {
        self.entries
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get_mut(&id)
            .map(update)
    }

    pub fn dispatch<V: serde::Serialize>(
        &self,
        id: u64,
        update: impl FnOnce(&mut T) -> Option<V>,
    ) -> String {
        let view = self
            .entries
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get_mut(&id)
            .and_then(update);
        view.and_then(|v| serde_json::to_string(&v).ok())
            .unwrap_or_default()
    }
}
