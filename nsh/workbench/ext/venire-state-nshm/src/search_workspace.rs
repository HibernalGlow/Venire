use serde_json::Value;
use venire_state_core::domain::search_workspace::query;

pub(super) fn request(raw: &str) -> Result<Value, String> {
    query(raw)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn search_workspace_bridge_round_trip() {
        let res = request(
            &json!({
                "op": "build_booru_request",
                "source": "Yande.re",
                "query": "miku hatsune",
                "sortLabel": "按热度",
                "hideR18": true,
                "page": 2,
                "limit": 24
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(res["method"], "booru.search");
        assert_eq!(res["params"]["sourceId"], "yandere");
        assert_eq!(res["params"]["tags"], json!(["miku", "hatsune"]));
        assert_eq!(res["params"]["ratings"], json!(["safe"]));
    }

    #[test]
    fn search_workspace_bridge_groups_history_and_presets() {
        let res = request(
            &json!({
                "op": "group_history",
                "entries": [
                    {"label": "置顶A", "pinned": true, "updatedAt": 100},
                    {"label": "最近B", "pinned": false, "updatedAt": 90}
                ]
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(res["groups"][0]["category"], "置顶");
        assert_eq!(res["groups"][1]["category"], "最近搜索");
    }
}
