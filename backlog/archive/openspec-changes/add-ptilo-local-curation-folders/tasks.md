# Tasks

## 1. OpenSpec 与架构契约
- [x] 1.1 创建 `add-ptilo-local-curation-folders` 变更目录并编写 `proposal.md`、`design.md` 与 delta specs
- [x] 1.2 运行 `openspec validate add-ptilo-local-curation-folders --strict` 校验通过

## 2. Rust 核心模块实现（`vendor/ptilo/rust/crates/ptilo-engine`）
- [x] 2.1 新增 `src/curation_folders.rs`（拆分 `items.rs` / `sync.rs` / `tests.rs`）：建表（`ptilo_curation_groups` / `ptilo_curation_folders` / `ptilo_curation_folder_items`）、封面回退、分组与画单 CRUD、事务批量增删/移动/重排与 `curation.*` RPC 派发
- [x] 2.2 接入 `lib.rs`、`local_store/support.rs`（建表）与 `local_store/dispatch.rs`（`system.capabilities` 能力注册与 RPC 派发）
- [x] 2.3 接入 `sync_backup_domains.rs` 与 `ptilo_compat_sync/envelope.rs`，以独立 `curationFolders` 字段实现向后兼容云同步与剪枝（同步接入 `local_extended/sync_snapshot.rs` 导出/恢复/剪枝）

## 3. 验证与测试
- [x] 3.1 为 `curation_folders` 编写覆盖分组解散、画单删除级联、封面回退、跨站复合键批量幂等、移动去重、归属查询及同步往返的 Rust 单元测试
- [x] 3.2 运行 `cargo test -p ptilo-engine` 验证新增及既有相关单测全部通过（`curation_folders`: 3/3，`ptilo_compat_sync`: 9/9）

## 4. 桥接与 Flutter UI 接入（待 Rust 完成后推进）
- [x] 4.1 扩展 `bridges/ptilo_bridge` 画单强类型模型与客户端方法（`curation.*`）：新增 `ptilo_curation_models.dart`（160 行）、`ptilo_core_client_curation_ext.dart`（310 行）并导出
- [ ] 4.2 接入 Flutter 画单分组视图、收藏批量加入画单弹窗与自定义封面编辑，并补充 Widget 测试（已实现 `ptilo_curation_folders_view.dart`、`ptilo_curation_batch_add_dialog.dart`、`ptilo_curation_folders_ui_test.dart`，`dart analyze` 0 issues；`flutter test` 受既有 `vendor/rossi/rust/Cargo.lock` 冲突及 Flutter SDK 版本差异阻塞）
