//! Background loader that feeds Ptilo's shared SQLite tag dictionary (plus any
//! CSV/JSON `tags.labels` files carrying a `category` column) into
//! `skwir_core::tag_categories` for display-only UI enhancement:
//! - category-based tag coloring
//! - sidebar tag pill grouping
//! - `cat:<category>` query / quick-filter narrowing
//!
//! Strictly read-only: opens Ptilo's shared SQLite releases with
//! `SQLITE_OPEN_READ_ONLY | SQLITE_OPEN_NO_MUTEX` + `PRAGMA query_only = ON`,
//! never touches `.ts/` sidecars, and runs off the GPUI UI thread so `render`
//! and `paint` only read an immutable in-memory snapshot.

use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use ptilo_dictionary::manifest::load_manifest;
use ptilo_dictionary::models::normalize_category_tokens;
use rusqlite::{Connection, OpenFlags};
use skwir_core::App as SkwirApp;
use skwir_core::tag_categories::{self, Categories};

const TAGS_LABELS_SETTING: &str = "tags.labels";
const SUPPLEMENT_FILE_LIMIT: u64 = 32 * 1024 * 1024;

/// Spawn a low-priority background thread to load tag categories into
/// `skwir_core::tag_categories` and wake live Skwir windows when ready.
pub(crate) fn spawn_loader(app: &Arc<SkwirApp>) {
    let dict_dir = shared_ptilo_dictionaries_dir();
    let label_files = listed_label_files(app);
    let weak = Arc::downgrade(app);
    let _ = std::thread::Builder::new()
        .name("venire-skwir-tag-categories".into())
        .spawn(move || {
            let categories = load_categories(&dict_dir, &label_files);
            if categories.is_empty() {
                return;
            }
            let count = categories.len();
            tag_categories::install(categories);
            tracing::info!(
                count,
                dict_dir = %dict_dir.display(),
                "loaded tag categories for embedded Skwir display layer"
            );
            if let Some(app) = weak.upgrade() {
                app.wake();
            }
        });
}

fn shared_ptilo_dictionaries_dir() -> PathBuf {
    crate::freya_config::freya_root()
        .join("shared")
        .join("dictionaries")
        .join("ptilo")
}

/// Mirror `skwir-plugin-tags`'s `tags.labels` setting resolution so any CSV or
/// JSON dictionary configured in Skwir with a `category` column can supplement
/// or serve as fallback when Ptilo's SQLite dictionary is absent.
fn listed_label_files(app: &SkwirApp) -> Vec<PathBuf> {
    let list = app.settings.get::<toml::Value>(TAGS_LABELS_SETTING);
    let mut paths = Vec::new();
    let home = skwir_core::os_path::home();
    for record in list.iter().filter_map(toml::Value::as_array).flatten() {
        let Some(raw) = record
            .get("path")
            .and_then(toml::Value::as_str)
            .map(str::trim)
            .filter(|s| !s.is_empty())
        else {
            continue;
        };
        let path = Path::new(raw);
        let resolved = match &home {
            Some(home) => home.join(path.strip_prefix("~").unwrap_or(path)),
            None => path.to_path_buf(),
        };
        if !paths.contains(&resolved) {
            paths.push(resolved);
        }
    }
    paths
}

fn normalize_tag_key(raw: &str) -> String {
    raw.trim()
        .chars()
        .map(|c| if c == '_' { ' ' } else { c })
        .flat_map(char::to_lowercase)
        .collect()
}

/// Choose the primary canonical category token from a raw category string (which
/// may be a single Danbooru token, a Danbooru numeric ID, or a Pixiv
/// comma-separated list like `"Character,Manga,Anime"`). Prefers any specific
/// non-`general` category over `general`.
fn resolve_raw_category(raw: &str) -> Option<&'static str> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    if let Some(code) = danbooru_numeric_category(trimmed) {
        return Some(code);
    }
    let mut fallback_general = false;
    for token in normalize_category_tokens(trimmed) {
        if let Some(cat) = tag_categories::normalize_category(&token) {
            if cat != "general" {
                return Some(cat);
            }
            fallback_general = true;
        }
    }
    fallback_general.then_some("general")
}

fn danbooru_numeric_category(raw: &str) -> Option<&'static str> {
    match raw {
        "0" => Some("general"),
        "1" => Some("artist"),
        "3" => Some("copyright"),
        "4" => Some("character"),
        "5" => Some("meta"),
        _ => None,
    }
}

/// Insert `(tag, category)` into `map`, allowing a specific non-`general`
/// category to upgrade an existing `general` entry while preserving earlier
/// specific categories.
fn merge_category(map: &mut HashMap<String, &'static str>, tag: &str, cat: &'static str) {
    let key = normalize_tag_key(tag);
    if key.is_empty() {
        return;
    }
    match map.get(&key).copied() {
        None => {
            map.insert(key, cat);
        }
        Some("general") if cat != "general" => {
            map.insert(key, cat);
        }
        Some(_) => {}
    }
}

fn load_categories(dict_dir: &Path, label_files: &[PathBuf]) -> Categories {
    let mut map: HashMap<String, &'static str> = HashMap::new();
    load_ptilo_dictionaries(dict_dir, &mut map);
    for path in label_files {
        load_supplement_file(path, &mut map);
    }
    Categories::new(
        map.into_iter()
            .map(|(tag, cat)| (tag, cat.to_owned())),
    )
}

fn load_ptilo_dictionaries(dict_dir: &Path, map: &mut HashMap<String, &'static str>) {
    let manifest = match load_manifest(dict_dir) {
        Ok(m) => m,
        Err(err) => {
            tracing::debug!(
                dict_dir = %dict_dir.display(),
                "skipping Ptilo tag dictionary manifest: {err}"
            );
            return;
        }
    };

    for (site_key, entry) in &manifest.sites {
        let ns = entry.site_namespace.as_str();
        if site_key == "cross_links"
            || ns == "cross_links"
            || site_key.ends_with("_wiki")
            || ns.ends_with("_wiki")
        {
            continue;
        }
        let db_path = dict_dir.join(&entry.file_rel_path);
        if !db_path.is_file() {
            continue;
        }
        if let Err(err) = load_ptilo_site_db(&db_path, map) {
            tracing::warn!(
                site = %ns,
                path = %db_path.display(),
                "failed to read Ptilo tag categories: {err}"
            );
        }
    }
}

fn load_ptilo_site_db(db_path: &Path, map: &mut HashMap<String, &'static str>) -> rusqlite::Result<()> {
    let conn = Connection::open_with_flags(
        db_path,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )?;
    let _ = conn.execute_batch("PRAGMA query_only = ON;");

    let mut canonical_cats: HashMap<String, &'static str> = HashMap::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT raw_tag, canonical_tag, category FROM dict_tags WHERE category IS NOT NULL AND category != ''",
    ) {
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
            ))
        })?;
        for row in rows.flatten() {
            let (raw_tag, canonical_tag, raw_cat) = row;
            if let Some(cat) = resolve_raw_category(&raw_cat) {
                merge_category(map, &raw_tag, cat);
                merge_category(map, &canonical_tag, cat);
                merge_category(&mut canonical_cats, &canonical_tag, cat);
            }
        }
    }

    if !canonical_cats.is_empty()
        && let Ok(mut stmt) = conn.prepare("SELECT alias, canonical_tag FROM dict_aliases")
    {
        let rows = stmt.query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })?;
        for row in rows.flatten() {
            let (alias, canonical_tag) = row;
            let key = normalize_tag_key(&canonical_tag);
            if let Some(&cat) = canonical_cats.get(&key) {
                merge_category(map, &alias, cat);
            }
        }
    }

    Ok(())
}

fn load_supplement_file(path: &Path, map: &mut HashMap<String, &'static str>) {
    let Ok(meta) = fs::metadata(path) else {
        return;
    };
    if !meta.is_file() || meta.len() > SUPPLEMENT_FILE_LIMIT {
        return;
    }
    let Ok(bytes) = fs::read(path) else {
        return;
    };
    let Ok(text) = std::str::from_utf8(&bytes) else {
        return;
    };
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    match text.trim_start().as_bytes().first() {
        Some(b'[') => load_supplement_json(text, map),
        Some(b'{') => {}
        _ => load_supplement_csv(text, map),
    }
}

fn load_supplement_json(text: &str, map: &mut HashMap<String, &'static str>) {
    let Ok(items) = serde_json::from_str::<Vec<serde_json::Value>>(text) else {
        return;
    };
    for item in items {
        let Some(obj) = item.as_object() else {
            continue;
        };
        let Some(tag) = obj
            .get("tag")
            .or_else(|| obj.get("name"))
            .and_then(serde_json::Value::as_str)
        else {
            continue;
        };
        let cat = obj.get("category").or_else(|| obj.get("type")).and_then(|v| {
            if let Some(s) = v.as_str() {
                resolve_raw_category(s)
            } else if let Some(n) = v.as_i64() {
                danbooru_numeric_category(&n.to_string())
            } else {
                None
            }
        });
        if let Some(cat) = cat {
            merge_category(map, tag, cat);
        }
    }
}

fn load_supplement_csv(text: &str, map: &mut HashMap<String, &'static str>) {
    let mut lines = text.lines();
    let Some(header_line) = lines.next() else {
        return;
    };
    let headers = split_csv_row(header_line);
    let tag_col = ["tag", "name"]
        .iter()
        .find_map(|name| headers.iter().position(|h| h.eq_ignore_ascii_case(name)));
    let cat_col = ["category", "type"]
        .iter()
        .find_map(|name| headers.iter().position(|h| h.eq_ignore_ascii_case(name)));
    let (Some(tag_col), Some(cat_col)) = (tag_col, cat_col) else {
        return;
    };
    for line in lines {
        if line.trim().is_empty() {
            continue;
        }
        let cols = split_csv_row(line);
        if let (Some(tag), Some(raw_cat)) = (cols.get(tag_col), cols.get(cat_col))
            && let Some(cat) = resolve_raw_category(raw_cat)
        {
            merge_category(map, tag, cat);
        }
    }
}

fn split_csv_row(line: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut in_quotes = false;
    let mut chars = line.chars().peekable();
    while let Some(ch) = chars.next() {
        match ch {
            '"' if in_quotes => {
                if chars.peek() == Some(&'"') {
                    chars.next();
                    cur.push('"');
                } else {
                    in_quotes = false;
                }
            }
            '"' if cur.is_empty() => in_quotes = true,
            ',' if !in_quotes => {
                out.push(cur.trim().to_owned());
                cur.clear();
            }
            _ => cur.push(ch),
        }
    }
    out.push(cur.trim().to_owned());
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use ptilo_dictionary::manifest::{DictionaryManifest, SiteManifestEntry, save_manifest_atomic};
    use std::collections::BTreeMap;

    #[test]
    fn loads_categories_and_aliases_from_ptilo_sqlite_and_supplements_from_csv_json() {
        let dir = tempfile::tempdir().unwrap();
        let dict_dir = dir.path().join("ptilo");
        let db_rel = "danbooru/rev1.sqlite";
        let db_abs = dict_dir.join(db_rel);
        fs::create_dir_all(db_abs.parent().unwrap()).unwrap();

        let conn = Connection::open(&db_abs).unwrap();
        conn.execute_batch(
            "CREATE TABLE dict_tags (
                raw_tag TEXT PRIMARY KEY,
                canonical_tag TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT '',
                post_count INTEGER,
                description TEXT,
                en_name TEXT
            );
            CREATE TABLE dict_aliases (
                alias TEXT NOT NULL,
                canonical_tag TEXT NOT NULL,
                locale TEXT,
                source TEXT
            );
            INSERT INTO dict_tags (raw_tag, canonical_tag, category) VALUES
                ('rem_(re:zero)', 'rem_(re:zero)', 'character'),
                ('wlop', 'wlop', 'artist'),
                ('blue_hair', 'blue_hair', 'general'),
                ('re:zero', 're:zero', 'Character,Anime');
            INSERT INTO dict_aliases (alias, canonical_tag, locale, source) VALUES
                ('雷姆', 'rem_(re:zero)', 'zh', 'community');",
        )
        .unwrap();
        drop(conn);

        let mut sites = BTreeMap::new();
        sites.insert(
            "danbooru".to_owned(),
            SiteManifestEntry {
                site_namespace: "danbooru".to_owned(),
                active_rev: "rev1".to_owned(),
                prev_rev: None,
                file_rel_path: db_rel.to_owned(),
                sha256: String::new(),
                row_count: 4,
                updated_at: 0,
                versions: Vec::new(),
            },
        );
        save_manifest_atomic(
            &dict_dir,
            &DictionaryManifest {
                schema_version: 1,
                sites,
            },
        )
        .unwrap();

        let csv_path = dir.path().join("extra.csv");
        fs::write(
            &csv_path,
            "name,category,count,description\nmiku,4,1000,初音\nhighres,5,900,高分辨率\nblue_hair,3,10,蓝发\n",
        )
        .unwrap();

        let json_path = dir.path().join("extra.json");
        fs::write(
            &json_path,
            r#"[{"tag": "genshin_impact", "category": "copyright"}, {"name": "ask_(askzy)", "category": 1}]"#,
        )
        .unwrap();

        let cats = load_categories(&dict_dir, &[csv_path, json_path]);
        assert_eq!(cats.of("rem_(re:zero)"), Some("character"));
        assert_eq!(cats.of("雷姆"), Some("character"));
        assert_eq!(cats.of("general:wlop"), Some("artist"));
        assert_eq!(cats.of("re:zero"), Some("character"));
        assert_eq!(cats.of("miku"), Some("character"));
        assert_eq!(cats.of("highres"), Some("meta"));
        // CSV specific category upgrades Ptilo's general
        assert_eq!(cats.of("blue_hair"), Some("copyright"));
        assert_eq!(cats.of("genshin_impact"), Some("copyright"));
        assert_eq!(cats.of("ask_(askzy)"), Some("artist"));
    }
}
