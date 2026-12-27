# 桌面原生拖放验收任务

Out of scope 包括移动端、非 Flutter 客户端和剪贴板改造。以下命令供实现时使用，测试文件随对应任务新增。

## 1. 系统适配与数据交付

- [x] 1.1 在共享包验证插件与双向会话，记录多对象、多格式、自定义格式和取消支持。包内运行 `flutter test`，断言每个对象仅提交一次且不读写剪贴板。已通过：12 项测试，按对象逐个解码，未接入 `SystemClipboard`。Needs Verification。
- [x] 1.2 验证 Rust 原图读取、缓存命中与取消，运行 `cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine native_drag`，核对测试实际执行且无请求时读取次数为零。已通过：`native_drag_lazy_cache_and_cancel_before_request`。Needs Verification。
- [x] 1.3 通过异步 FRB 验证延迟请求、失败和资源释放，在 `bridges/ptilo_bridge` 运行 `flutter test test/native_drag_frb_test.dart`，确认真实绑定命中。已用 `libptilo_frb.dylib` 实跑通过；缺 `PTILO_RUST_LIB` 时跳过。Needs Verification。

## 2. Ptilo 入口

- [x] 2.1 接入拖入区域，覆盖无路径图片、文件与目录、文本、HTML、URL、格式拒绝和离开，在 `vendor/ptilo/flutter` 运行 `flutter test test/native_drop_target_test.dart`。格式解析与空载荷由共享包测试覆盖；原生进入/离开反馈留待 3.1 实测。Needs Verification。
- [x] 2.2 接入图片列表、收藏夹、标签与下载管理器，在同目录运行 `flutter test test/native_drag_source_test.dart`，覆盖不同格式、公开链接、已有文件、工作区拖动与滚动手势。已通过：6 项测试，覆盖原图、仅链接、小说/非 Pixiv 拒绝、下载完成态与不支持平台。Needs Verification。
- [x] 2.3 在详情页身份卡动作区接入「拖出」，由详情自定义配置控制且默认关闭；仅在桌面且有可拖内容时显示，使用作品缩略图作为拖拽预览，不覆盖主图。主图点击、竖向切图与长按菜单不变；桌面实测留待 3.1。Needs Verification。

## 3. 跨应用验收

- [ ] 3.1 在 `flutter/apps/unified` 运行 `flutter run -d macos`，用 Finder、浏览器、文本与图像编辑器逐项核对清单。记录格式偏好、原图校验和、仅取链接时的请求次数、取消及断网结果，更新 macOS 列。Unknown。
- [ ] 3.2 在同目录运行 `flutter run -d windows`，用资源管理器及对应应用独立重复上述验证，检查目标侧残留并更新 Windows 列。Unknown。
- [ ] 3.3 对照证据更新登记状态，运行 `openspec validate add-ptilo-native-drag-drop --strict` 与 `openspec validate --specs --strict`。同步长期规格时更新清单内的提案链接。Needs Verification。
