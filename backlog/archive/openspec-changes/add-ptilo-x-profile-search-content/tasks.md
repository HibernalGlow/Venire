# Tasks

## 1. 本人资料与动态

- [x] 1.1 在资料页展示已验证账号资料摘要与本人动态列表，使用现有 `x.userTimeline`、独立分页游标和帖子卡片；运行 `flutter test --no-pub test/sites-platforms/ptilo_x_page_test.dart` 验证资料、本人动态与会话入口。
- [x] 1.2 覆盖本人动态空页、追加去重、请求失败与未验证账号状态；运行对应 Flutter widget tests 并确认错误不会变成空结果。

## 2. 搜索体验

- [x] 2.1 区分首次打开提示、查询中、无结果、结果和错误状态，保留现有查询模式与分页；运行 `flutter test --no-pub test/sites-platforms/ptilo_x_page_test.dart` 覆盖各状态。
- [x] 2.2 在 360、400、1280 宽度验证搜索输入、模式切换和结果卡片可达性；运行 `flutter test --no-pub test/sites-platforms/ptilo_x_navigation_test.dart`。

## 3. 集成验证

- [x] 3.1 对修改文件运行 Dart analyze、X 定向 Flutter tests 与 `openspec validate add-ptilo-x-profile-search-content --strict`；记录本次未重新核验真实账号登录状态及未覆盖的运行环境限制，不做真实账号请求或自动点赞/关注。

## Out of Scope

不新增后端 RPC，不修改 `venire.DESIGN`，不重建或替换 Flare 参考仓库。
