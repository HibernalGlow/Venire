# Tasks

## 1. 作品与页

- [x] 1.1 排除同作品候选并处理旧决定。运行 `cargo test -p ptilo-engine --lib bookmark_similarity`。Needs Verification 为历史待核对数和撤销。
- [x] 1.2 核验图片页位和缺页重试。运行 `flutter test --no-pub test/ptilo_bookmark_similarity_test.dart` 和 Rust 页位测试。Unknown 为无页号的历史资源来源。

## 2. 验收

- [x] 2.1 隔离库验证真实绑定与旧数据，运行 `flutter test --no-pub test/ptilo_bookmark_similarity_frb_test.dart` 及 `openspec validate --specs --strict`。Needs Verification 为真实桌面端更新。

Out of scope 包括重写界面及云端同步。
