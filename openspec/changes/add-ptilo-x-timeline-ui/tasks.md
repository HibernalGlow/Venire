# Tasks

## 1. Rust SocialProvider timelines

- [x] 1.1 扩展 X 帖子/作者 DTO 以携带图片与视频媒体引用、初始点赞/关注状态及计数，并补齐序列化夹具；`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_social_core/Cargo.toml` 通过 11/11，状态：Verified。
- [x] 1.2 实现 Home 与 Following 的 Twikit 请求、显式槽位解析及 feed-scoped cursor，并为空页、媒体、点赞状态和无效响应补离线夹具；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_twikit_adapter/Cargo.toml`，状态：Verified（库 3/3、离线夹具 14/14）。

## 2. Ptilo Rust RPC 与 CLI

- [x] 2.1 将 Home / Following 请求贯穿 Ptilo Rust X RPC 与现有异步 FRB dispatcher，验证禁用 transport、鉴权失败和分页 DTO；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline -p ptilo-engine x_rpc`，状态：Verified（SocialProvider 11/11、Ptilo engine x_rpc 5/5）。
- [x] 2.2 为现有 `ptilo x timeline` CLI 增加显式 Home / Following 选择并保持只读，覆盖参数校验与脱敏输出；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline -p ptilo-cli x_commands`，状态：Verified（feed 选择与参数验证 1/1）。

## 3. Ptilo X Flutter UI

- [ ] 3.1 扩展 `PtiloXClient` 与 fixture 以调用两种动态流并保留各自 cursor 和服务端动作状态；运行 `cd vendor/ptilo/flutter && flutter test --no-pub test/ptilo_x_client_test.dart`，状态：Needs Verification。
- [ ] 3.2 让已验证账号默认进入 Home，增加 Following、刷新与分页，并在主栏显示帖子文字、图片/视频及真实点赞/关注状态；为成功、空、失败、未知动作结果补 widget tests，运行 `cd vendor/ptilo/flutter && flutter test --no-pub test/ptilo_x_page_test.dart`，状态：Needs Verification。
- [ ] 3.3 桌面保留 VenireSidebar 并新增 X 内部侧栏与主栏，搜索留在主栏且不挂载右侧栏；测试窄屏和桌面结构并运行 `cd vendor/ptilo/flutter && dart analyze lib/core/ptilo_x_client.dart lib/features/x test/ptilo_x_client_test.dart test/ptilo_x_page_test.dart`，状态：Needs Verification。

## 4. 集成与验收

- [ ] 4.1 用现有已登录账号通过 CLI 仅读取 account、Home 与 Following，记录返回数、媒体种类、游标和错误类别，不输出私人正文或凭据、不执行点赞/关注；状态：Needs Verification，须在用户账号实际会话可用时完成。
- [ ] 4.2 运行变更与主规格校验，并记录 `venire.DESIGN` 的 VERIFY 漂移、桌面截图对照及尚未验证的设备/响应形状；运行 `openspec validate add-ptilo-x-timeline-ui --strict` 与 `openspec validate --specs --strict`，状态：Needs Verification。

## Workflow follow-up

- 归档前确认两个 X capability 的并行未归档变更已完成合并策略，避免重复创建主规格。
- 只有取得原版 X Web 与 Ptilo 同条件的真实截图并排证据后，才可将视觉状态或迁移账本相关条目标记为 VERIFIED。
