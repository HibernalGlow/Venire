# 标签任务

Out of scope 包括移动端 UI、外部词典同步和视觉一致性认定。

## 1. 核心与偏好

- [ ] 1.1 验证词典、覆盖、重载、标签与注释隔离，运行 `cargo test -p wulfperl --test local_tags`。
- [ ] 1.2 接通既有偏好、文件卡片和生成桥接，运行 `flutter test --no-pub test/workspace/file_manager_layout_bridge_test.dart test/workspace/file_manager_tags_test.dart`。

## 2. 验证

- [ ] 2.1 运行 `openspec validate add-rossi-local-tag-labels --strict`。Needs Verification 包括跨平台真机与实际截图。
