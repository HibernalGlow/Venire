# Tasks: Freya 可见下载域、下载根目录注册表、迁移引擎与 `.nomedia` 管理

## 1. OpenSpec 规格与 ID 注册
- [x] 1.1 创建 `freya-visible-downloads-and-media-visibility` 变更提案、设计与 `shared-data` 增量规格
- [x] 1.2 在 `openspec/ids.yaml` 注册新增需求稳定 ID 并通过 `openspec validate freya-visible-downloads-and-media-visibility --strict`

## 2. `core/freya_core` 双域路径与 Android MediaStore 策略
- [x] 2.1 新增 `resolve_default_downloads_root`（桌面 `Downloads/Freya`、Android 回退路径与环境变量/显式覆盖）
- [x] 2.2 新增 Android MediaStore 集合路由辅助函数（分桶 `Pictures/Movies/Download/Freya/<app>` 与统一 `Download/Freya/<app>` 模式）
- [x] 2.3 在 `FreyaLayout` 新增 `shared_download_roots_path()`、`shared_download_migration_state_path()`、`nomedia_policy_path()` 及受保护内部目录清单辅助方法
- [x] 2.4 补充 `core/freya_core/tests/freya_core_tests.rs` 单元测试

## 3. `core/freya_download_core` 根目录注册表、迁移引擎与 `.nomedia` 管理
- [x] 3.1 新增 `roots.rs`：实现 `DownloadRootKind`、`DownloadDeliveryMode`、`DownloadRootEntry`、`DownloadRootsRegistry` 原子持久化与活动根切换
- [x] 3.2 向后兼容扩展 `SharedAssetEntry`（`root_id` / `relative_path` / `content_uri`）及 `index.rs` 跨根目录解析
- [x] 3.3 新增 `migration.rs`：实现 dry-run `plan_migration` 与可断点续传的 `execute_migration`（原子拷贝 + 大小校验 + 索引重写 + 可选清理）
- [x] 3.4 新增 `nomedia.rs`：实现内部受保护目录锁定巡检、`set_directory_nomedia` 切换与 `needs_media_rescan` 信号返回
- [x] 3.5 新增全面单元测试并执行 `cargo test -p freya_core -p freya_download_core` 验证全部通过

## 4. 平台原生桥接与 Flutter 设置界面（后续阶段）
- [x] 4.1 暴露 FRB / UniFFI 绑定：下载根目录注册表、迁移向导（dry-run/执行/续传）与 `.nomedia` 巡检/切换接口
- [x] 4.2 实现 Android Kotlin 桥接：MediaStore 分桶/统一写入、SAF `ACTION_OPEN_DOCUMENT_TREE` 持久化授权与 `MediaScannerConnection` 刷新
- [x] 4.3 在 Flutter 设置页接入下载目录切换、交付模式选择、一键迁移向导与 Android 相册可见性管理面板
