//! Bounded, ordered detail translation. Each segment gets one initial engine;
//! only a failed segment is sent to another explicitly configured engine.

use std::future::Future;
use std::sync::atomic::{AtomicBool, Ordering};

use futures_util::{StreamExt, stream};
use serde::Deserialize;
use tokio::sync::Semaphore;
use unicode_segmentation::UnicodeSegmentation;

use crate::{Error, Provider, Request, Translator, validate_input};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TranslationPlan {
    /// Default engine first, followed by fallbacks in user-defined order.
    providers: Vec<Provider>,
    /// Optional leading engines, by index into `providers`, used round-robin.
    #[serde(default)]
    parallel_providers: Vec<usize>,
    concurrency: usize,
    /// Maximum graphemes per chunk; zero retains whole fields.
    segment_chars: usize,
    source: Option<String>,
    target: String,
    texts: Vec<String>,
}

impl Translator {
    /// A null slot means at least one segment of that field could not be translated.
    /// The provider index identifies the first engine that produced a segment.
    pub async fn translate_plan(
        &self,
        plan: &TranslationPlan,
    ) -> Result<Vec<Option<(String, Option<usize>)>>, Error> {
        plan.run(|index, text| {
            let request = Request {
                provider: plan.providers[index].clone(),
                source: plan.source.clone(),
                target: plan.target.clone(),
                texts: vec![text.to_owned()],
            };
            async move {
                let texts = self.translate(&request).await?;
                texts.into_iter().next().ok_or(Error::InvalidResponse)
            }
        })
        .await
    }
}

impl TranslationPlan {
    async fn run<'a, F, Fut>(
        &'a self,
        translate: F,
    ) -> Result<Vec<Option<(String, Option<usize>)>>, Error>
    where
        F: Fn(usize, &'a str) -> Fut,
        Fut: Future<Output = Result<String, Error>>,
    {
        validate_input(self.source.as_deref(), &self.target, &self.texts)?;
        if self.providers.is_empty()
            || self.providers.len() > 8
            || !(1..=8).contains(&self.concurrency)
            || (self.segment_chars != 0 && !(64..=2000).contains(&self.segment_chars))
            || self
                .parallel_providers
                .iter()
                .any(|i| *i >= self.providers.len())
            || self.parallel_providers.len() > self.providers.len()
            || self
                .parallel_providers
                .iter()
                .enumerate()
                .any(|(i, p)| self.parallel_providers[..i].contains(p))
        {
            return Err(Error::Invalid("invalid translation plan"));
        }

        let segmented: Vec<_> = self
            .texts
            .iter()
            .map(|text| segments(text, self.segment_chars))
            .collect();
        let mut fields: Vec<Vec<Option<(String, Option<usize>)>>> = segmented
            .iter()
            .map(|parts| {
                parts
                    .iter()
                    .map(|part| {
                        if part.trim().is_empty() {
                            Some(((*part).to_owned(), None))
                        } else {
                            None
                        }
                    })
                    .collect::<Vec<_>>()
            })
            .collect();
        let jobs: Vec<_> = segmented
            .into_iter()
            .enumerate()
            .flat_map(|(field, parts)| {
                parts
                    .into_iter()
                    .enumerate()
                    .filter(|(_, part)| !part.trim().is_empty())
                    .map(move |(segment, part)| (field, segment, part))
            })
            .collect();
        if jobs.len() > 2048 {
            return Err(Error::Invalid("too many translation segments"));
        }
        let disabled: Vec<_> = self
            .providers
            .iter()
            .map(|_| AtomicBool::new(false))
            .collect();
        let permits: Vec<_> = self
            .providers
            .iter()
            .map(|p| {
                // Avoid piling up requests on local inference or a rate-sensitive signed service.
                Semaphore::new(
                    if matches!(
                        p,
                        Provider::LocalModel { .. }
                            | Provider::Gguf { .. }
                            | Provider::Baidu { .. }
                    ) {
                        1
                    } else {
                        self.concurrency
                    },
                )
            })
            .collect();
        let mut pending = stream::iter(jobs.into_iter().enumerate())
            .map(|(job, (field, segment, part))| {
                let (translate, permits, disabled) = (&translate, &permits, &disabled);
                async move {
                    let primary = if self.parallel_providers.is_empty() || self.concurrency == 1 {
                        0
                    } else {
                        self.parallel_providers[job % self.parallel_providers.len()]
                    };
                    let text = part.trim();
                    let mut error = None;
                    for index in std::iter::once(primary)
                        .chain((0..self.providers.len()).filter(|&i| i != primary))
                    {
                        let _permit = permits[index]
                            .acquire()
                            .await
                            .expect("plan semaphore is never closed");
                        if disabled[index].load(Ordering::Relaxed) {
                            continue;
                        }
                        match translate(index, text).await.and_then(|value| {
                            if value.trim().is_empty() {
                                Err(Error::InvalidResponse)
                            } else {
                                Ok(value)
                            }
                        }) {
                            Ok(value) => {
                                let prefix = &part[..part.len() - part.trim_start().len()];
                                let suffix = &part[part.trim_end().len()..];
                                return (
                                    field,
                                    segment,
                                    Ok((format!("{prefix}{}{suffix}", value.trim()), Some(index))),
                                );
                            }
                            Err(reason) => {
                                if matches!(
                                    reason,
                                    Error::Credentials
                                        | Error::UnsupportedLanguage
                                        | Error::RateLimited
                                        | Error::Http(401 | 403 | 429)
                                ) {
                                    disabled[index].store(true, Ordering::Relaxed);
                                }
                                error.get_or_insert(reason);
                            }
                        }
                    }
                    (field, segment, Err(error.unwrap_or(Error::Transport)))
                }
            })
            .buffer_unordered(self.concurrency);
        let mut first_error = None;
        while let Some((field, segment, result)) = pending.next().await {
            match result {
                Ok(text) => fields[field][segment] = Some(text),
                Err(error) => {
                    first_error.get_or_insert(error);
                }
            }
        }
        let fields: Vec<Option<(String, Option<usize>)>> = fields
            .into_iter()
            .map(|parts| {
                let mut text = String::new();
                let mut provider = None;
                for part in parts {
                    let (value, used) = part?;
                    text.push_str(&value);
                    provider = provider.or(used);
                }
                Some((text, provider))
            })
            .collect();
        if !fields
            .iter()
            .flatten()
            .any(|(text, _)| !text.trim().is_empty())
        {
            if let Some(error) = first_error {
                return Err(error);
            }
        }
        Ok(fields)
    }
}

fn segments(text: &str, limit: usize) -> Vec<&str> {
    if limit == 0 || text.trim().is_empty() {
        return vec![text];
    }
    let mut parts = Vec::new();
    for line in text.split_inclusive('\n') {
        let mut remaining = line;
        while !remaining.is_empty() {
            let mut sentence = None;
            let mut word = None;
            let mut cut = remaining.len();
            for (n, (offset, grapheme)) in remaining.grapheme_indices(true).enumerate() {
                if n == limit {
                    cut = sentence.or(word).unwrap_or(offset);
                    break;
                }
                if n >= limit / 2 {
                    let end = offset + grapheme.len();
                    if grapheme.ends_with(['。', '！', '？', '.', '!', '?', '；', ';']) {
                        sentence = Some(end);
                    } else if grapheme.chars().all(char::is_whitespace) {
                        word = Some(end);
                    }
                }
            }
            let (head, tail) = remaining.split_at(cut);
            parts.push(head);
            remaining = tail;
        }
    }
    parts
}

#[cfg(test)]
mod tests;
