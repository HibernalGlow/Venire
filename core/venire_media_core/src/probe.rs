//! Bounded original-file inspection. Never return URLs, headers or server bodies in errors.
#[cfg(feature = "http-probe")]
const LIMIT: usize = 512;

pub fn classify(content_type: &str, prefix: &[u8]) -> &'static str {
    let mime = content_type
        .split(';')
        .next()
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();
    let text = prefix.trim_ascii_start();
    if mime == "text/html" || text.starts_with(b"<") || text.starts_with(b"{") {
        return "unknown";
    }
    if prefix.starts_with(b"\x89PNG\r\n\x1a\n")
        || prefix.starts_with(b"\xff\xd8\xff")
        || prefix.get(8..12) == Some(b"WEBP")
        || matches!(prefix.get(8..12), Some(b"avif" | b"heic" | b"mif1"))
    {
        return "image";
    }
    if prefix.starts_with(b"GIF8")
        || prefix.get(4..8) == Some(b"ftyp")
        || prefix.starts_with(b"\x1aE\xdf\xa3")
        || prefix.get(8..12) == Some(b"AVI ")
        || text.starts_with(b"#EXTM3U")
        || mime.starts_with("video/")
        || matches!(
            mime.as_str(),
            "image/gif" | "application/vnd.apple.mpegurl" | "application/x-mpegurl"
        )
    {
        return "video";
    }
    if mime.starts_with("image/") {
        return "image";
    }
    "unknown"
}

#[cfg(feature = "http-probe")]
pub async fn inspect(src: &str, headers: &serde_json::Value) -> &'static str {
    use reqwest::{Client, header, redirect};
    use std::time::Duration;
    let Ok(url) = reqwest::Url::parse(src) else {
        return "unknown";
    };
    if !matches!(url.scheme(), "http" | "https")
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return "unknown";
    }
    let Ok(client) = Client::builder()
        .timeout(Duration::from_secs(8))
        .redirect(redirect::Policy::limited(4))
        .build()
    else {
        return "unknown";
    };
    let mut request = client.get(url).header(header::RANGE, "bytes=0-511");
    if let Some(map) = headers.as_object() {
        for (k, v) in map {
            if matches!(
                k.to_ascii_lowercase().as_str(),
                "referer" | "user-agent" | "origin" | "accept" | "authorization" | "cookie"
            ) && let Some(value) = v.as_str()
            {
                request = request.header(k.as_str(), value);
            }
        }
    }
    let Ok(mut response) = request.send().await else {
        return "unknown";
    };
    if matches!(response.status().as_u16(), 401 | 403 | 410) {
        return "expired";
    }
    if !response.status().is_success() {
        return "unknown";
    }
    let mime = response
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_owned();
    let mut prefix = Vec::with_capacity(LIMIT);
    while prefix.len() < LIMIT {
        match response.chunk().await {
            Ok(Some(bytes)) => {
                prefix.extend_from_slice(&bytes[..bytes.len().min(LIMIT - prefix.len())])
            }
            Ok(None) => break,
            Err(_) => return "unknown",
        }
        if prefix.len() >= 32 {
            break;
        }
    }
    if prefix.is_empty() {
        return "unknown";
    }
    classify(&mime, &prefix)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn response_and_signature() {
        assert_eq!(classify(" VIDEO/MP4; codecs=avc", b"data"), "video");
        assert_eq!(
            classify("application/octet-stream", b"\0\0\0\x18ftypisom"),
            "video"
        );
        assert_eq!(classify("", b"\x1aE\xdf\xa3"), "video");
        assert_eq!(classify("", b"GIF89a"), "video");
        assert_eq!(classify("", b"\0\0\0\x18ftypavif"), "image");
        assert_eq!(classify("video/mp4", b"  <!doctype html>"), "unknown");
        assert_eq!(classify("text/html", b"login"), "unknown");
        assert_eq!(classify("", b"unknown"), "unknown");
    }
}
