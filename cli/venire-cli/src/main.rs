use venire_cli_core::{CliHost, MountMode};
use venire_cli_cross::CrossCliModule;
use venire_cli_ptilo::PtiloCliModule;
use venire_cli_rossi::RossiCliModule;

fn build_host() -> CliHost {
    let mut host = CliHost::new(
        "venire",
        "Venire 统一可组合 CLI 宿主（Rossi + Ptilo + Cross）",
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
        assert!(ids.contains(&"ptilo.search"));
        assert!(ids.contains(&"ptilo.diagnostics"));
        assert!(ids.contains(&"cross.search"));
        assert!(ids.contains(&"cross.library.scan"));
        assert!(ids.contains(&"cross.task.list"));

        let code = build_host()
            .run_with_args(["venire", "--format", "json", "search", "landscape", "--source", "all"])
            .await;
        assert_eq!(code, 0);

        let ptilo_code = build_host()
            .run_with_args(["venire", "--format", "json", "ptilo", "diagnostics"])
            .await;
        assert_eq!(ptilo_code, 0);
    }
}
