//! Platform effects for PtiloBackend.dispatchJson. No plan, preferences, or
//! credential cache here. Scheduling and fallback stay in the existing core.
//!
//! translation.capabilities {} -> {apple,cloud,baidu,microsoft} (booleans)
//! translation.credentials.set {provider,account,key} -> {configured:true}
//! translation.apple {source,target,texts} -> {texts}
//! translation.translate accepts useStoredCredentials:true on plan providers.
//! All replies use the engine's {ok,data} or {ok,error} envelope.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

#[cfg(target_os = "macos")]
mod macos;
#[cfg(test)]
mod tests;

#[derive(Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
#[repr(i32)]
enum Provider {
    Baidu = 1,
    Microsoft = 2,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Credentials {
    #[serde(default)]
    account: String,
    key: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SetCredentials {
    provider: Provider,
    #[serde(default)]
    account: String,
    key: String,
}

#[derive(Serialize, Deserialize)]
struct Batch {
    source: String,
    target: String,
    texts: Vec<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Failure {
    Argument,
    AsyncRequired,
    Unavailable,
    NotInstalled,
    Unsupported,
    #[cfg(target_os = "macos")]
    Apple,
    #[cfg(target_os = "macos")]
    Timeout,
    InvalidResponse,
    Credentials,
    StoreUnavailable,
    #[cfg(target_os = "macos")]
    StoreLocked,
    #[cfg(target_os = "macos")]
    StoreEntitlement,
}

impl Failure {
    fn envelope(self) -> String {
        use Failure::*;
        let (code, message, retryable) = match self {
            Argument => ("INVALID_ARGUMENT", "Invalid translation parameters", false),
            AsyncRequired => ("ASYNC_REQUIRED", "Use PtiloBackend.dispatchJson", false),
            Unavailable => (
                "TRANSLATION_UNAVAILABLE",
                "Apple translation requires macOS 26 and a compatible build",
                false,
            ),
            NotInstalled => (
                "TRANSLATION_NOT_INSTALLED",
                "Apple language pack is not installed",
                false,
            ),
            Unsupported => (
                "TRANSLATION_UNSUPPORTED_LANGUAGE",
                "Unsupported Apple language pair",
                false,
            ),
            #[cfg(target_os = "macos")]
            Apple => (
                "TRANSLATION_PROVIDER_ERROR",
                "Apple translation failed",
                true,
            ),
            #[cfg(target_os = "macos")]
            Timeout => ("TRANSLATION_TIMEOUT", "Apple translation timed out", true),
            InvalidResponse => (
                "TRANSLATION_INVALID_RESPONSE",
                "Invalid translation response",
                true,
            ),
            Credentials => (
                "TRANSLATION_CREDENTIALS",
                "Translation credentials are missing or invalid",
                false,
            ),
            StoreUnavailable => (
                "TRANSLATION_STORAGE_UNAVAILABLE",
                "Secure storage unavailable",
                false,
            ),
            #[cfg(target_os = "macos")]
            StoreLocked => (
                "TRANSLATION_STORAGE_LOCKED",
                "Keychain access requires user interaction",
                true,
            ),
            #[cfg(target_os = "macos")]
            StoreEntitlement => (
                "TRANSLATION_STORAGE_ENTITLEMENT",
                "Keychain entitlement unavailable",
                false,
            ),
        };
        json!({"ok":false,"error":{"code":code,"message":message,"retryable":retryable}})
            .to_string()
    }
}

type Result<T> = std::result::Result<T, Failure>;

trait Platform {
    fn apple_available(&self) -> bool;
    fn apple(&self, batch: &Batch) -> Result<Vec<String>>;
    fn configured(&self, provider: Provider) -> Result<bool>;
    fn read(&self, provider: Provider) -> Result<Credentials>;
    fn write(&self, provider: Provider, credentials: &Credentials) -> Result<()>;
}

struct Host;

#[cfg(not(target_os = "macos"))]
impl Platform for Host {
    fn apple_available(&self) -> bool {
        false
    }
    fn apple(&self, _: &Batch) -> Result<Vec<String>> {
        Err(Failure::Unavailable)
    }
    fn configured(&self, _: Provider) -> Result<bool> {
        Err(Failure::StoreUnavailable)
    }
    fn read(&self, _: Provider) -> Result<Credentials> {
        Err(Failure::StoreUnavailable)
    }
    fn write(&self, _: Provider, _: &Credentials) -> Result<()> {
        Err(Failure::StoreUnavailable)
    }
}

pub(super) fn dispatch(method: &str, params: &str, on_worker: bool) -> Option<String> {
    let name = method.strip_prefix("translation.")?;
    match name {
        "capabilities" | "credentials.set" | "apple" | "translate" => Some(
            route(&Host, name, params, on_worker, |body| {
                super::dispatch_blocking_raw(method, body)
            })
            .unwrap_or_else(Failure::envelope),
        ),
        _ => None,
    }
}

fn route(
    host: &impl Platform,
    name: &str,
    params: &str,
    on_worker: bool,
    forward: impl FnOnce(&str) -> String,
) -> Result<String> {
    if name == "translate" {
        return translate(host, params, on_worker, forward);
    }
    if !on_worker {
        return Err(Failure::AsyncRequired);
    }
    let data = match name {
        "capabilities" => {
            let baidu = host.configured(Provider::Baidu);
            let microsoft = host.configured(Provider::Microsoft);
            json!({
                "apple":host.apple_available(),
                "cloud":baidu.is_ok() || microsoft.is_ok(),
                "baidu":baidu.unwrap_or(false),
                "microsoft":microsoft.unwrap_or(false)
            })
        }
        "credentials.set" => {
            let SetCredentials {
                provider,
                account,
                key,
            } = serde_json::from_str(params).map_err(|_| Failure::Argument)?;
            let credentials = Credentials {
                account: account.trim().into(),
                key: key.trim().into(),
            };
            if !credentials.valid(provider) {
                return Err(Failure::Argument);
            }
            host.write(provider, &credentials)?;
            json!({"configured":true})
        }
        "apple" => {
            let batch = serde_json::from_str(params).map_err(|_| Failure::Argument)?;
            json!({"texts":apple(host, batch)?})
        }
        _ => return Err(Failure::Argument),
    };
    Ok(json!({"ok":true,"data":data}).to_string())
}

impl Credentials {
    fn valid(&self, provider: Provider) -> bool {
        let token =
            |s: &str| !s.is_empty() && s.len() <= 512 && s.bytes().all(|b| b.is_ascii_graphic());
        token(&self.key)
            && match provider {
                Provider::Baidu => token(&self.account),
                Provider::Microsoft => {
                    self.account.len() <= 64
                        && self
                            .account
                            .bytes()
                            .all(|b| b.is_ascii_alphanumeric() || b == b'-')
                }
            }
    }

    // Construct a closed provider object. Never mix stored secrets with
    // caller-supplied credentials, region overrides, URLs or model options.
    fn into_provider(self, provider: Provider) -> Result<Value> {
        if !self.valid(provider) {
            return Err(Failure::Credentials);
        }
        Ok(match provider {
            Provider::Baidu => json!({"provider":"baidu","appId":self.account,"secret":self.key}),
            Provider::Microsoft if self.account.is_empty() => {
                json!({"provider":"microsoft","key":self.key})
            }
            Provider::Microsoft => {
                json!({"provider":"microsoft","key":self.key,"region":self.account})
            }
        })
    }
}

fn translate(
    host: &impl Platform,
    params: &str,
    on_worker: bool,
    forward: impl FnOnce(&str) -> String,
) -> Result<String> {
    // Ordinary calls need no JSON copy or Keychain work. Escaped property
    // names still go through the parser before deciding whether to enrich.
    if !params.contains("useStoredCredentials") && !params.contains("\\u") {
        return Ok(forward(params));
    }
    let mut plan: Value = serde_json::from_str(params).map_err(|_| Failure::Argument)?;
    if plan.get("useStoredCredentials").is_some() {
        return Err(Failure::Argument);
    }
    let Some(providers) = plan.get_mut("providers").and_then(Value::as_array_mut) else {
        return Ok(forward(params));
    };
    if providers.len() > 8 {
        return Err(Failure::Argument);
    }
    let mut injected = false;
    for entry in providers {
        match entry.get("useStoredCredentials") {
            None | Some(Value::Bool(false)) => continue,
            Some(Value::Bool(true)) => (),
            _ => return Err(Failure::Argument),
        }
        if !on_worker {
            return Err(Failure::AsyncRequired);
        }
        let provider: Provider =
            serde_json::from_value(entry["provider"].clone()).map_err(|_| Failure::Argument)?;
        *entry = host.read(provider)?.into_provider(provider)?;
        injected = true;
    }
    if !injected {
        return Ok(forward(params));
    }
    // The only consumer of this transient JSON is the existing translation RPC.
    // Do not pass enriched arguments through the general cache or into diagnostics.
    let payload = plan.to_string();
    drop(plan);
    let response = forward(&payload);
    filtered_reply(&response)
}

fn filtered_reply(raw: &str) -> Result<String> {
    // Drop any extra fields or free-form diagnostics from older engine dylibs.
    #[derive(Deserialize, Serialize)]
    struct Fields {
        texts: Vec<Option<String>>,
        providers: Vec<Option<usize>>,
    }
    let mut reply: Value = serde_json::from_str(raw).map_err(|_| Failure::InvalidResponse)?;
    match reply["ok"].as_bool() {
        Some(true) => {
            let fields: Fields = serde_json::from_value(reply["data"].take())
                .map_err(|_| Failure::InvalidResponse)?;
            if fields.texts.len() != fields.providers.len() {
                return Err(Failure::InvalidResponse);
            }
            Ok(json!({"ok":true,"data":fields}).to_string())
        }
        Some(false) => {
            let code = match reply["error"]["code"].as_str() {
                Some(
                    code @ ("INVALID_ARGUMENT"
                    | "TRANSLATION_INVALID_RESPONSE"
                    | "TRANSLATION_CREDENTIALS"
                    | "TRANSLATION_RATE_LIMITED"
                    | "TRANSLATION_UNSUPPORTED_LANGUAGE"
                    | "TRANSLATION_PROVIDER_ERROR"
                    | "TRANSLATION_UNAVAILABLE"
                    | "BACKEND_UNAVAILABLE"),
                ) => code,
                _ => "TRANSLATION_PROVIDER_ERROR",
            };
            let retryable = reply["error"]["retryable"].as_bool().unwrap_or(false);
            Ok(json!({"ok":false,"error":{"code":code,"message":"Translation request failed","retryable":retryable}}).to_string())
        }
        None => Err(Failure::InvalidResponse),
    }
}

fn apple_tag(raw: &str) -> Result<String> {
    let tag = raw.trim().replace('_', "-");
    if tag.len() > 35
        || tag
            .split('-')
            .any(|s| s.is_empty() || !s.bytes().all(|b| b.is_ascii_alphanumeric()))
    {
        return Err(Failure::Argument);
    }
    Ok(match tag.to_ascii_lowercase().as_str() {
        "zh-cn" | "zh-sg" | "zh-hans-cn" | "zh-hans-sg" => "zh-Hans".into(),
        "zh-tw" | "zh-hk" | "zh-mo" | "zh-hant-tw" | "zh-hant-hk" | "zh-hant-mo" => {
            "zh-Hant".into()
        }
        "auto" => return Err(Failure::Unsupported),
        _ => tag,
    })
}

fn apple(host: &impl Platform, mut batch: Batch) -> Result<Vec<String>> {
    if !host.apple_available() {
        return Err(Failure::Unavailable);
    }
    if batch.texts.len() > 256 || batch.texts.iter().map(String::len).sum::<usize>() > 128 * 1024 {
        return Err(Failure::Argument);
    }
    batch.source = apple_tag(&batch.source)?;
    batch.target = apple_tag(&batch.target)?;
    if batch.source.eq_ignore_ascii_case(&batch.target) || batch.texts.is_empty() {
        return Ok(batch.texts);
    }
    // As in AppleSystemTranslator, only the installed-source session is
    // authoritative. A stale LanguageAvailability snapshot must never veto it.
    let texts = match host.apple(&batch) {
        Err(Failure::NotInstalled) => {
            std::thread::sleep(std::time::Duration::from_millis(300));
            host.apple(&batch)?
        }
        other => other?,
    };
    if texts.len() != batch.texts.len() {
        return Err(Failure::InvalidResponse);
    }
    Ok(texts)
}
