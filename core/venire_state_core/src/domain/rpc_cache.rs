use serde::{Deserialize, Serialize};

use crate::revision::StateError;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum RpcCacheStatus {
    #[default]
    Idle,
    Refreshing,
    Clearing,
    Unavailable,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RpcCacheStatsPayload {
    #[serde(default)]
    pub available: bool,
    #[serde(default)]
    pub cache_dir: String,
    #[serde(default)]
    pub l1_entries: u64,
    #[serde(default)]
    pub l2_entries: u64,
    #[serde(default)]
    pub l2_bytes: u64,
    #[serde(default)]
    pub hits_l1: u64,
    #[serde(default)]
    pub hits_l2: u64,
    #[serde(default)]
    pub stale_hits: u64,
    #[serde(default)]
    pub misses: u64,
    #[serde(default)]
    pub evictions: u64,
    #[serde(default)]
    pub writes: u64,
    #[serde(default)]
    pub snapshot_at_ms: Option<i64>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum RpcCacheEvent {
    RequestRefresh,
    ApplyStats {
        stats: RpcCacheStatsPayload,
    },
    RequestClear {
        #[serde(default)]
        scope_prefix: Option<String>,
    },
    ClearSucceeded {
        #[serde(default)]
        removed_entries: u64,
        #[serde(default)]
        scope_prefix: Option<String>,
        cleared_at_ms: i64,
    },
    ClearFailed {
        message: String,
    },
    MarkUnavailable {
        message: String,
    },
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RpcCacheMutationEffect {
    RefreshStats,
    Clear { scope_prefix: Option<String> },
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RpcCacheState {
    pub status: RpcCacheStatus,
    pub available: bool,
    pub cache_dir: String,
    pub l1_entries: u64,
    pub l2_entries: u64,
    pub l2_bytes: u64,
    pub hits_l1: u64,
    pub hits_l2: u64,
    pub stale_hits: u64,
    pub misses: u64,
    pub evictions: u64,
    pub writes: u64,
    pub snapshot_at_ms: Option<i64>,
    pub last_cleared_count: Option<u64>,
    pub last_cleared_scope: Option<String>,
    pub last_cleared_at_ms: Option<i64>,
    pub last_error: Option<String>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RpcCacheView {
    pub status: RpcCacheStatus,
    pub available: bool,
    pub cache_dir: String,
    pub l1_entries: u64,
    pub l2_entries: u64,
    pub l2_bytes: u64,
    pub hits_l1: u64,
    pub hits_l2: u64,
    pub stale_hits: u64,
    pub misses: u64,
    pub evictions: u64,
    pub writes: u64,
    /// Hit rate in basis points (`0..=10000`, where `10000` represents `100.00%`).
    pub hit_rate_bps: u16,
    pub snapshot_at_ms: Option<i64>,
    pub last_cleared_count: Option<u64>,
    pub last_cleared_scope: Option<String>,
    pub last_cleared_at_ms: Option<i64>,
    pub last_error: Option<String>,
}

pub fn compute_hit_rate_bps(hits_l1: u64, hits_l2: u64, stale_hits: u64, misses: u64) -> u16 {
    let hits = hits_l1.saturating_add(hits_l2).saturating_add(stale_hits);
    let total = hits.saturating_add(misses);
    if total == 0 {
        return 0;
    }
    let numerator = u128::from(hits).saturating_mul(10_000);
    let denom = u128::from(total);
    let rounded = (numerator.saturating_add(denom / 2)) / denom;
    rounded.min(10_000) as u16
}

fn normalize_scope(scope: Option<String>) -> Option<String> {
    scope
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

impl RpcCacheState {
    pub fn validate(&self, event: &RpcCacheEvent) -> Result<(), StateError> {
        match event {
            RpcCacheEvent::ClearFailed { message }
            | RpcCacheEvent::MarkUnavailable { message } => {
                if message.trim().is_empty() {
                    Err(StateError::EmptyIdentifier {
                        field: "message".into(),
                    })
                } else {
                    Ok(())
                }
            }
            RpcCacheEvent::RequestRefresh
            | RpcCacheEvent::ApplyStats { .. }
            | RpcCacheEvent::RequestClear { .. }
            | RpcCacheEvent::ClearSucceeded { .. } => Ok(()),
        }
    }

    pub fn apply(
        &mut self,
        event: RpcCacheEvent,
    ) -> Result<(bool, Option<RpcCacheMutationEffect>), StateError> {
        self.validate(&event)?;
        match event {
            RpcCacheEvent::RequestRefresh => {
                self.status = RpcCacheStatus::Refreshing;
                self.last_error = None;
                Ok((true, Some(RpcCacheMutationEffect::RefreshStats)))
            }
            RpcCacheEvent::ApplyStats { stats } => {
                self.available = stats.available;
                self.status = if stats.available {
                    RpcCacheStatus::Idle
                } else {
                    RpcCacheStatus::Unavailable
                };
                self.cache_dir = stats.cache_dir;
                self.l1_entries = stats.l1_entries;
                self.l2_entries = stats.l2_entries;
                self.l2_bytes = stats.l2_bytes;
                self.hits_l1 = stats.hits_l1;
                self.hits_l2 = stats.hits_l2;
                self.stale_hits = stats.stale_hits;
                self.misses = stats.misses;
                self.evictions = stats.evictions;
                self.writes = stats.writes;
                self.snapshot_at_ms = stats.snapshot_at_ms;
                if stats.available {
                    self.last_error = None;
                }
                Ok((true, None))
            }
            RpcCacheEvent::RequestClear { scope_prefix } => {
                let normalized = normalize_scope(scope_prefix);
                self.status = RpcCacheStatus::Clearing;
                self.last_error = None;
                Ok((
                    true,
                    Some(RpcCacheMutationEffect::Clear {
                        scope_prefix: normalized,
                    }),
                ))
            }
            RpcCacheEvent::ClearSucceeded {
                removed_entries,
                scope_prefix,
                cleared_at_ms,
            } => {
                self.status = RpcCacheStatus::Idle;
                self.last_cleared_count = Some(removed_entries);
                self.last_cleared_scope = normalize_scope(scope_prefix);
                self.last_cleared_at_ms = Some(cleared_at_ms);
                self.last_error = None;
                if self.last_cleared_scope.is_none() {
                    self.l1_entries = 0;
                    self.l2_entries = 0;
                    self.l2_bytes = 0;
                }
                Ok((true, None))
            }
            RpcCacheEvent::ClearFailed { message } => {
                self.status = RpcCacheStatus::Idle;
                self.last_error = Some(message.trim().to_string());
                Ok((true, None))
            }
            RpcCacheEvent::MarkUnavailable { message } => {
                self.available = false;
                self.status = RpcCacheStatus::Unavailable;
                self.last_error = Some(message.trim().to_string());
                Ok((true, None))
            }
        }
    }

    pub fn view(&self) -> RpcCacheView {
        RpcCacheView {
            status: self.status,
            available: self.available,
            cache_dir: self.cache_dir.clone(),
            l1_entries: self.l1_entries,
            l2_entries: self.l2_entries,
            l2_bytes: self.l2_bytes,
            hits_l1: self.hits_l1,
            hits_l2: self.hits_l2,
            stale_hits: self.stale_hits,
            misses: self.misses,
            evictions: self.evictions,
            writes: self.writes,
            hit_rate_bps: compute_hit_rate_bps(
                self.hits_l1,
                self.hits_l2,
                self.stale_hits,
                self.misses,
            ),
            snapshot_at_ms: self.snapshot_at_ms,
            last_cleared_count: self.last_cleared_count,
            last_cleared_scope: self.last_cleared_scope.clone(),
            last_cleared_at_ms: self.last_cleared_at_ms,
            last_error: self.last_error.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compute_hit_rate_bps_handles_zero_and_rounding() {
        assert_eq!(compute_hit_rate_bps(0, 0, 0, 0), 0);
        assert_eq!(compute_hit_rate_bps(1, 0, 0, 0), 10_000);
        assert_eq!(compute_hit_rate_bps(1, 1, 1, 1), 7_500);
        assert_eq!(compute_hit_rate_bps(2, 0, 0, 1), 6_667);
    }

    #[test]
    fn refresh_and_apply_stats_updates_projection() {
        let mut state = RpcCacheState::default();
        let (changed, eff) = state.apply(RpcCacheEvent::RequestRefresh).unwrap();
        assert!(changed);
        assert_eq!(eff, Some(RpcCacheMutationEffect::RefreshStats));
        assert_eq!(state.status, RpcCacheStatus::Refreshing);

        let (changed, eff) = state
            .apply(RpcCacheEvent::ApplyStats {
                stats: RpcCacheStatsPayload {
                    available: true,
                    cache_dir: "/tmp/nsh_rpc_cache".into(),
                    l1_entries: 12,
                    l2_entries: 34,
                    l2_bytes: 2048,
                    hits_l1: 30,
                    hits_l2: 10,
                    stale_hits: 5,
                    misses: 5,
                    evictions: 1,
                    writes: 40,
                    snapshot_at_ms: Some(1_700_000_000_000),
                },
            })
            .unwrap();
        assert!(changed);
        assert!(eff.is_none());

        let view = state.view();
        assert_eq!(view.status, RpcCacheStatus::Idle);
        assert!(view.available);
        assert_eq!(view.hit_rate_bps, 9_000);
        assert_eq!(view.l2_bytes, 2048);
    }

    #[test]
    fn clear_full_and_scoped_and_error_paths() {
        let mut state = RpcCacheState {
            available: true,
            l1_entries: 5,
            l2_entries: 8,
            l2_bytes: 4096,
            ..Default::default()
        };

        let (_, eff) = state
            .apply(RpcCacheEvent::RequestClear {
                scope_prefix: Some("  ranking  ".into()),
            })
            .unwrap();
        assert_eq!(
            eff,
            Some(RpcCacheMutationEffect::Clear {
                scope_prefix: Some("ranking".into())
            })
        );
        assert_eq!(state.status, RpcCacheStatus::Clearing);

        state
            .apply(RpcCacheEvent::ClearSucceeded {
                removed_entries: 3,
                scope_prefix: Some("ranking".into()),
                cleared_at_ms: 100,
            })
            .unwrap();
        assert_eq!(state.l2_entries, 8);
        assert_eq!(state.last_cleared_count, Some(3));
        assert_eq!(state.last_cleared_scope.as_deref(), Some("ranking"));

        let (_, eff) = state
            .apply(RpcCacheEvent::RequestClear {
                scope_prefix: Some("   ".into()),
            })
            .unwrap();
        assert_eq!(eff, Some(RpcCacheMutationEffect::Clear { scope_prefix: None }));

        state
            .apply(RpcCacheEvent::ClearSucceeded {
                removed_entries: 8,
                scope_prefix: None,
                cleared_at_ms: 200,
            })
            .unwrap();
        assert_eq!(state.l1_entries, 0);
        assert_eq!(state.l2_entries, 0);
        assert_eq!(state.l2_bytes, 0);

        state
            .apply(RpcCacheEvent::ClearFailed {
                message: "io error".into(),
            })
            .unwrap();
        assert_eq!(state.status, RpcCacheStatus::Idle);
        assert_eq!(state.last_error.as_deref(), Some("io error"));

        assert!(state
            .apply(RpcCacheEvent::MarkUnavailable {
                message: "  ".into()
            })
            .is_err());

        state
            .apply(RpcCacheEvent::MarkUnavailable {
                message: "native bridge offline".into(),
            })
            .unwrap();
        assert_eq!(state.status, RpcCacheStatus::Unavailable);
        assert!(!state.available);
    }
}
