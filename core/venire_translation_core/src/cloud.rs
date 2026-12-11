use super::{Error, Provider, Request, Translator, Url, bounded_response, translated};
use md5::{Digest, Md5};
use reqwest::header::HeaderValue;
use serde::Deserialize;
use serde_json::{Value, json};
use std::{
    fmt,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

#[derive(Clone, Deserialize)]
#[serde(transparent)]
pub struct Secret(String);

impl fmt::Debug for Secret {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("[redacted]")
    }
}

impl Secret {
    fn validate(&self) -> Result<&str, Error> {
        let value = self.0.trim();
        if value.is_empty() || value.len() > 512 || !value.bytes().all(|b| b.is_ascii_graphic()) {
            return Err(Error::Credentials);
        }
        Ok(value)
    }
}

#[derive(Clone, Debug, Default, Deserialize)]
pub enum IndexModel {
    #[default]
    #[serde(rename = "Index-Translate-2B")]
    TwoB,
    #[serde(rename = "Index-Translate-9B")]
    NineB,
    #[serde(rename = "Index-Translate-35B-A3B")]
    ThirtyFiveB,
}

impl IndexModel {
    fn id(&self) -> &'static str {
        match self {
            Self::TwoB => "Index-Translate-2B",
            Self::NineB => "Index-Translate-9B",
            Self::ThirtyFiveB => "Index-Translate-35B-A3B",
        }
    }
}

pub(super) struct Endpoints<'a> {
    pub baidu: &'a str,
    pub index: &'a str,
    pub microsoft: &'a str,
}

impl Endpoints<'static> {
    pub const PUBLIC: Self = Self {
        baidu: "https://fanyi-api.baidu.com/api/trans/vip/translate",
        index: "https://index-translate.bilibili.com/v1/chat/completions",
        microsoft: "https://api.cognitive.microsofttranslator.com/translate",
    };
}

impl Translator {
    pub(super) async fn translate_cloud(
        &self,
        request: &Request,
        urls: &Endpoints<'_>,
    ) -> Option<Result<Vec<String>, Error>> {
        Some(
            match &request.provider {
                Provider::Baidu { app_id, secret } => {
                    self.baidu(request, urls.baidu, app_id, secret).await
                }
                Provider::IndexTranslate {
                    model,
                    enable_thinking,
                } => {
                    self.index(request, urls.index, model, *enable_thinking)
                        .await
                }
                Provider::Microsoft { key, region } => {
                    self.microsoft(request, urls.microsoft, key, region.as_deref())
                        .await
                }
                _ => return None,
            }
            .map_err(|error| match error {
                Error::Http(401 | 403) => Error::Credentials,
                Error::Http(429) => Error::RateLimited,
                other => other,
            }),
        )
    }

    async fn baidu(
        &self,
        request: &Request,
        endpoint: &str,
        app_id: &Secret,
        secret: &Secret,
    ) -> Result<Vec<String>, Error> {
        let app_id = app_id.validate()?;
        let secret = secret.validate()?;
        let target = baidu_language(&request.target)?;
        let source = if let Some(from) = &request.source {
            if from.eq_ignore_ascii_case("auto") {
                "auto"
            } else {
                baidu_language(from)?
            }
        } else {
            "auto"
        };
        let client = self.client(false)?;
        let mut results = Vec::with_capacity(request.texts.len());
        for text in &request.texts {
            if text.trim().is_empty() {
                results.push(text.clone());
                continue;
            }
            let salt = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map_err(|_| Error::Transport)?
                .as_millis()
                .to_string();
            let mut digest = Md5::new();
            for value in [app_id, text, &salt, secret] {
                digest.update(value);
            }
            let sign = format!("{:x}", digest.finalize());
            let body = bounded_response(
                client
                    .post(endpoint)
                    .timeout(Duration::from_secs(15))
                    .form(&[
                        ("q", text.as_str()),
                        ("from", source),
                        ("to", target),
                        ("appid", app_id),
                        ("salt", &salt),
                        ("sign", &sign),
                    ]),
                256 * 1024,
            )
            .await?;
            results.push(baidu_response(&body)?);
        }
        Ok(results)
    }

    async fn index(
        &self,
        request: &Request,
        endpoint: &str,
        model: &IndexModel,
        thinking: bool,
    ) -> Result<Vec<String>, Error> {
        let target = index_language(&request.target)?;
        let client = self.client(false)?;
        let mut results = Vec::with_capacity(request.texts.len());
        for text in &request.texts {
            if text.trim().is_empty() {
                results.push(text.clone());
                continue;
            }
            let prompt = format!(
                "请将以下文本翻译为{target}，直接输出翻译结果，不要进行任何解释。\n\n{text}"
            );
            let body = bounded_response(
                client
                    .post(endpoint)
                    .header("User-Agent", "Index-Translate-Client/1.0")
                    .timeout(Duration::from_secs(120))
                    .json(&json!({"model": model.id(), "temperature": 0.0,
                    "max_tokens": 1024, "stream": false,
                    "chat_template_kwargs": {"enable_thinking": thinking},
                    "messages": [{"role": "user", "content": prompt}]})),
                256 * 1024,
            )
            .await?;
            results.push(index_response(&body)?);
        }
        Ok(results)
    }

    async fn microsoft(
        &self,
        request: &Request,
        endpoint: &str,
        key: &Secret,
        region: Option<&str>,
    ) -> Result<Vec<String>, Error> {
        let mut key = HeaderValue::from_str(key.validate()?).map_err(|_| Error::Credentials)?;
        key.set_sensitive(true);
        let region = region.map(str::trim).filter(|s| !s.is_empty());
        if region.is_some_and(|s| {
            s.len() > 64 || !s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
        }) {
            return Err(Error::Invalid("invalid Microsoft Translator region"));
        }
        let mut url = Url::parse(endpoint).map_err(|_| Error::Transport)?;
        {
            let mut query = url.query_pairs_mut();
            query.append_pair("api-version", "3.0");
            query.append_pair("to", microsoft_language(&request.target));
            if let Some(source) = request
                .source
                .as_deref()
                .filter(|s| !s.eq_ignore_ascii_case("auto"))
            {
                query.append_pair("from", microsoft_language(source));
            }
        }
        let client = self.client(false)?;
        let mut results = request.texts.clone();
        let mut pending = request
            .texts
            .iter()
            .enumerate()
            .filter(|(_, text)| !text.trim().is_empty())
            .peekable();
        while pending.peek().is_some() {
            let mut indices = Vec::new();
            let mut texts = Vec::new();
            let mut units = 0;
            while let Some(&(index, text)) = pending.peek() {
                let len = text.encode_utf16().count();
                if len > 50_000 {
                    return Err(Error::Invalid("Microsoft Translator text is too long"));
                }
                if units + len > 50_000 || texts.len() == 100 {
                    break;
                }
                units += len;
                indices.push(index);
                texts.push(json!({"Text": text}));
                pending.next();
            }
            let mut call = client
                .post(url.clone())
                .header("Ocp-Apim-Subscription-Key", key.clone());
            if let Some(region) = region {
                call = call.header("Ocp-Apim-Subscription-Region", region);
            }
            let body = bounded_response(call.json(&texts), 1024 * 1024).await?;
            let items = body
                .as_array()
                .filter(|items| items.len() == indices.len())
                .ok_or(Error::InvalidResponse)?;
            for (index, item) in indices.into_iter().zip(items) {
                results[index] = translated(item.pointer("/translations/0/text"))?;
            }
        }
        Ok(results)
    }
}

fn baidu_response(value: &Value) -> Result<String, Error> {
    if let Some(code) = value.get("error_code") {
        let code = code
            .as_u64()
            .and_then(|v| u32::try_from(v).ok())
            .or_else(|| code.as_str()?.parse().ok())
            .ok_or(Error::InvalidResponse)?;
        return Err(match code {
            52003 | 54001 | 54002 | 90107 => Error::Credentials,
            54003 | 54004 | 54005 => Error::RateLimited,
            58001 => Error::UnsupportedLanguage,
            other => Error::Provider(other),
        });
    }
    let parts = value
        .get("trans_result")
        .and_then(Value::as_array)
        .ok_or(Error::InvalidResponse)?
        .iter()
        .filter_map(|entry| entry.get("dst").and_then(Value::as_str))
        .filter(|part| !part.trim().is_empty())
        .collect::<Vec<_>>()
        .join("\n");
    translated(Some(&Value::String(parts)))
}

fn index_response(value: &Value) -> Result<String, Error> {
    let choice = value.pointer("/choices/0").ok_or(Error::InvalidResponse)?;
    if choice.get("finish_reason").and_then(Value::as_str) == Some("length") {
        return Err(Error::InvalidResponse);
    }
    let text = translated(choice.pointer("/message/content"))?;
    let answer = match text.rsplit_once("</think>") {
        Some((_, answer)) => answer.trim(),
        None if text.starts_with("<think>") => return Err(Error::InvalidResponse),
        None => return Ok(text),
    };
    if answer.is_empty() {
        Err(Error::InvalidResponse)
    } else {
        Ok(answer.to_owned())
    }
}

fn microsoft_language(language: &str) -> &str {
    match language.to_ascii_lowercase().as_str() {
        "zh" | "zh-cn" | "zh-sg" => "zh-Hans",
        "zh-tw" | "zh-hk" => "zh-Hant",
        "en-us" | "en-gb" => "en",
        "ja-jp" => "ja",
        "ko-kr" => "ko",
        _ => language,
    }
}

fn baidu_language(language: &str) -> Result<&'static str, Error> {
    Ok(match language.to_ascii_lowercase().as_str() {
        "zh" | "zh-cn" | "zh-hans" | "zh-sg" => "zh",
        "zh-tw" | "zh-hant" | "zh-hk" => "cht",
        "en" | "en-us" | "en-gb" => "en",
        "ja" | "ja-jp" => "jp",
        "ko" | "ko-kr" => "kor",
        "fr" => "fra",
        "es" => "spa",
        "ar" => "ara",
        "vi" => "vie",
        "it" => "it",
        "de" => "de",
        "pt" => "pt",
        "ru" => "ru",
        "nl" => "nl",
        "pl" => "pl",
        "tr" => "tr",
        "th" => "th",
        "id" => "id",
        _ => return Err(Error::UnsupportedLanguage),
    })
}

fn index_language(language: &str) -> Result<&'static str, Error> {
    Ok(match language.to_ascii_lowercase().as_str() {
        "zh" | "zh-cn" | "zh-hans" | "zh-sg" => "中文",
        "zh-tw" | "zh-hant" | "zh-hk" => "繁体中文",
        "en" | "en-us" | "en-gb" => "英语",
        "de" => "德语",
        "fr" => "法语",
        "es" => "西班牙语",
        "ja" | "ja-jp" => "日语",
        "ko" | "ko-kr" => "韩语",
        "pt" => "葡萄牙语",
        "ru" => "俄语",
        "ar" => "阿拉伯语",
        "it" => "意大利语",
        "nl" => "荷兰语",
        "pl" => "波兰语",
        "ro" => "罗马尼亚语",
        "sv" => "瑞典语",
        "tr" => "土耳其语",
        "hi" => "印地语",
        "vi" => "越南语",
        "th" => "泰语",
        "id" => "印尼语",
        "ms" => "马来语",
        "fil" => "菲律宾语",
        "uk" | "ukr-cyrl" => "乌克兰语",
        "fa" | "fas-arab" => "波斯语",
        "cs" | "ces-latn" => "捷克语",
        "el" | "ell-grek" => "希腊语",
        "da" | "dan-latn" => "丹麦语",
        "hu" | "hun-latn" => "匈牙利语",
        "fi" | "fin-latn" => "芬兰语",
        "nb" | "nob-latn" => "书面挪威语",
        "sk" | "slk-latn" => "斯洛伐克语",
        "bg" | "bul-cyrl" => "保加利亚语",
        _ => return Err(Error::UnsupportedLanguage),
    })
}
