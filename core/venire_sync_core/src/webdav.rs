//! WebDAV 客户端（迁自 Rossi webdav.rs）。HTTP 客户端由宿主注入。

use std::collections::{HashSet, VecDeque};
use std::time::Duration;

use reqwest::header::CONTENT_TYPE;
use reqwest::{Method, Response};
use reqwest_dav::Depth;
use reqwest_dav::types::list_cmd::{ListMultiStatus, ListResponse};
use reqwest_middleware::{ClientWithMiddleware, RequestBuilder};

use crate::path::{
    directory_request_path, normalize_remote_path, path_depth, strip_to_managed_root, strip_xml_ns,
};
use crate::{Result, SyncError};

fn req_err(e: impl std::error::Error) -> SyncError {
    let mut parts = vec![e.to_string()];
    let mut cur = e.source();
    let mut depth = 0;
    while let Some(src) = cur {
        if depth >= 4 {
            break;
        }
        let s = src.to_string();
        if !s.is_empty() && parts.last().is_none_or(|p| p != &s) {
            parts.push(s);
        }
        cur = src.source();
        depth += 1;
    }
    SyncError::Request(parts.join(": "))
}

/// 受管根目录：主同步根 + 兼容旧版根（可为空）。
#[derive(Clone, Debug, Default)]
pub struct ManagedRoots {
    pub sync_root: String,
    pub legacy_roots: Vec<String>,
}

impl ManagedRoots {
    fn all(&self) -> Vec<String> {
        std::iter::once(&self.sync_root)
            .chain(self.legacy_roots.iter())
            .filter(|r| !r.is_empty())
            .map(|r| format!("/{}", r.trim_matches('/')))
            .collect()
    }

    /// 已在任一受管根下则原样返回，否则挂到主同步根下。
    pub fn resolve(&self, remote_path: &str) -> Result<String> {
        let n = normalize_remote_path(remote_path)?;
        if self
            .all()
            .iter()
            .any(|r| n == *r || n.starts_with(&format!("{r}/")))
        {
            return Ok(n);
        }
        Ok(format!(
            "/{}/{}",
            self.sync_root.trim_matches('/'),
            n.trim_start_matches('/')
        ))
    }

    fn normalize_href(&self, href: &str) -> Result<String> {
        let n = normalize_remote_path(href)?;
        Ok(self
            .all()
            .iter()
            .find_map(|r| strip_to_managed_root(&n, r))
            .unwrap_or(n))
    }
}

#[derive(Clone)]
pub struct WebDavClient {
    agent: ClientWithMiddleware,
    host: String,
    username: String,
    password: String,
}

impl WebDavClient {
    pub fn new(
        agent: ClientWithMiddleware,
        host: &str,
        username: &str,
        password: &str,
    ) -> Result<Self> {
        if host.trim().is_empty() || username.trim().is_empty() || password.is_empty() {
            return Err(SyncError::ConfigIncomplete);
        }
        Ok(Self {
            agent,
            host: host.trim().trim_end_matches('/').to_string(),
            username: username.trim().to_string(),
            password: password.to_string(),
        })
    }

    fn request(&self, method: Method, path: &str) -> RequestBuilder {
        let url = format!("{}/{}", self.host, path.trim_start_matches('/'));
        self.agent
            .request(method, url)
            .basic_auth(&self.username, Some(&self.password))
    }

    async fn send(&self, b: RequestBuilder) -> Result<Response> {
        b.send().await.map_err(req_err)
    }

    async fn propfind(&self, path: &str, depth: Depth) -> Result<Response> {
        let depth = match depth {
            Depth::Number(v) => v.to_string(),
            Depth::Infinity => "infinity".to_string(),
        };
        let body = r#"<?xml version="1.0" encoding="utf-8" ?><D:propfind xmlns:D="DAV:"><D:allprop/></D:propfind>"#;
        let m = Method::from_bytes(b"PROPFIND").expect("valid method");
        self.send(
            self.request(m, path)
                .header("depth", depth)
                .header(CONTENT_TYPE, "text/xml; charset=\"utf-8\"")
                .body(body),
        )
        .await
    }

    async fn list(&self, path: &str, depth: Depth) -> Result<Vec<ListResponse>> {
        let r = self.propfind(path, depth).await?;
        if !r.status().is_success() {
            return Err(SyncError::Status(r.status().as_u16()));
        }
        let body = r.text().await.map_err(req_err)?;
        serde_xml_rs::from_str::<ListMultiStatus>(&strip_xml_ns(&body))
            .map(|m| m.responses)
            .map_err(|e| SyncError::Xml(e.to_string()))
    }

    pub async fn test_connection(&self) -> Result<()> {
        self.list("/", Depth::Number(0)).await.map(|_| ())
    }

    /// 逐级确保目录存在（Ptilo 旧实现忽略 MKCOL 结果，这里统一校验）。
    pub async fn ensure_directory(&self, dir_path: &str) -> Result<()> {
        let n = normalize_remote_path(dir_path)?;
        let mut cur = String::new();
        for seg in n.split('/').filter(|s| !s.is_empty()) {
            cur.push('/');
            cur.push_str(seg);
            self.ensure_single_dir(&directory_request_path(&cur))
                .await?;
        }
        Ok(())
    }

    async fn ensure_single_dir(&self, dir: &str) -> Result<()> {
        if let Ok(r) = self.propfind(dir, Depth::Number(0)).await {
            if matches!(r.status().as_u16(), 200 | 207 | 301 | 302 | 403 | 405) {
                return Ok(());
            }
        }
        let m = Method::from_bytes(b"MKCOL").expect("valid method");
        let code = self.send(self.request(m, dir)).await?.status().as_u16();
        if matches!(code, 201 | 204 | 301 | 302 | 405) {
            Ok(())
        } else {
            Err(SyncError::Status(code))
        }
    }

    /// 远端 ETag（无则回退 Last-Modified）；404 返回 None，用于“无变化则跳过下载”。
    /// 423/429/5xx 退避重试 3 次，避免坚果云等服务端偶发限流直接中断同步。
    pub async fn head_etag(&self, path: &str) -> Result<Option<String>> {
        for attempt in 0..3u64 {
            let r = self.send(self.request(Method::HEAD, path)).await?;
            let code = r.status().as_u16();
            if code == 404 {
                return Ok(None);
            }
            if matches!(code, 423 | 429 | 500..) && attempt < 2 {
                tokio::time::sleep(Duration::from_secs(2 * (attempt + 1))).await;
                continue;
            }
            if !r.status().is_success() {
                return Err(SyncError::Status(code));
            }
            let h = r.headers();
            return Ok(h
                .get("etag")
                .or_else(|| h.get("last-modified"))
                .and_then(|v| v.to_str().ok())
                .map(|s| s.trim().to_string()));
        }
        Err(SyncError::RetriesExhausted)
    }

    /// 404 返回 None；409/423/429/5xx 退避重试 3 次。
    pub async fn download(&self, path: &str) -> Result<Option<Vec<u8>>> {
        for attempt in 0..3u64 {
            let r = self.send(self.request(Method::GET, path)).await?;
            let code = r.status().as_u16();
            match code {
                200 | 206 => return Ok(Some(r.bytes().await.map_err(req_err)?.to_vec())),
                404 => return Ok(None),
                409 | 423 | 429 | 500.. => {
                    tokio::time::sleep(Duration::from_secs(2 * (attempt + 1))).await;
                }
                _ => return Err(SyncError::Status(code)),
            }
        }
        Err(SyncError::RetriesExhausted)
    }

    pub async fn upload(&self, path: &str, data: Vec<u8>, content_type: &str) -> Result<()> {
        if let Some((parent, _)) = normalize_remote_path(path)?.rsplit_once('/') {
            if !parent.is_empty() {
                self.ensure_directory(parent).await?;
            }
        }
        for attempt in 0..3u64 {
            let b = self
                .request(Method::PUT, path)
                .header(CONTENT_TYPE, content_type)
                .body(data.clone());
            let mut response = self.send(b).await?;
            let code = response.status().as_u16();
            match code {
                403 => {
                    // Never expose arbitrary server XML, which can contain credentials.
                    let mut prefix = Vec::new();
                    while prefix.len() < 8192 {
                        let Ok(Some(chunk)) = response.chunk().await else { break };
                        prefix.extend_from_slice(&chunk[..chunk.len().min(8192 - prefix.len())]);
                    }
                    if String::from_utf8_lossy(&prefix).contains("TrafficRateExhausted") {
                        return Err(SyncError::UploadQuotaExhausted);
                    }
                    return Err(SyncError::Status(code));
                }
                200 | 201 | 204 => return Ok(()),
                409 | 423 | 429 | 500.. if attempt < 2 => {
                    tokio::time::sleep(Duration::from_secs(2 * (attempt + 1))).await;
                }
                _ => return Err(SyncError::Status(code)),
            }
        }
        Err(SyncError::RetriesExhausted)
    }

    /// 递归列出受管根下全部条目（404/409 视为空目录）。
    pub async fn list_managed(&self, roots: &ManagedRoots) -> Result<Vec<String>> {
        let root_set: HashSet<String> = roots.all().into_iter().collect();
        let mut pending: VecDeque<String> = roots.all().into();
        let mut visited = HashSet::new();
        let mut paths = HashSet::new();
        while let Some(dir) = pending.pop_front() {
            let dir = normalize_remote_path(&dir)?;
            if !visited.insert(dir.clone()) {
                continue;
            }
            let entries = match self
                .list(&directory_request_path(&dir), Depth::Number(1))
                .await
            {
                Ok(e) => e,
                Err(SyncError::Status(404 | 409)) => Vec::new(),
                Err(e) => return Err(e),
            };
            for entry in entries {
                let n = roots.normalize_href(&entry.href)?;
                if root_set.contains(&n) || n == dir {
                    continue;
                }
                let is_dir = entry.prop_stat.iter().any(|p| {
                    p.status.starts_with("HTTP/1.1 2") && p.prop.resource_type.collection.is_some()
                });
                paths.insert(n.clone());
                if is_dir {
                    pending.push_back(n);
                }
            }
        }
        let mut out: Vec<String> = paths.into_iter().collect();
        out.sort();
        Ok(out)
    }

    /// 深路径优先删除，跳过受管根本身；404 视为已删除。
    pub async fn delete_many(&self, roots: &ManagedRoots, remote_paths: Vec<String>) -> Result<()> {
        let root_set: HashSet<String> = roots.all().into_iter().collect();
        let mut v: Vec<String> = remote_paths
            .iter()
            .filter_map(|p| roots.resolve(p).ok())
            .filter(|p| !root_set.contains(p))
            .collect();
        v.sort_by(|a, b| path_depth(b).cmp(&path_depth(a)).then_with(|| b.cmp(a)));
        v.dedup();
        for p in v {
            let code = self
                .send(self.request(Method::DELETE, &p))
                .await?
                .status()
                .as_u16();
            if !matches!(code, 200 | 202 | 204 | 404) {
                return Err(SyncError::Status(code));
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn roots() -> ManagedRoots {
        ManagedRoots {
            sync_root: "Rossi".into(),
            legacy_roots: vec!["RossiData".into(), String::new()],
        }
    }

    #[test]
    fn resolve_keeps_managed_and_prefixes_others() {
        assert_eq!(
            roots().resolve("/RossiData/a.zip").unwrap(),
            "/RossiData/a.zip"
        );
        assert_eq!(roots().resolve("md5.txt").unwrap(), "/Rossi/md5.txt");
    }

    #[test]
    fn normalize_href_strips_server_prefix() {
        assert_eq!(
            roots().normalize_href("https://h/dav/Rossi/x").unwrap(),
            "/Rossi/x"
        );
    }

    #[test]
    fn rejects_incomplete_config() {
        let agent = reqwest_middleware::ClientBuilder::new(reqwest::Client::new()).build();
        assert!(matches!(
            WebDavClient::new(agent, "", "u", "p"),
            Err(SyncError::ConfigIncomplete)
        ));
    }
}
