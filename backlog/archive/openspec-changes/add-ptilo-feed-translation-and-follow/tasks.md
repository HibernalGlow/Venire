# Tasks

## 1. 作品流与详情
- [x] 1.1 传递插画和小说作者关注字段，验证 cargo test -p ptilo-engine feed_author 和桥接 flutter test，真实账号状态 Needs Verification。
- [x] 1.2 接入实时作者标记，验证 `flutter test test/feed-experience/ptilo_feed_content_test.dart`，连线舞台在 390 和 1200 宽度通过；真机外观 Needs Verification。
- [x] 1.3 统一翻译设置、文本入口、列表和详情，按标题、作者名、标签、正文与评论支持独立来源顺序和首选引擎，验证聚焦套件 55 项通过；在线服务和真实账号 Needs Verification。
- [x] 1.4 更新变更规格并通过 `openspec validate add-ptilo-feed-translation-and-follow --strict`；全量 `openspec validate --specs --strict` 受 `ptilo-reader-auto-save` 的既存 Purpose 过短警告阻塞。实机成对截图 Needs Verification。

## 2. 连线舞台与来源编辑器
- [x] 2.1 在卡片设置舞台加入独立的关注对勾、关注底色控制，连接到真实卡片预览。
- [x] 2.2 在翻译舞台加入显示方式、本地样例、隐私提示、四类来源摘要和共享全局设置入口。
- [x] 2.3 在详情设置和翻译舞台复用编号来源编辑器，支持上移、下移、添加、移除、恢复默认与按类首选引擎。
- [x] 2.4 持久化顺序和显示方式，处理原文模式、词典等待、失败回退、重复结果和迟到结果。

## 3. 验证边界
- [x] 3.1 运行 Rust 作者字段和桥接验证，以及 Dart 定向分析。仅剩 7 条既存大括号风格提示。
- [x] 3.2 运行聚焦 Flutter 套件，55 项通过。
- [ ] 3.3 运行全量 Ptilo 回归并完成真机成对截图。当前仍有 8 项与本变更无关的既存失败，不能标记为完整回归通过。

提高迁移账本等级在范围外（out of scope）。
