//! Independent NSH Native Module (`nshm`) facade for `NSH-48`:
//! wraps `freya_core`, `freya_download_core`, and `venire_model_runtime` directly
//! in Rust without FFI/dlopen, FRB, QuickJS, or TSX path concatenation.
//!
//! Architecture boundaries:
//! - Rossi and Ptilo keep strict per-project isolation under `<root>/projects/{rossi,ptilo}/`.
//! - Shared models, dictionaries, downloads, and registry remain in `<root>/shared/` and `<root>/system/`.
//! - `venire_model_runtime` always receives a host-injected absolute `models_dir`; this module
//!   never hardcodes platform paths inside the runtime crate.
//! - All methods return the canonical JSON envelope:
//!   `{ "ok": true, "data": ... }` or `{ "ok": false, "error": { "message": "..." } }`.

use std::path::PathBuf;

use freya_core::{
    FreyaLayout, PROJECT_PTILO, PROJECT_ROSSI, ensure_root_skeleton, load_manifest,
    probe_storage_capabilities, resolve_android_mediastore_relative_path,
};
use freya_download_core::{
    DownloadDeliveryMode, DownloadRootKind, MigrationOptions, RegisterDownloadRootRequest,
    inspect_nomedia_entries, load_download_roots, plan_migration, register_download_root,
    set_active_download_root, set_android_unified_downloads, set_delivery_mode,
    set_directory_nomedia, update_root_health,
};
use nsh_core::prelude::*;
use serde::Serialize;
use serde_json::json;
use venire_model_runtime::{Engine, ModelStore};

mod platform_services;

#[native_module("venire-freya-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<FreyaStorageFacade>();
    registry.module::<FreyaDownloadFacade>();
    registry.module::<FreyaModelFacade>();
    registry.module::<platform_services::FreyaPlatformFacade>();
}

fn ok_envelope<T: Serialize>(data: T) -> String {
    match serde_json::to_value(data) {
        Ok(value) => json!({ "ok": true, "data": value }).to_string(),
        Err(err) => err_envelope(&format!("serialize_failed: {err}")),
    }
}

fn err_envelope(message: &str) -> String {
    json!({
        "ok": false,
        "error": { "message": message }
    })
    .to_string()
}

fn parse_layout(root_dir: &str) -> Result<FreyaLayout, String> {
    let trimmed = root_dir.trim();
    if trimmed.is_empty() {
        return Err("freya root_dir must be non-empty".to_owned());
    }
    let path = PathBuf::from(trimmed);
    if !path.is_absolute() {
        return Err("freya root_dir must be an absolute path".to_owned());
    }
    Ok(FreyaLayout::new(path))
}

fn parse_delivery_mode(raw: &str) -> Result<DownloadDeliveryMode, String> {
    let normalized = raw.trim().trim_matches('"').to_ascii_lowercase();
    match normalized.as_str() {
        "direct_visible" | "directvisible" => Ok(DownloadDeliveryMode::DirectVisible),
        "private_with_one_way_publish" | "privatewithonewaypublish" => {
            Ok(DownloadDeliveryMode::PrivateWithOneWayPublish)
        }
        _ => Err(format!("invalid DownloadDeliveryMode: {raw}")),
    }
}

fn parse_root_kind(raw: &str) -> Result<DownloadRootKind, String> {
    let normalized = raw.trim().trim_matches('"').to_ascii_lowercase();
    match normalized.as_str() {
        "fs_path" | "fspath" => Ok(DownloadRootKind::FsPath),
        "android_media_store" | "androidmediastore" => Ok(DownloadRootKind::AndroidMediaStore),
        "android_saf_tree" | "androidsaftree" => Ok(DownloadRootKind::AndroidSafTree),
        _ => Err(format!("invalid DownloadRootKind: {raw}")),
    }
}

fn parse_engine(raw: &str) -> Result<Engine, String> {
    let normalized = raw.trim().trim_matches('"').to_ascii_lowercase();
    match normalized.as_str() {
        "gguf" => Ok(Engine::Gguf),
        "onnx" => Ok(Engine::Onnx),
        _ => Err(format!("invalid model engine: {raw}")),
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct LayoutSnapshot {
    root: String,
    manifest_path: String,
    shared_dir: String,
    shared_models_dir: String,
    shared_downloads_dir: String,
    shared_download_roots_path: String,
    shared_dictionaries_dir: String,
    system_registry_dir: String,
    projects: ProjectIsolationSnapshot,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct ProjectIsolationSnapshot {
    rossi_dir: String,
    rossi_downloads_dir: String,
    rossi_database_dir: String,
    ptilo_dir: String,
    ptilo_downloads_dir: String,
    ptilo_database_dir: String,
}

/// Facade for `freya_core` storage layout, isolation, manifest, and capability probing.
#[module]
pub struct FreyaStorageFacade;

#[module]
impl FreyaStorageFacade {
    /// Returns the canonical `.freya/` directory layout with strict Rossi/Ptilo isolation.
    pub fn inspect_layout(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let snapshot = LayoutSnapshot {
            root: layout.root().to_string_lossy().into_owned(),
            manifest_path: layout.manifest_path().to_string_lossy().into_owned(),
            shared_dir: layout.shared_dir().to_string_lossy().into_owned(),
            shared_models_dir: layout.shared_models_dir().to_string_lossy().into_owned(),
            shared_downloads_dir: layout.shared_downloads_dir().to_string_lossy().into_owned(),
            shared_download_roots_path: layout
                .shared_download_roots_path()
                .to_string_lossy()
                .into_owned(),
            shared_dictionaries_dir: layout.shared_dictionaries_dir().to_string_lossy().into_owned(),
            system_registry_dir: layout.system_registry_dir().to_string_lossy().into_owned(),
            projects: ProjectIsolationSnapshot {
                rossi_dir: layout.project_dir(PROJECT_ROSSI).to_string_lossy().into_owned(),
                rossi_downloads_dir: layout
                    .project_downloads_dir(PROJECT_ROSSI)
                    .to_string_lossy()
                    .into_owned(),
                rossi_database_dir: layout
                    .project_database_dir(PROJECT_ROSSI)
                    .to_string_lossy()
                    .into_owned(),
                ptilo_dir: layout.project_dir(PROJECT_PTILO).to_string_lossy().into_owned(),
                ptilo_downloads_dir: layout
                    .project_downloads_dir(PROJECT_PTILO)
                    .to_string_lossy()
                    .into_owned(),
                ptilo_database_dir: layout
                    .project_database_dir(PROJECT_PTILO)
                    .to_string_lossy()
                    .into_owned(),
            },
        };
        ok_envelope(snapshot)
    }

    /// Ensures the `.freya/` skeleton directories exist and returns `inspect_layout`.
    pub fn ensure_skeleton(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        if let Err(err) = ensure_root_skeleton(&layout) {
            return err_envelope(&err.to_string());
        }
        Self::inspect_layout(root_dir)
    }

    /// Loads `manifest.json` from the Freya root if present.
    pub fn load_manifest(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match load_manifest(&layout) {
            Ok(manifest) => ok_envelope(manifest),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Probes filesystem/SQLite storage capabilities on the host-provided Freya root.
    pub fn probe_capabilities(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match probe_storage_capabilities(layout.root()) {
            Ok(caps) => ok_envelope(caps),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Resolves the Android 10+ Scoped Storage MediaStore relative path via `freya_core`.
    pub fn android_mediastore_target(
        app_name: String,
        media_kind: String,
        unified: bool,
    ) -> String {
        let target = resolve_android_mediastore_relative_path(&media_kind, &app_name, unified);
        ok_envelope(json!({
            "collection": target.collection.root_folder(),
            "relativePath": target.relative_path,
        }))
    }
}

/// Facade for `freya_download_core` roots registry, `.nomedia` policy, and dry-run migration.
#[module]
pub struct FreyaDownloadFacade;

#[module]
impl FreyaDownloadFacade {
    pub fn roots_get(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match load_download_roots(&layout) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    pub fn roots_set_delivery_mode(root_dir: String, mode_raw: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let mode = match parse_delivery_mode(&mode_raw) {
            Ok(mode) => mode,
            Err(msg) => return err_envelope(&msg),
        };
        match set_delivery_mode(&layout, mode) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    pub fn roots_set_android_unified(root_dir: String, unified: bool) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match set_android_unified_downloads(&layout, unified) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    pub fn roots_set_active(root_dir: String, root_id: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match set_active_download_root(&layout, root_id.trim()) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Registers or updates a download root (`fs_path` / `android_media_store` / `android_saf_tree`).
    #[allow(clippy::too_many_arguments)]
    pub fn roots_register(
        root_dir: String,
        root_id: String,
        label: String,
        location: String,
        kind_raw: String,
        tree_uri: Option<String>,
        permission_ok: bool,
        set_active: bool,
    ) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let kind = match parse_root_kind(&kind_raw) {
            Ok(kind) => kind,
            Err(msg) => return err_envelope(&msg),
        };
        let req = RegisterDownloadRootRequest {
            root_id,
            label,
            kind,
            location,
            tree_uri,
            permission_ok,
        };
        match register_download_root(&layout, req, set_active) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Updates permission health (and optional file count) for a registered download root.
    pub fn roots_update_health(
        root_dir: String,
        root_id: String,
        permission_ok: bool,
        file_count: Option<u64>,
    ) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        match update_root_health(&layout, root_id.trim(), permission_ok, file_count) {
            Ok(reg) => ok_envelope(reg),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    pub fn nomedia_list(root_dir: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let registry = match load_download_roots(&layout) {
            Ok(reg) => reg,
            Err(err) => return err_envelope(&err.to_string()),
        };
        let entries = inspect_nomedia_entries(&layout, &registry);
        ok_envelope(json!({ "entries": entries }))
    }

    pub fn nomedia_set(root_dir: String, path: String, hidden: bool, force: bool) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let registry = match load_download_roots(&layout) {
            Ok(reg) => reg,
            Err(err) => return err_envelope(&err.to_string()),
        };
        match set_directory_nomedia(&layout, &registry, &PathBuf::from(path.trim()), hidden, force)
        {
            Ok(res) => ok_envelope(res),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    pub fn migration_plan(root_dir: String, target_root_id: String) -> String {
        let layout = match parse_layout(&root_dir) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        let options = MigrationOptions {
            source_root_id: None,
            source_dir: None,
            target_root_id: target_root_id.trim().to_owned(),
            delete_source_after_verify: false,
            resume_from_checkpoint: true,
        };
        match plan_migration(&layout, &options) {
            Ok(plan) => ok_envelope(plan),
            Err(err) => err_envelope(&err.to_string()),
        }
    }
}

/// Facade for `venire_model_runtime` with mandatory host-injected absolute `models_dir`.
#[module]
pub struct FreyaModelFacade;

#[module]
impl FreyaModelFacade {
    /// Resolves `<freya_root>/shared/models` for host injection without deriving platform paths.
    pub fn resolve_default_models_dir(freya_root: String) -> String {
        let layout = match parse_layout(&freya_root) {
            Ok(layout) => layout,
            Err(msg) => return err_envelope(&msg),
        };
        ok_envelope(json!({
            "modelsDir": layout.shared_models_dir().to_string_lossy().into_owned(),
        }))
    }

    /// Lists installed models inside the host-injected `models_dir`.
    pub fn list(models_dir: String) -> String {
        let store = match ModelStore::open(models_dir.trim()) {
            Ok(store) => store,
            Err(err) => return err_envelope(&err.to_string()),
        };
        match store.list() {
            Ok(models) => ok_envelope(json!({
                "modelsDir": store.root().to_string_lossy().into_owned(),
                "models": models,
            })),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Resolves the on-disk path of an installed model by ID.
    pub fn path_of(models_dir: String, model_id: String) -> String {
        let store = match ModelStore::open(models_dir.trim()) {
            Ok(store) => store,
            Err(err) => return err_envelope(&err.to_string()),
        };
        match store.path_of(model_id.trim()) {
            Ok(path) => ok_envelope(json!({
                "modelId": model_id.trim(),
                "path": path.to_string_lossy().into_owned(),
            })),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Registers an already-present model file in place without copying large weights.
    pub fn register_existing(
        models_dir: String,
        model_id: String,
        engine_raw: String,
        file_name: String,
        expected_sha256: String,
        tags: Vec<String>,
        installed_by: Option<String>,
    ) -> String {
        let engine = match parse_engine(&engine_raw) {
            Ok(engine) => engine,
            Err(msg) => return err_envelope(&msg),
        };
        let store = match ModelStore::open(models_dir.trim()) {
            Ok(store) => store,
            Err(err) => return err_envelope(&err.to_string()),
        };
        match store.register_existing(
            model_id.trim(),
            engine,
            file_name.trim(),
            expected_sha256.trim(),
            tags,
            installed_by,
        ) {
            Ok(entry) => ok_envelope(entry),
            Err(err) => err_envelope(&err.to_string()),
        }
    }

    /// Removes an installed model and atomically updates `manifest.json`.
    pub fn remove(models_dir: String, model_id: String) -> String {
        let store = match ModelStore::open(models_dir.trim()) {
            Ok(store) => store,
            Err(err) => return err_envelope(&err.to_string()),
        };
        match store.remove(model_id.trim()) {
            Ok(()) => ok_envelope(json!({
                "modelId": model_id.trim(),
                "removed": true,
            })),
            Err(err) => err_envelope(&err.to_string()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;
    use tempfile::tempdir;

    fn parse_reply(raw: String) -> serde_json::Value {
        serde_json::from_str(&raw).expect("valid json envelope")
    }

    #[test]
    fn storage_layout_preserves_rossi_ptilo_isolation_and_shared_layer() {
        let tmp = tempdir().expect("tempdir");
        let root = tmp.path().join(".freya");
        let root_str = root.to_string_lossy().into_owned();

        let reply = parse_reply(FreyaStorageFacade::ensure_skeleton(root_str.clone()));
        assert_eq!(reply["ok"], true);
        let data = &reply["data"];
        assert!(data["sharedModelsDir"].as_str().unwrap().ends_with("shared/models"));
        assert!(data["projects"]["rossiDir"].as_str().unwrap().ends_with("projects/rossi"));
        assert!(data["projects"]["ptiloDir"].as_str().unwrap().ends_with("projects/ptilo"));
        assert_ne!(data["projects"]["rossiDownloadsDir"], data["projects"]["ptiloDownloadsDir"]);
        assert_ne!(data["projects"]["rossiDatabaseDir"], data["projects"]["ptiloDatabaseDir"]);

        let rel_err = parse_reply(FreyaStorageFacade::inspect_layout("relative/.freya".to_owned()));
        assert_eq!(rel_err["ok"], false);

        let ms = parse_reply(FreyaStorageFacade::android_mediastore_target(
            "ptilo".to_owned(),
            "image".to_owned(),
            false,
        ));
        assert_eq!(ms["ok"], true);
        assert_eq!(ms["data"]["relativePath"], "Pictures/Freya/ptilo");
    }

    #[test]
    fn download_facade_manages_delivery_mode_and_nomedia_policy() {
        let tmp = tempdir().expect("tempdir");
        let root = tmp.path().join(".freya");
        let root_str = root.to_string_lossy().into_owned();
        assert_eq!(
            parse_reply(FreyaStorageFacade::ensure_skeleton(root_str.clone()))["ok"],
            true
        );

        let initial = parse_reply(FreyaDownloadFacade::roots_get(root_str.clone()));
        assert_eq!(initial["ok"], true);
        assert_eq!(initial["data"]["deliveryMode"], "direct_visible");

        let switched = parse_reply(FreyaDownloadFacade::roots_set_delivery_mode(
            root_str.clone(),
            "private_with_one_way_publish".to_owned(),
        ));
        assert_eq!(switched["ok"], true);
        assert_eq!(
            switched["data"]["deliveryMode"],
            "private_with_one_way_publish"
        );

        let nomedia = parse_reply(FreyaDownloadFacade::nomedia_list(root_str));
        assert_eq!(nomedia["ok"], true);
        assert!(!nomedia["data"]["entries"].as_array().unwrap().is_empty());
    }

    #[test]
    fn download_facade_registers_switches_and_updates_root_health() {
        let tmp = tempdir().expect("tempdir");
        let root = tmp.path().join(".freya");
        let root_str = root.to_string_lossy().into_owned();
        assert_eq!(
            parse_reply(FreyaStorageFacade::ensure_skeleton(root_str.clone()))["ok"],
            true
        );

        let primary_dir = tmp.path().join("Downloads/Freya/ptilo");
        let archive_dir = tmp.path().join("Archive/Freya/ptilo");
        std::fs::create_dir_all(&primary_dir).expect("create primary");
        std::fs::create_dir_all(&archive_dir).expect("create archive");

        let reg1 = parse_reply(FreyaDownloadFacade::roots_register(
            root_str.clone(),
            "root-default".to_owned(),
            "主下载目录".to_owned(),
            primary_dir.to_string_lossy().into_owned(),
            "fs_path".to_owned(),
            None,
            true,
            true,
        ));
        assert_eq!(reg1["ok"], true);
        assert_eq!(reg1["data"]["roots"].as_array().unwrap().len(), 1);
        assert_eq!(reg1["data"]["roots"][0]["isActive"], true);

        let bad_saf = parse_reply(FreyaDownloadFacade::roots_register(
            root_str.clone(),
            "root-saf".to_owned(),
            "SAF".to_owned(),
            "content://tree/demo".to_owned(),
            "android_saf_tree".to_owned(),
            None,
            true,
            false,
        ));
        assert_eq!(bad_saf["ok"], false);

        let reg2 = parse_reply(FreyaDownloadFacade::roots_register(
            root_str.clone(),
            "root-archive".to_owned(),
            "归档盘".to_owned(),
            archive_dir.to_string_lossy().into_owned(),
            "fspath".to_owned(),
            None,
            true,
            false,
        ));
        assert_eq!(reg2["ok"], true);
        assert_eq!(reg2["data"]["roots"].as_array().unwrap().len(), 2);

        let switched = parse_reply(FreyaDownloadFacade::roots_set_active(
            root_str.clone(),
            "root-archive".to_owned(),
        ));
        assert_eq!(switched["ok"], true);
        assert_eq!(switched["data"]["roots"][1]["isActive"], true);

        let health = parse_reply(FreyaDownloadFacade::roots_update_health(
            root_str.clone(),
            "root-archive".to_owned(),
            false,
            Some(42),
        ));
        assert_eq!(health["ok"], true);
        assert_eq!(health["data"]["roots"][1]["permissionOk"], false);
        assert_eq!(health["data"]["roots"][1]["fileCount"], 42);

        let plan = parse_reply(FreyaDownloadFacade::migration_plan(
            root_str,
            "root-archive".to_owned(),
        ));
        assert_eq!(plan["ok"], true);
    }

    #[test]
    fn model_facade_requires_host_injected_abs_dir_and_round_trips() {
        let rel = parse_reply(FreyaModelFacade::list("shared/models".to_owned()));
        assert_eq!(rel["ok"], false);

        let tmp = tempdir().expect("tempdir");
        let freya_root = tmp.path().join(".freya");
        let resolved = parse_reply(FreyaModelFacade::resolve_default_models_dir(
            freya_root.to_string_lossy().into_owned(),
        ));
        assert_eq!(resolved["ok"], true);
        let models_dir = resolved["data"]["modelsDir"].as_str().unwrap().to_owned();

        let store = ModelStore::open(&models_dir).expect("open store");
        store
            .install(
                "tiny-mt",
                Engine::Gguf,
                "model.gguf",
                Cursor::new(b"gguf-bytes".to_vec()),
                None,
                vec!["translation".to_owned()],
                Some("ptilo".to_owned()),
            )
            .expect("install model");

        let listed = parse_reply(FreyaModelFacade::list(models_dir.clone()));
        assert_eq!(listed["ok"], true);
        assert_eq!(listed["data"]["models"].as_array().unwrap().len(), 1);
        assert_eq!(listed["data"]["models"][0]["id"], "tiny-mt");

        let path_reply = parse_reply(FreyaModelFacade::path_of(
            models_dir.clone(),
            "tiny-mt".to_owned(),
        ));
        assert_eq!(path_reply["ok"], true);
        assert!(path_reply["data"]["path"].as_str().unwrap().ends_with("gguf/tiny-mt/model.gguf"));

        let removed = parse_reply(FreyaModelFacade::remove(
            models_dir.clone(),
            "tiny-mt".to_owned(),
        ));
        assert_eq!(removed["ok"], true);
        let after = parse_reply(FreyaModelFacade::list(models_dir));
        assert_eq!(after["data"]["models"].as_array().unwrap().len(), 0);
    }

    #[test]
    fn model_facade_registers_existing_and_rejects_bad_checksum() {
        let tmp = tempdir().expect("tempdir");
        let models_dir = tmp.path().join(".freya/shared/models");
        let target_dir = models_dir.join("onnx/ocr-mini");
        std::fs::create_dir_all(&target_dir).expect("create model dir");
        let bytes = b"onnx-weights-demo";
        std::fs::write(target_dir.join("model.onnx"), bytes).expect("write weights");
        let digest = freya_core::sha256_bytes(bytes);

        let models_str = models_dir.to_string_lossy().into_owned();
        let bad = parse_reply(FreyaModelFacade::register_existing(
            models_str.clone(),
            "ocr-mini".to_owned(),
            "onnx".to_owned(),
            "model.onnx".to_owned(),
            "0000".to_owned(),
            vec!["ocr".to_owned()],
            Some("rossi".to_owned()),
        ));
        assert_eq!(bad["ok"], false);

        let ok = parse_reply(FreyaModelFacade::register_existing(
            models_str.clone(),
            "ocr-mini".to_owned(),
            "onnx".to_owned(),
            "model.onnx".to_owned(),
            digest,
            vec!["ocr".to_owned()],
            Some("rossi".to_owned()),
        ));
        assert_eq!(ok["ok"], true);
        assert_eq!(ok["data"]["id"], "ocr-mini");

        let bad_engine = parse_reply(FreyaModelFacade::register_existing(
            models_str,
            "ocr-mini".to_owned(),
            "tensorrt".to_owned(),
            "model.onnx".to_owned(),
            "abcd".to_owned(),
            vec![],
            None,
        ));
        assert_eq!(bad_engine["ok"], false);
    }
}
