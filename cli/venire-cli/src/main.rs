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
        assert!(ids.contains(&"cross.search"));
        assert!(ids.contains(&"cross.library.scan"));
        assert!(ids.contains(&"cross.task.list"));

        let tmp_freya = std::env::temp_dir().join(format!(
            "venire_cli_host_test_{}",
            std::process::id()
        ));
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

        let _ = std::fs::remove_dir_all(&tmp_freya);
    }
}
