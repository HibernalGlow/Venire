use super::Action;
use serde::Deserialize;
use serde_json::{Value, json};

#[derive(Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Work {
    pub id: String,
    account_id: u64,
    author_id: u64,
    title: String,
    artist_name: String,
    preview_url: String,
}
impl Work {
    pub fn operation(&self, action: Action, add: bool) -> Option<(String, Value)> {
        let (source, id) = self.id.split_once(':')?;
        if id.is_empty() {
            return None;
        }
        let pixiv = matches!(source, "novel" | "illust" | "pixiv");
        let novel = source == "novel";
        let native = id.parse::<u64>().ok().filter(|i| *i > 0);
        let mut key = self.id.clone();
        let op = match action {
            Action::Bookmark if pixiv => {
                let mut params = if novel {
                    json!({"novelId":native?})
                } else {
                    json!({"illustId":native?})
                };
                if add {
                    params["restrict"] = json!("public")
                }
                let method = match (novel, add) {
                    (true, true) => "novel.bookmarks.add",
                    (true, false) => "novel.bookmarks.remove",
                    (false, true) => "bookmark.add",
                    (false, false) => "bookmark.remove",
                };
                json!({"method":method,"params":params})
            }
            Action::Follow if pixiv && self.author_id > 0 => {
                key = format!("pixiv:{}", self.author_id);
                if add {
                    json!({"method":"user.follow","params":{"userId":self.author_id,"restrict":"public"}})
                } else {
                    json!({"method":"user.unfollow","params":{"userId":self.author_id}})
                }
            }
            Action::Keep => {
                let source = if source == "illust" { "pixiv" } else { source };
                json!({"method":"keep.toggle","params":{"accountId":self.account_id,"sourceId":source,"nativeId":id}})
            }
            Action::Later if pixiv => {
                json!({"method":if add{"watch_later.add"}else{"watch_later.remove"},
                "params":{"accountId":self.account_id,"workId":native?,"workType":if novel{"novel"}else{"illust"},
                "title":self.title,"authorName":self.artist_name,"coverUrl":self.preview_url}})
            }
            _ => return None,
        };
        Some((key, op))
    }
}
