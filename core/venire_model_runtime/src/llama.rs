//! In-process llama.cpp GGUF runtime (feature `llama`). One backend per process;
//! the model lives in an `IdleSlot` and is dropped after idle; a fresh context is
//! created per call so no context borrows outlive the slot lock.

use std::{num::NonZeroU32, path::Path, sync::OnceLock, time::Duration};

use llama_cpp_2::{
    context::params::LlamaContextParams,
    llama_backend::LlamaBackend,
    llama_batch::LlamaBatch,
    model::{LlamaChatMessage, LlamaModel, params::LlamaModelParams},
    sampling::LlamaSampler,
};

use crate::{Error, IdleSlot, ModelStore, Result};

static BACKEND: OnceLock<std::result::Result<LlamaBackend, String>> = OnceLock::new();

fn backend() -> Result<&'static LlamaBackend> {
    BACKEND
        .get_or_init(|| LlamaBackend::init().map_err(|e| e.to_string()))
        .as_ref()
        .map_err(|e| Error::Load(e.clone()))
}

pub struct GgufRuntime {
    slot: IdleSlot<LlamaModel>,
    n_ctx: u32,
    max_new_tokens: usize,
}

impl GgufRuntime {
    pub fn new(idle: Duration) -> Self {
        Self {
            slot: IdleSlot::new(idle),
            n_ctx: 4096,
            max_new_tokens: 1024,
        }
    }

    pub fn sweep(&self) -> bool {
        self.slot.sweep()
    }

    pub fn unload(&self) {
        self.slot.unload()
    }

    fn load(path: &Path) -> Result<LlamaModel> {
        LlamaModel::load_from_file(backend()?, path, &LlamaModelParams::default())
            .map_err(|e| Error::Load(e.to_string()))
    }

    /// Chat-style generation using the model's own template (system + user).
    pub fn chat(
        &self,
        store: &ModelStore,
        model_id: &str,
        system: &str,
        user: &str,
    ) -> Result<String> {
        let path = store.path_of(model_id)?;
        self.slot.with(
            model_id,
            || Self::load(&path),
            |model| self.generate(model, system, user),
        )?
    }

    fn generate(&self, model: &LlamaModel, system: &str, user: &str) -> Result<String> {
        let err = |e: &dyn std::fmt::Display| Error::Load(e.to_string());
        let template = model.chat_template(None).map_err(|e| err(&e))?;
        let messages = [
            LlamaChatMessage::new("system".into(), system.into()).map_err(|e| err(&e))?,
            LlamaChatMessage::new("user".into(), user.into()).map_err(|e| err(&e))?,
        ];
        let prompt = model
            .apply_chat_template(&template, &messages, true)
            .map_err(|e| err(&e))?;
        let vocab = model.vocab();
        // Template already carries BOS/special markers; parse them, don't re-add.
        let tokens = vocab.tokenize(prompt.as_bytes(), false, true);
        if tokens.is_empty() || tokens.len() + self.max_new_tokens > self.n_ctx as usize {
            return Err(Error::Invalid("text too long for model context"));
        }
        let params = LlamaContextParams::default().with_n_ctx(NonZeroU32::new(self.n_ctx));
        let mut ctx = model.new_context(backend()?, params).map_err(|e| err(&e))?;
        let mut batch = LlamaBatch::new(tokens.len().max(512), 1);
        let last = tokens.len() as i32 - 1;
        for (i, t) in tokens.iter().enumerate() {
            batch
                .add(*t, i as i32, &[0], i as i32 == last)
                .map_err(|e| err(&e))?;
        }
        ctx.decode(&mut batch).map_err(|e| err(&e))?;
        let mut sampler = LlamaSampler::greedy();
        let mut pos = batch.n_tokens();
        let mut bytes = Vec::new();
        for _ in 0..self.max_new_tokens {
            let token = sampler.sample(&ctx, batch.n_tokens() - 1);
            sampler.accept(token);
            if vocab.is_eog(token) {
                break;
            }
            bytes.extend(vocab.token_to_piece(token, false, None));
            batch.clear();
            batch.add(token, pos, &[0], true).map_err(|e| err(&e))?;
            pos += 1;
            ctx.decode(&mut batch).map_err(|e| err(&e))?;
        }
        let out = String::from_utf8_lossy(&bytes).trim().to_owned();
        if out.is_empty() {
            Err(Error::Load("empty generation".into()))
        } else {
            Ok(out)
        }
    }
}
