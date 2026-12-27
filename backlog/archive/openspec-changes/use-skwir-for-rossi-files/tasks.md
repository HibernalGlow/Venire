# 任务

Out of scope 包括视觉改版、独立仓库发布与 UI 迁移验收。

## 1. 内核与调用边界

- [ ] 1.1 在 Rossi Rust 工作区运行 `cargo tree -p windcore --locked --target <triple>` 核对桌面与移动依赖。Needs Verification 关注 GPUI 隔离。
- [x] 1.2 接入目录、搜索和目录树，运行 `cargo test -p wulfperl --lib -- file_tree file_manager folder_pane`。Needs Verification 关注隐藏项与链接。
- [ ] 1.3 接入文件变更，运行 `cargo test -p wulfperl --lib -- file_ops --skip system_trash_backend_really_removes_the_path`。Needs Verification 关注覆盖保护与撤销。

## 2. 兼容性

- [ ] 2.1 验证现有桥接与界面，运行 `cargo test -p windcore --lib -- file_manager file_ops` 和 Rossi 的 `flutter test --no-pub test/workspace/file_manager_*_test.dart`。Unknown 包括其他平台的真机结果。
- [x] 2.2 运行 `openspec validate use-skwir-for-rossi-files --strict` 和 `git diff --check`。Unknown 包括截图一致性，本次不更新迁移账本。
