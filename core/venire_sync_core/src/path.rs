//! 纯函数：远端路径规范化与 PROPFIND XML 命名空间剥离（迁自 Rossi webdav.rs）。

use crate::{Result, SyncError};

pub fn normalize_remote_path(remote_path: &str) -> Result<String> {
    let trimmed = remote_path.trim();
    if trimmed.is_empty() {
        return Err(SyncError::EmptyPath);
    }
    let raw = match url::Url::parse(trimmed) {
        Ok(u) => u.path().to_string(),
        Err(_) => trimmed.to_string(),
    };
    let mut n = raw.replace('\\', "/");
    while n.contains("//") {
        n = n.replace("//", "/");
    }
    if !n.starts_with('/') {
        n = format!("/{n}");
    }
    if n.len() > 1 && n.ends_with('/') {
        n.pop();
    }
    Ok(n)
}

pub fn strip_to_managed_root(path: &str, root: &str) -> Option<String> {
    if root.is_empty() {
        return None;
    }
    let root = if root.starts_with('/') {
        root.to_string()
    } else {
        format!("/{root}")
    };
    let root = root.trim_end_matches('/').to_string();
    if path == root {
        return Some(root);
    }
    let needle = format!("{root}/");
    path.find(&needle).map(|i| path[i..].to_string())
}

pub fn path_depth(remote_path: &str) -> usize {
    remote_path.split('/').filter(|p| !p.is_empty()).count()
}

pub fn directory_request_path(path: &str) -> String {
    let n = path.trim_end_matches('/');
    if n.is_empty() {
        "/".to_string()
    } else {
        format!("{n}/")
    }
}

pub fn strip_xml_ns(xml: &str) -> String {
    let bytes = xml.as_bytes();
    let mut out = String::with_capacity(xml.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] != b'<' {
            let next = xml[i..].find('<').map(|o| i + o).unwrap_or(xml.len());
            out.push_str(&xml[i..next]);
            i = next;
            continue;
        }
        let mut j = i + 1;
        let closing = j < bytes.len() && bytes[j] == b'/';
        if closing {
            j += 1;
        }
        let start = j;
        while j < bytes.len() {
            let c = bytes[j];
            if c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-' | b'.' | b':') {
                j += 1;
            } else {
                break;
            }
        }
        let name = &xml[start..j];
        if name.is_empty() {
            let end = xml[i..].find('>').map(|o| i + o + 1).unwrap_or(xml.len());
            out.push_str(&xml[i..end]);
            i = end;
            continue;
        }
        out.push('<');
        if closing {
            out.push('/');
        }
        out.push_str(name.rsplit_once(':').map_or(name, |(_, local)| local));
        i = j;
    }
    out
}

pub fn is_valid_freya_data_root(resolved_path: &str) -> bool {
    let normalized = resolved_path
        .trim()
        .replace('\\', "/")
        .trim_end_matches('/')
        .to_string();
    if normalized.is_empty() {
        return false;
    }
    if normalized.split('/').any(|seg| seg == "..") {
        return false;
    }
    normalized == "~/.freya"
        || normalized.ends_with("/.freya")
        || normalized.contains("/.freya/")
        || normalized.starts_with("~/.freya/")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_urls_backslashes_and_trailing_slash() {
        assert_eq!(
            normalize_remote_path("https://h/dav//a/b/").unwrap(),
            "/dav/a/b"
        );
        assert_eq!(normalize_remote_path("a\\b").unwrap(), "/a/b");
        assert!(matches!(
            normalize_remote_path("  "),
            Err(SyncError::EmptyPath)
        ));
    }

    #[test]
    fn strips_managed_root_prefix() {
        assert_eq!(
            strip_to_managed_root("/dav/Rossi/x.zip", "Rossi").as_deref(),
            Some("/Rossi/x.zip")
        );
        assert_eq!(strip_to_managed_root("/other", "Rossi"), None);
    }

    #[test]
    fn depth_and_dir_paths() {
        assert_eq!(path_depth("/a/b/c"), 3);
        assert_eq!(directory_request_path("/a/"), "/a/");
        assert_eq!(directory_request_path(""), "/");
    }

    #[test]
    fn strips_xml_namespaces() {
        let x = r#"<?xml version="1.0"?><D:multistatus xmlns:D="DAV:"><D:href>/a</D:href></D:multistatus>"#;
        assert_eq!(
            strip_xml_ns(x),
            r#"<?xml version="1.0"?><multistatus xmlns:D="DAV:"><href>/a</href></multistatus>"#
        );
    }

    #[test]
    fn validates_single_freya_data_root() {
        assert!(is_valid_freya_data_root("~/.freya"));
        assert!(is_valid_freya_data_root("~/.freya/"));
        assert!(is_valid_freya_data_root(
            "/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db"
        ));
        assert!(is_valid_freya_data_root(
            "C:\\Users\\glow\\.freya\\projects\\ptilo"
        ));
        assert!(!is_valid_freya_data_root("   "));
        assert!(!is_valid_freya_data_root("/Users/glow/.venire-nsh"));
        assert!(!is_valid_freya_data_root("/Users/glow/.freya2"));
        assert!(!is_valid_freya_data_root("/Users/glow/.freya/../.other"));
    }
}
