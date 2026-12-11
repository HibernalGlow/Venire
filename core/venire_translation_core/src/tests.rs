use super::*;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpListener;

fn server(
    handler: impl FnOnce(String, String) -> Value + Send + 'static,
) -> (String, std::thread::JoinHandle<()>) {
    server_with_headers(move |request, _, body| handler(request, body))
}

fn server_with_headers(
    handler: impl FnOnce(String, String, String) -> Value + Send + 'static,
) -> (String, std::thread::JoinHandle<()>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = format!("http://{}", listener.local_addr().unwrap());
    let worker = std::thread::spawn(move || {
        let (mut socket, _) = listener.accept().unwrap();
        socket
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        let mut input = BufReader::new(&mut socket);
        let mut request = String::new();
        input.read_line(&mut request).unwrap();
        let mut length = 0;
        let mut headers = String::new();
        loop {
            let mut line = String::new();
            input.read_line(&mut line).unwrap();
            if line == "\r\n" || line.is_empty() {
                break;
            }
            headers.push_str(&line);
            if let Some(value) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                length = value.trim().parse().unwrap();
            }
        }
        let mut body = vec![0; length];
        input.read_exact(&mut body).unwrap();
        let body = handler(request, headers, String::from_utf8(body).unwrap()).to_string();
        write!(socket, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}", body.len()).unwrap();
    });
    (address, worker)
}

#[tokio::test]
async fn google_posts_cmp_form_and_preserves_blank_slots_and_segments() {
    let (url, worker) = server(|request, body| {
        assert!(request.starts_with("POST /translate_a/single "));
        assert_eq!(body, "client=gtx&sl=auto&tl=zh-CN&dt=t&q=hello+world");
        json!([[["你好，", "hello"], ["世界", "world"]]])
    });
    let request = serde_json::from_value(
        json!({"provider": "google", "target": "zh-CN", "texts": [" ", "hello world", ""]}),
    )
    .unwrap();
    let translated = Translator::default()
        .translate_with_google_url(&request, &format!("{url}/translate_a/single"))
        .await
        .unwrap();
    assert_eq!(translated, [" ", "你好，世界", ""]);
    worker.join().unwrap();
}

#[tokio::test]
async fn local_model_posts_to_loopback_openai_api() {
    let (url, worker) = server(|request, body| {
        assert!(request.starts_with("POST /v1/chat/completions "));
        let body: Value = serde_json::from_str(&body).unwrap();
        assert_eq!(body["model"], "Index-Translate-2B");
        assert_eq!(body["stream"], false);
        assert_eq!(body.pointer("/messages/1/content").unwrap(), "hello");
        assert!(
            body.pointer("/messages/0/content")
                .unwrap()
                .as_str()
                .unwrap()
                .contains("zh-CN")
        );
        json!({"choices": [{"message": {"content": "你好"}}]})
    });
    let request = serde_json::from_value(json!({"provider": "local_model", "baseUrl": format!("{url}/v1/"), "model": "Index-Translate-2B", "target": "zh-CN", "texts": ["hello"]})).unwrap();
    assert_eq!(
        Translator::default().translate(&request).await.unwrap(),
        ["你好"]
    );
    worker.join().unwrap();
}

#[test]
fn refuses_nonlocal_urls_and_malformed_translations() {
    for url in [
        "https://example.org/v1",
        "http://localhost.evil/v1",
        "http://attacker@localhost/v1",
        "http://localhost/v1?x=y",
    ] {
        assert!(local_endpoint(url).is_err(), "{url}");
    }
    assert_eq!(
        local_endpoint("http://localhost:8080/v1").unwrap().as_str(),
        "http://127.0.0.1:8080/v1/chat/completions"
    );
    assert!(local_endpoint("http://[::1]:8080/v1").is_ok());
    assert!(google_translation(json!([[[]]])).is_err());
    assert!(translated(Some(&json!("  "))).is_err());
}

async fn cloud_request(value: Value, server: &str) -> Result<Vec<String>, Error> {
    let request: Request = serde_json::from_value(value).unwrap();
    assert!(!format!("{:?}", request.provider).contains("test-private-key"));
    Translator::default()
        .translate_cloud(
            &request,
            &cloud::Endpoints {
                baidu: server,
                index: server,
                microsoft: server,
            },
        )
        .await
        .unwrap()
}

#[tokio::test]
async fn baidu_signs_original_utf8_before_form_encoding_and_joins_results() {
    use md5::{Digest, Md5};
    let (url, worker) = server(|_, body| {
        let form = Url::parse(&format!("http://localhost/?{body}")).unwrap();
        let values: std::collections::BTreeMap<_, _> = form.query_pairs().collect();
        assert_eq!(values["q"], "こんにちは &\nhello");
        assert_eq!(values["appid"], "test-app");
        assert_eq!(values["from"], "auto");
        assert_eq!(values["to"], "cht");
        assert!(values["salt"].parse::<u64>().is_ok());
        let input = format!(
            "test-appこんにちは &\nhello{}test-private-key",
            values["salt"]
        );
        assert_eq!(values["sign"], format!("{:x}", Md5::digest(input)));
        json!({"trans_result": [{"dst": "你好"}, {"dst": "哈囉"}]})
    });
    let result = cloud_request(json!({"provider":"baidu", "appId":"test-app", "secret":"test-private-key", "target":"zh-TW", "texts":["こんにちは &\nhello", " "]}), &url).await.unwrap();
    assert_eq!(result, ["你好\n哈囉", " "]);
    worker.join().unwrap();
}

#[tokio::test]
async fn baidu_maps_quota_and_auth_errors_without_echoing_response() {
    for (code, credentials) in [(json!("54001"), true), (json!(54004), false)] {
        let (url, worker) =
            server(move |_, _| json!({"error_code":code, "error_msg":"test-private-key"}));
        let result = cloud_request(json!({"provider":"baidu", "appId":"test-app", "secret":"test-private-key", "target":"en", "texts":["hello"]}), &url).await;
        assert!(
            matches!(result, Err(Error::Credentials)) && credentials
                || matches!(result, Err(Error::RateLimited)) && !credentials
        );
        worker.join().unwrap();
    }
}

#[tokio::test]
async fn index_posts_public_chat_contract_and_rejects_truncation() {
    for finish in ["stop", "length"] {
        let (url, worker) = server_with_headers(move |_, headers, body| {
            assert!(headers.contains("Index-Translate-Client/1.0"));
            assert!(!headers.to_ascii_lowercase().contains("authorization:"));
            assert_eq!(
                serde_json::from_str::<Value>(&body).unwrap(),
                json!({
                    "model":"Index-Translate-9B", "temperature":0.0, "max_tokens":1024,
                    "chat_template_kwargs":{"enable_thinking":true}, "stream":false,
                    "messages":[{"role":"user", "content":"请将以下文本翻译为中文，直接输出翻译结果，不要进行任何解释。\n\nhello"}]
                })
            );
            json!({"choices": [{"finish_reason":finish,"message":{"content":"<think>internal</think> 你好 "}}]})
        });
        let result = cloud_request(json!({"provider":"index_translate", "model":"Index-Translate-9B", "enableThinking":true, "target":"zh-CN", "texts":["hello"]}), &url).await;
        if finish == "stop" {
            assert_eq!(result.unwrap(), ["你好"]);
        } else {
            assert!(matches!(result, Err(Error::InvalidResponse)));
        }
        worker.join().unwrap();
    }
}

#[tokio::test]
async fn microsoft_sends_one_batch_with_region_and_keeps_original_positions() {
    let (url, worker) = server_with_headers(|request, headers, body| {
        assert!(request.starts_with("POST /?api-version=3.0&to=zh-Hans&from=ja "));
        assert!(headers.contains("ocp-apim-subscription-key: test-private-key"));
        assert!(headers.contains("ocp-apim-subscription-region: eastus"));
        assert_eq!(
            serde_json::from_str::<Value>(&body).unwrap(),
            json!([{"Text":"一"}, {"Text":"二"}])
        );
        json!([{"translations":[{"text":"第一"}]}, {"translations":[{"text":"第二"}]}])
    });
    let result = cloud_request(json!({"provider":"microsoft", "key":"test-private-key", "region":"eastus", "source":"ja-JP", "target":"zh-CN", "texts":["一", " ", "二"]}), &url).await.unwrap();
    assert_eq!(result, ["第一", " ", "第二"]);
    worker.join().unwrap();
}
