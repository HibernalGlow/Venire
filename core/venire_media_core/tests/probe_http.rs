#![cfg(feature = "http-probe")]
use std::{
    io::{Read, Write},
    net::TcpListener,
};
use venire_media_core::probe::inspect;

#[test]
fn range_redirect_and_expired_links() {
    let socket = TcpListener::bind("127.0.0.1:0").unwrap();
    let root = format!("http://{}", socket.local_addr().unwrap());
    let server = std::thread::spawn(move || {
        for stream in socket.incoming().take(6) {
            let mut stream = stream.unwrap();
            let mut head = String::new();
            while !head.contains("\r\n\r\n") {
                let mut buffer = [0u8; 1024];
                let n = stream.read(&mut buffer).unwrap();
                assert!(n > 0);
                head.push_str(&String::from_utf8_lossy(&buffer[..n]));
            }
            assert!(head.to_lowercase().contains("range: bytes=0-511"));
            let path = head.split_whitespace().nth(1).unwrap();
            let response = match path {
                "/start?signature=one" => "302 Found\r\nLocation: /bare\r\n\r\n",
                "/bare" => {
                    "206 Partial Content\r\nContent-Type: application/octet-stream\r\n\r\n....ftypisom"
                }
                "/expired" => "410 Gone\r\n\r\n",
                "/forbidden" => "403 Forbidden\r\n\r\n",
                "/auth" => "401 Unauthorized\r\n\r\n",
                "/error" => "200 OK\r\nContent-Type: video/mp4\r\n\r\n<html>login",
                _ => panic!("unexpected probe"),
            };
            write!(stream, "HTTP/1.1 {response}").unwrap();
        }
    });
    tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .unwrap()
        .block_on(async {
            for (path, expected) in [
                ("start?signature=one", "video"),
                ("expired", "expired"),
                ("auth", "expired"),
                ("forbidden", "expired"),
                ("error", "unknown"),
            ] {
                let result = inspect(&format!("{root}/{path}"), &serde_json::Value::Null).await;
                assert_eq!(result, expected);
            }
        });
    server.join().unwrap();
}
