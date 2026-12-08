use super::*;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpListener;

fn server(
    handler: impl FnOnce(String, String) -> Value + Send + 'static,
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
        loop {
            let mut line = String::new();
            input.read_line(&mut line).unwrap();
            if line == "\r\n" || line.is_empty() {
                break;
            }
            if let Some(value) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                length = value.trim().parse().unwrap();
            }
        }
        let mut body = vec![0; length];
        input.read_exact(&mut body).unwrap();
        let body = handler(request, String::from_utf8(body).unwrap()).to_string();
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
