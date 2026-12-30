pub mod download_transport;
pub mod error;
pub mod export_projector;
pub mod prisma;
pub mod ptilo_adapter;
pub mod rossi_host;
pub mod source_driver;
pub mod storage_sink;
pub mod virtual_book;

pub use download_transport::{
    CancelToken, DownloadOrchestrator, DownloadPageRequest, DownloadProgressEvent, DownloadStatus,
    DownloadTransport, ProgressReporter,
};
pub use error::{SourceCoreError, SourceResult};
pub use export_projector::{
    ExportProjectionMode, ExportProjector, ProjectedExport, TemplateMetadata,
};
pub use ptilo_adapter::{
    InMemoryPtiloBackend, PIXIV_REFERER, PTILO_SOURCE_ID, PtiloCatalogWork, PtiloDownloadTransport,
    PtiloFetchBackend, PtiloNativeSourceDriver,
};
pub use rossi_host::{
    ArchiveReferenceEvent, DownloadRecord, HostHistoryEntry, RossiNativeSourceHost,
};
pub use source_driver::{
    NativeSourceDriver, NativeSourceRegistry, SourceCapabilities, SourceDescriptor, SourceFeedPage,
    SourceQuery,
};
pub use storage_sink::{
    AllocatedTarget, CommittedAsset, DownloadStorageSink, PtiloStandaloneSink, RossiDownloadSink,
    StorageStat, encode_rossi_path, sanitize_segment,
};
pub use virtual_book::{
    HistoryPolicy, SourceChapter, SourcePage, VirtualBookDescriptor, VirtualBookKind,
};

#[cfg(test)]
mod tests {
    use std::collections::{BTreeMap, HashMap};
    use std::sync::Arc;
    use std::time::Duration;

    use tempfile::tempdir;

    use super::*;

    fn sample_works() -> (Vec<PtiloCatalogWork>, Arc<InMemoryPtiloBackend>) {
        let backend = Arc::new(InMemoryPtiloBackend::new(16, Duration::ZERO));
        backend.insert_blob(
            "https://cdn.example.invalid/img-original/img/1001_p0.png",
            vec![0x89, b'P', b'N', b'G', 1, 2, 3, 4, 5, 6, 7, 8],
        );
        backend.insert_blob(
            "https://cdn.example.invalid/img-original/img/1001_p1.png",
            vec![0x89, b'P', b'N', b'G', 9, 10, 11, 12],
        );
        backend.insert_blob(
            "https://cdn.example.invalid/img-original/img/2002_p0.jpg",
            vec![0xFF, 0xD8, 0xFF, 0xE0, 0, 1, 2, 3, 4, 5],
        );

        let works = vec![
            PtiloCatalogWork {
                work_id: "1001".into(),
                title: "白面鸮夜班".into(),
                artist_id: "42".into(),
                artist_name: "FreyaArtist".into(),
                tags: vec!["arknights".into(), "ptilopsis".into()],
                pages: vec![
                    SourcePage {
                        index: 0,
                        url: "https://cdn.example.invalid/img-original/img/1001_p0.png".into(),
                        extension: "png".into(),
                        width: Some(1200),
                        height: Some(1600),
                        expected_bytes: Some(12),
                    },
                    SourcePage {
                        index: 1,
                        url: "https://cdn.example.invalid/img-original/img/1001_p1.png".into(),
                        extension: "png".into(),
                        width: Some(1200),
                        height: Some(1600),
                        expected_bytes: Some(8),
                    },
                ],
                series_id: Some("ser-1".into()),
                series_title: Some("罗德岛日常".into()),
                local_cache_paths: HashMap::new(),
            },
            PtiloCatalogWork {
                work_id: "2002".into(),
                title: "医疗部茶歇".into(),
                artist_id: "42".into(),
                artist_name: "FreyaArtist".into(),
                tags: vec!["arknights".into(), "tea".into()],
                pages: vec![SourcePage {
                    index: 0,
                    url: "https://cdn.example.invalid/img-original/img/2002_p0.jpg".into(),
                    extension: "jpg".into(),
                    width: Some(1600),
                    height: Some(900),
                    expected_bytes: Some(10),
                }],
                series_id: Some("ser-1".into()),
                series_title: Some("罗德岛日常".into()),
                local_cache_paths: HashMap::new(),
            },
        ];
        (works, backend)
    }

    #[test]
    fn phase1_rossi_path_encoding_matches_xxh3_128_format() {
        let encoded = encode_rossi_path("ptilo");
        assert!(encoded.starts_with("f_"));
        assert_eq!(encoded, encode_rossi_path("ptilo"));
        assert_ne!(encoded, encode_rossi_path("illust:1001"));
    }

    #[test]
    fn phase1_virtual_book_session_isolation_and_single_chapter_materialization() {
        let (works, _) = sample_works();
        let session = PtiloNativeSourceDriver::build_session_book(
            VirtualBookKind::QuickReviewSession,
            "batch-01",
            "快速回顾批次 #1",
            &works,
        );
        assert_eq!(session.comic_id, "session:review:batch-01");
        assert!(session.history_policy.ephemeral);
        assert!(!session.history_policy.persist_in_host_history);
        assert!(session.promote_to_library().is_err());

        let materialized = session.materialize_chapter(1).expect("materialize chapter 1");
        assert_eq!(materialized.comic_id, "illust:2002");
        assert_eq!(materialized.kind, VirtualBookKind::Artwork);
        assert!(!materialized.history_policy.ephemeral);
        assert!(materialized.history_policy.persist_in_host_history);
        assert_eq!(materialized.chapters.len(), 1);
        assert_eq!(materialized.chapters[0].work_id, "2002");
    }

    #[tokio::test]
    async fn phase2_ptilo_transport_supports_standalone_sink_cache_reuse_and_cancel() {
        let tmp = tempdir().expect("tempdir");
        let (works, backend) = sample_works();
        let transport = PtiloDownloadTransport::new(backend.clone())
            .with_streaming_tuning(4, Duration::from_millis(2));
        assert!(transport.uses_direct_ech());

        let standalone_sink = PtiloStandaloneSink::from_freya_root(tmp.path());
        let orchestrator = DownloadOrchestrator::new(2, Duration::from_millis(1));
        let cancel = CancelToken::new();

        let req1 = DownloadPageRequest {
            task_id: "t-1".into(),
            source_id: PTILO_SOURCE_ID.into(),
            comic_id: "illust:1001".into(),
            chapter_id: "1001".into(),
            work_id: "1001".into(),
            page_index: 0,
            url: works[0].pages[0].url.clone(),
            extension: "png".into(),
            headers: BTreeMap::new(),
            existing_cache_path: None,
        };
        let committed1 = orchestrator
            .execute_page(req1, &transport, &standalone_sink, &cancel)
            .await
            .expect("standalone download");
        assert_eq!(committed1.bytes, 12);
        assert_eq!(backend.fetch_count(), 1);
        assert!(
            committed1
                .final_path
                .starts_with(tmp.path().join("projects/ptilo/downloads"))
        );

        let req_cached = DownloadPageRequest {
            task_id: "t-cached".into(),
            source_id: PTILO_SOURCE_ID.into(),
            comic_id: "illust:1001".into(),
            chapter_id: "1001".into(),
            work_id: "1001".into(),
            page_index: 1,
            url: works[0].pages[1].url.clone(),
            extension: "png".into(),
            headers: BTreeMap::new(),
            existing_cache_path: Some(committed1.final_path.clone()),
        };
        let committed_cached = orchestrator
            .execute_page(req_cached, &transport, &standalone_sink, &cancel)
            .await
            .expect("cache-reused download");
        assert_eq!(committed_cached.bytes, 12);
        assert_eq!(backend.fetch_count(), 1, "cache reuse must skip remote fetch");

        let pre_cancelled = CancelToken::new();
        pre_cancelled.cancel();
        let req_cancel = DownloadPageRequest {
            task_id: "t-cancel".into(),
            source_id: PTILO_SOURCE_ID.into(),
            comic_id: "illust:2002".into(),
            chapter_id: "2002".into(),
            work_id: "2002".into(),
            page_index: 0,
            url: works[1].pages[0].url.clone(),
            extension: "jpg".into(),
            headers: BTreeMap::new(),
            existing_cache_path: None,
        };
        let err = orchestrator
            .execute_page(req_cancel, &transport, &standalone_sink, &pre_cancelled)
            .await
            .expect_err("should cancel");
        assert!(matches!(err, SourceCoreError::Cancelled { .. }));
        let stat = standalone_sink
            .measure_comic(PTILO_SOURCE_ID, "illust:2002")
            .await
            .expect("measure");
        assert_eq!(stat.file_count, 0);
    }

    #[tokio::test]
    async fn phase3_and_phase4_rossi_single_copy_download_history_isolation_and_zero_copy_export() {
        let tmp = tempdir().expect("tempdir");
        let rossi_downloads = tmp.path().join("rossi_downloads");
        let export_dir = tmp.path().join("ptilo_export");

        let (works, backend) = sample_works();
        let driver = Arc::new(PtiloNativeSourceDriver::new());
        for w in &works {
            driver.upsert_work(w.clone());
        }
        let transport = Arc::new(PtiloDownloadTransport::new(backend.clone()));

        let host = RossiNativeSourceHost::new(&rossi_downloads, 4);
        host.register_native_source(driver.clone(), transport)
            .expect("register ptilo native source");

        let feed = driver
            .search(&SourceQuery {
                keyword: "arknights".into(),
                page: 1,
                page_size: 20,
                kind_hint: Some(VirtualBookKind::SearchSession),
            })
            .await
            .expect("search");
        let session_book = feed.session_book.expect("session book");
        assert!(session_book.comic_id.starts_with("session:search:"));

        let persisted_history = host
            .record_open_session(&session_book, 0, 0)
            .expect("record open");
        assert!(!persisted_history);
        assert!(host.host_history().is_empty());

        let cancel = CancelToken::new();
        let record = host
            .download_chapter_from_session(&session_book, 0, "精选插画", &cancel)
            .await
            .expect("download materialized chapter");
        assert_eq!(record.comic_id, "illust:1001");
        assert_eq!(record.category, "精选插画");
        assert_eq!(record.page_paths.len(), 2);
        assert_eq!(record.total_bytes, 20);
        assert!(record.offline_ready);

        let expected_root = rossi_downloads
            .join(encode_rossi_path(PTILO_SOURCE_ID))
            .join(encode_rossi_path("illust:1001"));
        assert_eq!(record.storage_root, expected_root);
        let stat = host
            .measure_downloaded_book(PTILO_SOURCE_ID, "illust:1001")
            .await
            .expect("measure");
        assert_eq!(stat.bytes, 20);
        assert_eq!(stat.file_count, 2);

        let events = host.archive_events();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].canonical_root, expected_root);
        assert_eq!(events[0].work_ids, vec!["1001".to_string()]);

        let projector = ExportProjector::with_default_template(&export_dir);
        let exported = projector
            .project_file(
                &record.page_paths[0],
                &TemplateMetadata {
                    artist_name: "FreyaArtist".into(),
                    artist_id: "42".into(),
                    work_id: "1001".into(),
                    title: "白面鸮夜班".into(),
                    page_index: 0,
                    extension: "png".into(),
                },
                false,
            )
            .expect("zero-copy export");
        assert_eq!(exported.extra_disk_bytes, 0);
        #[cfg(target_os = "macos")]
        assert_eq!(exported.mode, ExportProjectionMode::ApfsClone);
        assert!(exported.exported_path.exists());

        let freed = host
            .delete_downloaded_book(PTILO_SOURCE_ID, "illust:1001")
            .await
            .expect("delete");
        assert_eq!(freed, 20);
        let post_stat = host
            .measure_downloaded_book(PTILO_SOURCE_ID, "illust:1001")
            .await
            .expect("measure after delete");
        assert!(!post_stat.exists);
        assert_eq!(post_stat.bytes, 0);
        assert!(
            exported.exported_path.exists(),
            "deleting Rossi canonical download must never delete user template export"
        );
    }
}
