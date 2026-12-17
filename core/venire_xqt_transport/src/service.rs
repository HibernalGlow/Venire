//! Mirrors Flare's `XQTService.kt`: HTTP client, authentication headers,
//! `x-client-transaction-id`, proxy handling, and GraphQL/REST request helpers.

use reqwest::header::{AUTHORIZATION, COOKIE, HeaderMap, HeaderValue, USER_AGENT};
use reqwest::{Client, Method, StatusCode};
use serde_json::{Value, json};
use url::Url;
use venire_social_core::{XRequestSession, XTransportError};

use crate::query_ids::{BEARER_TOKEN, api_url, caps_url, upload_url};
use crate::transaction_id::TransactionIdGenerator;

const CHROME_UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Safari/537.36";

#[derive(Debug, Clone)]
pub struct XqtService {
    client: Client,
    tx_gen: TransactionIdGenerator,
}

impl XqtService {
    pub fn new(proxy: Option<&str>) -> Result<Self, XTransportError> {
        let mut builder = Client::builder().user_agent(CHROME_UA);
        if let Some(proxy_url) = proxy.map(str::trim).filter(|s| !s.is_empty()) {
            let parsed = reqwest::Proxy::all(proxy_url).map_err(|_| XTransportError::Request)?;
            builder = builder.proxy(parsed);
        }
        let client = builder.build().map_err(|_| XTransportError::Request)?;
        Ok(Self {
            client,
            tx_gen: TransactionIdGenerator::new(),
        })
    }

    pub fn client(&self) -> &Client {
        &self.client
    }

    async fn build_headers(
        &self,
        session: &XRequestSession,
        method: &Method,
        url: &str,
    ) -> Result<HeaderMap, XTransportError> {
        let mut headers = HeaderMap::new();
        headers.insert(
            AUTHORIZATION,
            HeaderValue::from_str(&format!("Bearer {BEARER_TOKEN}"))
                .map_err(|_| XTransportError::Request)?,
        );
        headers.insert(USER_AGENT, HeaderValue::from_static(CHROME_UA));
        headers.insert("x-twitter-client-language", HeaderValue::from_static("zh-cn"));
        headers.insert("x-twitter-active-user", HeaderValue::from_static("yes"));
        headers.insert("x-twitter-auth-type", HeaderValue::from_static("OAuth2Session"));
        headers.insert(
            "sec-ch-ua",
            HeaderValue::from_static(
                "\"Chromium\";v=\"116\", \"Not)A;Brand\";v=\"24\", \"Google Chrome\";v=\"116\"",
            ),
        );
        headers.insert("sec-ch-ua-mobile", HeaderValue::from_static("?0"));
        headers.insert("sec-fetch-dest", HeaderValue::from_static("empty"));
        headers.insert("sec-fetch-mode", HeaderValue::from_static("cors"));
        headers.insert("sec-fetch-site", HeaderValue::from_static("same-origin"));
        headers.insert("sec-ch-ua-platform", HeaderValue::from_static("\"Windows\""));

        let ct0 = session.ct0();
        let auth_token = session.auth_token();
        headers.insert(
            "x-csrf-token",
            HeaderValue::from_str(ct0).map_err(|_| XTransportError::AuthenticationRequired)?,
        );
        let cookie_val = format!("auth_token={auth_token}; ct0={ct0}");
        headers.insert(
            COOKIE,
            HeaderValue::from_str(&cookie_val)
                .map_err(|_| XTransportError::AuthenticationRequired)?,
        );

        if let Ok(parsed) = Url::parse(url)
            && let Some(tx_id) = self
                .tx_gen
                .generate(&self.client, method.as_str(), parsed.path())
                .await
            && let Ok(val) = HeaderValue::from_str(&tx_id)
        {
            headers.insert("x-client-transaction-id", val);
        }

        Ok(headers)
    }

    pub async fn graphql_get(
        &self,
        session: &XRequestSession,
        query_id: &str,
        operation: &str,
        variables: &Value,
        features: Option<&Value>,
        field_toggles: Option<&Value>,
    ) -> Result<Value, XTransportError> {
        let base = api_url(&format!("graphql/{query_id}/{operation}"));
        let mut query = vec![("variables", variables.to_string())];
        if let Some(f) = features {
            query.push(("features", f.to_string()));
        }
        if let Some(t) = field_toggles {
            query.push(("fieldToggles", t.to_string()));
        }
        self.send_json(session, Method::GET, &base, Some(&query), None, false)
            .await
    }

    pub async fn graphql_post(
        &self,
        session: &XRequestSession,
        query_id: &str,
        operation: &str,
        variables: Value,
        features: Option<Value>,
        is_write: bool,
    ) -> Result<Value, XTransportError> {
        let url = api_url(&format!("graphql/{query_id}/{operation}"));
        let mut body = json!({
            "queryId": query_id,
            "variables": variables,
        });
        if let Some(f) = features {
            body["features"] = f;
        }
        self.send_json(session, Method::POST, &url, None, Some(body), is_write)
            .await
    }

    pub async fn rest_get(
        &self,
        session: &XRequestSession,
        path: &str,
        query: &[(&str, String)],
    ) -> Result<Value, XTransportError> {
        let url = api_url(path);
        self.send_json(session, Method::GET, &url, Some(query), None, false)
            .await
    }

    pub async fn rest_post_form(
        &self,
        session: &XRequestSession,
        path: &str,
        form: &[(&str, String)],
        is_write: bool,
    ) -> Result<Value, XTransportError> {
        let url = api_url(path);
        self.send_form(session, &url, form, is_write).await
    }

    pub async fn rest_post_json(
        &self,
        session: &XRequestSession,
        path: &str,
        body: Value,
        is_write: bool,
    ) -> Result<Value, XTransportError> {
        let url = api_url(path);
        self.send_json(session, Method::POST, &url, None, Some(body), is_write)
            .await
    }

    pub async fn caps_post_form(
        &self,
        session: &XRequestSession,
        path: &str,
        form: &[(&str, String)],
    ) -> Result<Value, XTransportError> {
        let url = caps_url(path);
        self.send_form(session, &url, form, true).await
    }

    pub async fn upload_post_form(
        &self,
        session: &XRequestSession,
        path: &str,
        form: &[(&str, String)],
    ) -> Result<Value, XTransportError> {
        let url = upload_url(path);
        self.send_form(session, &url, form, true).await
    }

    pub async fn upload_get(
        &self,
        session: &XRequestSession,
        path: &str,
        query: &[(&str, String)],
    ) -> Result<Value, XTransportError> {
        let url = upload_url(path);
        self.send_json(session, Method::GET, &url, Some(query), None, false)
            .await
    }

    async fn send_json(
        &self,
        session: &XRequestSession,
        method: Method,
        url: &str,
        query: Option<&[(&str, String)]>,
        body: Option<Value>,
        is_write: bool,
    ) -> Result<Value, XTransportError> {
        let headers = self.build_headers(session, &method, url).await?;
        let mut req = self.client.request(method, url).headers(headers);
        if let Some(q) = query {
            req = req.query(q);
        }
        if let Some(b) = body {
            req = req.json(&b);
        }
        let resp = req
            .send()
            .await
            .map_err(|_| if is_write { XTransportError::ResultUnknown } else { XTransportError::Request })?;
        decode_response(resp, is_write).await
    }

    async fn send_form(
        &self,
        session: &XRequestSession,
        url: &str,
        form: &[(&str, String)],
        is_write: bool,
    ) -> Result<Value, XTransportError> {
        let headers = self.build_headers(session, &Method::POST, url).await?;
        let resp = self
            .client
            .post(url)
            .headers(headers)
            .form(form)
            .send()
            .await
            .map_err(|_| if is_write { XTransportError::ResultUnknown } else { XTransportError::Request })?;
        decode_response(resp, is_write).await
    }
}

async fn decode_response(
    resp: reqwest::Response,
    is_write: bool,
) -> Result<Value, XTransportError> {
    let status = resp.status();
    let text = resp
        .text()
        .await
        .map_err(|_| if is_write { XTransportError::ResultUnknown } else { XTransportError::Request })?;
    let parsed = serde_json::from_str::<Value>(&text).unwrap_or(Value::Null);

    // Mirrors Flare XQTHeaderPlugin: code 215 or HTTP 401/403 -> auth/permission error
    if let Some(code) = parsed
        .pointer("/errors/0/code")
        .and_then(Value::as_i64)
    {
        if code == 215 || code == 32 || code == 64 {
            return Err(XTransportError::AuthenticationRequired);
        }
        if code == 88 {
            return Err(XTransportError::RateLimited);
        }
    }

    match status {
        StatusCode::UNAUTHORIZED => Err(XTransportError::AuthenticationRequired),
        StatusCode::FORBIDDEN => Err(XTransportError::PermissionDenied),
        StatusCode::TOO_MANY_REQUESTS => Err(XTransportError::RateLimited),
        s if s.is_server_error() => Err(if is_write {
            XTransportError::ResultUnknown
        } else {
            XTransportError::Request
        }),
        s if !s.is_success() => Err(XTransportError::Request),
        _ => Ok(parsed),
    }
}
