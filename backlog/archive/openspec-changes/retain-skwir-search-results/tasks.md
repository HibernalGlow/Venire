## 1. 实施与验证

- [x] 1.1 以面板标识保留状态，首次插入发现面板时不卸载文件页。在 venire_design_system 运行 `flutter test --no-pub test/venire_prism_motion_test.dart`，5 项通过。
- [x] 1.2 验证从发现返回后沿用原生纹理、无释放与额外命令。在 module_rossi 运行 `flutter test --no-pub test/skwir_file_view_test.dart`，3 项通过。
- [ ] 1.3 在真实 macOS 工作区检查搜索中途切页、返回后的选择与滚动位置（Needs Verification）。
- [x] 1.4 删除搜索结果由 Skwir provider 发出局部移除；列表与网格按当前可见结果迁移锚点。`cargo check --locked -p skwir-ui -p skwir-plugin-query` 通过。
- [x] 1.5 列表视图已有 4 项单测通过。网格单测启动时被工作树既存的 `crates/core/src/workspace.rs` 测试编译错误阻塞，缺少 `SortKey` 导入；不改动该并行修改。
- [ ] 1.6 新增的删除后锚点行为仍待真实窗口验收。
