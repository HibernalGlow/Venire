use serde::{Serialize, de::DeserializeOwned};
pub fn decode<T: DeserializeOwned>(raw: &str) -> Result<T, String> {
    serde_json::from_str(raw).map_err(|e| e.to_string())
}
pub fn encode<T: Serialize>(value: &T) -> String {
    serde_json::to_string(value)
        .unwrap_or_else(|_| r#"{"ok":false,"error":"serialize_failed"}"#.into())
}
pub fn error(message: &str) -> String {
    encode(&serde_json::json!({"ok":false,"error":message}))
}
pub fn response<T: Serialize>(result: Result<T, String>) -> String {
    match result {
        Ok(value) => encode(&value),
        Err(message) => error(&message),
    }
}
