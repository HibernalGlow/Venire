use ptilo_cli::PtiloCliModule;
use rossi_cli::RossiCliModule;
use venire_cli_core::{CliHost, MountMode};
use venire_cli_cross::CrossCliModule;

fn build_host() -> CliHost {
    let mut host = CliHost::new(
        "venire",
        "Venire 统一可组合 CLI 宿主（Single-Rust + Freya 共享目录：Rossi + Ptilo + Cross）",
        env!("CARGO_PKG_VERSION"),
    );
    host.mount_module(Box::new(RossiCliModule), MountMode::Namespaced)
        .mount_module(Box::new(PtiloCliModule), MountMode::Namespaced)
        .mount_module(Box::new(CrossCliModule), MountMode::RootPromoted);
    host
}

#[tokio::main]
async fn main() {
    let code = build_host().run_with_args(std::env::args_os()).await;
    std::process::exit(code);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn venire_host_mounts_rossi_ptilo_and_cross_commands() {
        let catalog = build_host().export_schema_catalog();
        let ids: Vec<&str> = catalog["commands"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|c| c["id"].as_str())
            .collect();
        assert!(ids.contains(&"rossi.search"));
        assert!(ids.contains(&"rossi.library.scan"));
        assert!(ids.contains(&"rossi.storage.status"));
        assert!(ids.contains(&"ptilo.search"));
        assert!(ids.contains(&"ptilo.diagnostics"));
        assert!(ids.contains(&"ptilo.preset.list"));
        assert!(ids.contains(&"ptilo.preset.export"));
        assert!(ids.contains(&"ptilo.preset.import"));
        assert!(ids.contains(&"ptilo.storage.status"));
        assert!(ids.contains(&"ptilo.storage.import_room"));
        assert!(ids.contains(&"ptilo.storage.import_read_marks"));
        assert!(ids.contains(&"ptilo.backup.export"));
        assert!(ids.contains(&"ptilo.backup.import"));
        assert!(ids.contains(&"ptilo.sync.status"));
        assert!(ids.contains(&"ptilo.sync.run"));
        assert!(ids.contains(&"ptilo.tags.lookup"));
        assert!(ids.contains(&"ptilo.tags.search"));
        assert!(ids.contains(&"ptilo.tags.translate"));
        assert!(ids.contains(&"ptilo.tags.resolve"));
        assert!(ids.contains(&"ptilo.dictionary.status"));
        assert!(ids.contains(&"ptilo.dictionary.import"));
        assert!(ids.contains(&"ptilo.dictionary.rollback"));
        assert!(ids.contains(&"ptilo.bookmarks.list"));
        assert!(ids.contains(&"ptilo.bookmarks.inspect"));
        assert!(ids.contains(&"ptilo.bookmarks.organize"));
        assert!(ids.contains(&"ptilo.bookmarks.ops.rollback"));
        assert!(ids.contains(&"ptilo.telegram.status"));
        assert!(ids.contains(&"ptilo.telegram.login"));
        assert!(ids.contains(&"ptilo.telegram.chats"));
        assert!(ids.contains(&"ptilo.telegram.search"));
        assert!(ids.contains(&"ptilo.telegram.history"));
        assert!(ids.contains(&"ptilo.telegram.send"));
        assert!(ids.contains(&"ptilo.x.capabilities"));
        assert!(ids.contains(&"ptilo.x.session.import"));
        assert!(ids.contains(&"ptilo.x.account"));
        assert!(ids.contains(&"ptilo.x.search_posts"));
        assert!(ids.contains(&"ptilo.x.action"));
        assert!(ids.contains(&"cross.search"));
        assert!(ids.contains(&"cross.library.scan"));
        assert!(ids.contains(&"cross.task.list"));
        assert!(ids.contains(&"cross.logs"));

        let tmp_freya = std::env::temp_dir().join(format!(
            "venire_cli_host_test_{}",
            std::process::id()
        ));
        let dict_code = build_host()
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp_freya.to_str().unwrap(),
                "ptilo",
                "dictionary",
                "status",
            ])
            .await;
        assert_eq!(dict_code, 0);

        let _ = std::fs::remove_dir_all(&tmp_freya);

        let code = build_host()
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp_freya.to_str().unwrap(),
                "search",
                "landscape",
                "--source",
                "all",
            ])
            .await;
        assert_eq!(code, 0);

        let ptilo_code = build_host()
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp_freya.to_str().unwrap(),
                "ptilo",
                "diagnostics",
            ])
            .await;
        assert_eq!(ptilo_code, 0);

        let storage_code = build_host()
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp_freya.to_str().unwrap(),
                "ptilo",
                "storage",
                "status",
            ])
            .await;
        assert_eq!(storage_code, 0);

        let dict_code = build_host()
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp_freya.to_str().unwrap(),
                "ptilo",
                "dictionary",
                "status",
            ])
            .await;
        assert_eq!(dict_code, 0);

        let _ = std::fs::remove_dir_all(&tmp_freya);
    }

    #[test]
    fn venire_cli_drives_venire_state_core_without_ffi() {
        use std::sync::Arc;
        use venire_state_core::{
            AccountProfile, AccountSyncEvent, HostDispatchMode, LibraryGuardEvent,
            NoopHostHandler, NovelProgressEvent, RuntimeConfig, VenireEvent, VenireStateRuntime,
        };

        let runtime = VenireStateRuntime::new(
            Arc::new(NoopHostHandler),
            RuntimeConfig {
                host_mode: HostDispatchMode::Buffered,
                ..RuntimeConfig::default()
            },
        );
        runtime
            .dispatch(VenireEvent::AccountSync(AccountSyncEvent::RegisterAccount {
                profile: AccountProfile {
                    account_id: "cli:1".into(),
                    display_name: "CLI User".into(),
                    provider: "pixiv".into(),
                },
                activate: true,
            }))
            .expect("upsert account");
        runtime
            .dispatch(VenireEvent::LibraryGuard(LibraryGuardEvent::SetKept {
                key: "pixiv:42".into(),
                kept: true,
            }))
            .expect("set kept");
        let rev = runtime
            .dispatch(VenireEvent::NovelProgress(
                NovelProgressEvent::UpdateProgress {
                    novel_id: "novel:9".into(),
                    chapter_index: 1,
                    char_offset: 120,
                    total_chars: Some(240),
                    progress: 0.5,
                },
            ))
            .expect("update novel progress");

        let snap = runtime.view();
        assert_eq!(rev, 3);
        assert_eq!(snap.revision, 3);
        assert!(snap.data.library_guard.kept_keys.contains(&"pixiv:42".to_string()));
        assert_eq!(snap.data.novel_progress.total_tracked, 1);
    }
}
