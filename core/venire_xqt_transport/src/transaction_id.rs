//! `x-client-transaction-id` generator mirroring Flare's
//! `elonmusk114514/ElonMusk1145141919810.kt` 1:1.

use base64::Engine;
use rand::Rng;
use ring::digest;
use serde::Deserialize;
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};
use tokio::sync::RwLock;

const DEFAULT_KEYWORD: &str = "obfiowerehiring";
const ADDITION_RANDOM_NUMBER: u8 = 3;
const EPOCH_OFFSET_SECS: u64 = 1_682_924_400;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TransactionPair {
    pub animation_key: String,
    pub verification: String,
}

#[derive(Debug, Default, Clone)]
pub struct TransactionIdGenerator {
    pairs: Arc<RwLock<Option<Vec<TransactionPair>>>>,
}

impl TransactionIdGenerator {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn generate(
        &self,
        client: &reqwest::Client,
        method: &str,
        path: &str,
    ) -> Option<String> {
        let pair = self.pick_pair(client).await?;
        let now_secs = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .ok()?
            .as_secs();
        let time_now = now_secs.saturating_sub(EPOCH_OFFSET_SECS) as u32;
        let random_byte: u8 = rand::rng().random();
        compute_transaction_id(method, path, &pair, time_now, random_byte)
    }

    async fn pick_pair(&self, client: &reqwest::Client) -> Option<TransactionPair> {
        {
            let guard = self.pairs.read().await;
            if let Some(list) = guard.as_ref()
                && !list.is_empty()
            {
                let idx = rand::rng().random_range(0..list.len());
                return Some(list[idx].clone());
            }
        }
        let pair_dict_url = concat!(
            "https://raw.githubusercontent.",
            "com/fa0311/x-client-transaction-id-pair-dict/refs/heads/main/pair.json"
        );
        let resp = client.get(pair_dict_url).send().await.ok()?;
        let list: Vec<TransactionPair> = resp.json().await.ok()?;
        if list.is_empty() {
            return None;
        }
        let idx = rand::rng().random_range(0..list.len());
        let chosen = list[idx].clone();
        let mut guard = self.pairs.write().await;
        *guard = Some(list);
        Some(chosen)
    }
}

/// Pure deterministic core of Flare's `senpaiSukissu` algorithm (unit-testable offline).
pub fn compute_transaction_id(
    method: &str,
    path: &str,
    pair: &TransactionPair,
    time_now: u32,
    random_byte: u8,
) -> Option<String> {
    let key_bytes = base64::engine::general_purpose::STANDARD
        .decode(pair.verification.trim())
        .ok()?;
    let time_bytes = time_now.to_le_bytes();
    let payload = format!(
        "{method}!{path}!{time_now}{DEFAULT_KEYWORD}{}",
        pair.animation_key
    );
    let hash = digest::digest(&digest::SHA256, payload.as_bytes());
    let hash_prefix = &hash.as_ref()[..16];

    let mut raw = Vec::with_capacity(key_bytes.len() + 4 + 16 + 1);
    raw.extend_from_slice(&key_bytes);
    raw.extend_from_slice(&time_bytes);
    raw.extend_from_slice(hash_prefix);
    raw.push(ADDITION_RANDOM_NUMBER);

    let mut out = Vec::with_capacity(raw.len() + 1);
    out.push(random_byte);
    for b in raw {
        out.push(b ^ random_byte);
    }
    Some(base64::engine::general_purpose::STANDARD.encode(out))
}
