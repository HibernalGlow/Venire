//! 只调用已有 Rust 接口，不加载 Dart VM 或查找动态库符号。
use nsh_core::prelude::*;
use ptilo_frb::api;

#[native_module("ptilo-ast-native")]
fn native(registry: &mut Registry) {
    registry.module::<Ptilo>();
}

#[derive(Clone, Debug, JsObject)]
pub struct ImageEntry {
    pub url: String,
    pub path: String,
    pub size_bytes: String,
    pub cached: bool,
}

// 图片快路径需要 Tokio 上下文，不能占用 NSH 的事件线程。
async fn run_blocking<R: Send + 'static>(
    work: impl FnOnce() -> R + Send + 'static,
) -> Result<R, String> {
    tokio::task::spawn_blocking(work)
        .await
        .map_err(|e| e.to_string())
}

/// Ptilo 的 Rust API。
#[module]
pub struct Ptilo;

#[module]
impl Ptilo {
    /// 仅返回核心标识，不意味着存储已初始化。
    pub fn ping() -> String {
        api::ptilo_frb_ping()
    }

    /// 首次业务请求前由宿主指定存储。
    pub async fn init_storage_spec(spec_or_path: String) -> Result<(), String> {
        run_blocking(move || api::ptilo_frb_init_storage_spec(spec_or_path)).await?
    }

    /// 原始响应保留业务错误。
    pub async fn dispatch_json(method: String, params_json: String) -> String {
        run_blocking(move || api::ptilo_frb_dispatch_json(method, params_json))
            .await
            .unwrap_or_else(|e| {
                format!(
                    r#"{{"ok":false,"error":{{"code":"NSH_TASK","message":{}}}}}"#,
                    serde_json::to_string(&e).unwrap_or_else(|_| "\"task failed\"".into())
                )
            })
    }

    /// 使用长连接所属的后端。
    pub async fn telegram(method: String, params_json: String) -> Result<String, String> {
        let handle = tokio::runtime::Handle::current();
        run_blocking(move || Ok(handle.block_on(api::ptilo_frb_telegram(method, params_json))))
            .await?
    }

    /// 64 位长度按十进制传输。
    pub async fn fetch_image_direct(
        url: String,
        cache_dir: Option<String>,
    ) -> Result<ImageEntry, String> {
        let handle = tokio::runtime::Handle::current();
        run_blocking(move || {
            let item = handle.block_on(api::ptilo_frb_fetch_image_direct(url, cache_dir))?;
            Ok(ImageEntry {
                url: item.url,
                path: item.path,
                size_bytes: item.size_bytes.to_string(),
                cached: item.cached,
            })
        })
        .await?
    }

    /// 预取缩略图.
    pub async fn prefetch_images_direct(
        urls: Vec<String>,
        cache_dir: Option<String>,
        max_count: u32,
    ) -> Result<u32, String> {
        let handle = tokio::runtime::Handle::current();
        run_blocking(move || {
            handle.block_on(api::ptilo_frb_prefetch_images_direct(
                urls, cache_dir, max_count,
            ))
        })
        .await?
    }

    /// 手势识别。
    pub async fn recognize_gesture_json(
        stroke_json: String,
        active_scopes: Vec<String>,
    ) -> Result<String, String> {
        run_blocking(move || api::ptilo_frb_recognize_gesture_json(stroke_json, active_scopes))
            .await?
    }

    /// 榜单二级过滤。
    pub async fn secondary_filter_json(
        works_json: String,
        filter_json: String,
        ai_tag_assist: bool,
    ) -> Result<String, String> {
        run_blocking(move || {
            api::ptilo_frb_secondary_filter_json(works_json, filter_json, ai_tag_assist)
        })
        .await?
    }

    /// Booru 检索计划。
    pub async fn plan_booru_query_json(
        engine: String,
        raw_tags: Vec<String>,
    ) -> Result<String, String> {
        run_blocking(move || api::ptilo_frb_plan_booru_query_json(engine, raw_tags)).await?
    }

    /// 检查数据库结构。
    pub async fn inspect_sqlite_json(db_path: String) -> Result<String, String> {
        run_blocking(move || api::ptilo_frb_inspect_sqlite_json(db_path)).await?
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn engine_contract() {
        assert_eq!(Ptilo::ping(), "ptilo-core:m4:ready");
        assert!(
            api::ptilo_frb_plan_booru_query_json("danbooru".into(), vec!["sky".into()])
                .unwrap()
                .contains("sky")
        );
        assert!(api::ptilo_frb_plan_booru_query_json("unknown".into(), vec![]).is_err());
    }
}
