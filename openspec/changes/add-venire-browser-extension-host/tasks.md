## 1. 扩展宿主实现
- [x] 1.1 在 `flutter/packages/venire_browser` 实现扩展模型、MV3 清单解析、URL/主机匹配与脚本打包器（`extension_models.dart`、`extension_bundle.dart`）。
- [x] 1.2 实现按扩展隔离的本地存储与变更广播（`extension_storage.dart`）及 `VenireBrowserExtensionHostFeature`（`extension_host_feature.dart`），并接入 `VenireBrowser`。
## 2. 验证
- [x] 2.1 补充单元测试与双实例 Widget 测试，运行 `flutter/packages/venire_browser` 的 `flutter test --no-pub` 与 `dart analyze`。Unknown/Needs Verification：原生 WebView `AT_DOCUMENT_START` 实机注入。
- [x] 2.2 更新 `openspec/ids.yaml` 并执行 `openspec validate add-venire-browser-extension-host --strict`。
## Out of Scope
不修改 Otoban 上游、不提交、不发布。
