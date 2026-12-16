# Tasks

## 1. Rust SocialProvider timelines

- [x] 1.1 扩展 X 帖子/作者 DTO 以携带图片与视频媒体引用、初始点赞/关注状态及计数，并补齐序列化夹具；`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_social_core/Cargo.toml` 通过 11/11，状态：Verified。
- [x] 1.2 实现 Home 与 Following 的 Twikit 请求、显式槽位解析及 feed-scoped cursor，并为空页、媒体、点赞状态和无效响应补离线夹具；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_twikit_adapter/Cargo.toml`，状态：Verified（库 3/3、离线夹具 14/14）。

## 2. Ptilo Rust RPC 与 CLI

- [x] 2.1 将 Home / Following 请求贯穿 Ptilo Rust X RPC 与现有异步 FRB dispatcher，验证禁用 transport、鉴权失败和分页 DTO；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline -p ptilo-engine x_rpc`，状态：Verified（SocialProvider 11/11、Ptilo engine x_rpc 5/5）。
- [x] 2.2 为现有 `ptilo x timeline` CLI 增加显式 Home / Following 选择并保持只读，覆盖参数校验与脱敏输出；运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline -p ptilo-cli x_commands`，状态：Verified（feed 选择与参数验证 1/1）。

## 3. Ptilo X Flutter UI

- [x] 3.1 扩展 `PtiloXClient` 与 fixture 以调用两种动态流并保留各自 cursor 和服务端动作状态；client 定向测试 2 项通过，生成 FRB 用例因未设置 `PTILO_RUST_LIB` 跳过。
- [x] 3.2 已验证账号默认进入 Home，支持 Following、刷新与分页，帖子卡片显示正文、作者和媒体并执行点赞/关注；page widget tests 覆盖成功、空、错误及未知动作结果并通过。
- [x] 3.3 桌面保留 VenireSidebar 并采用 X 站内侧栏加主栏，搜索在主栏；360、400、1280 宽度与桌面切换测试此前通过，定向 Dart analyze 无问题。后续复验被并行修改的 `venire_window_chrome` 编译错误阻断（`nativeapi 0.6.3` 缺少 `Window.getId`）。
- [x] 3.4 视频入口已接入共享 `VideoPageSurface`，X 播放进度与历史使用空操作存储；widget 测试确认来源 URL 与隔离存储。Flutter test runner 缺少 media_kit 原生依赖，真实解码播放仍待桌面实机验证。
- [x] 3.5 信息流模式使用单列纵向帖子卡片，保留可选瀑布流模式；新增宽屏布局、帖子顺序、附件媒体与顶栏操作 widget 回归覆盖。

## 4. 集成与验收

- [ ] 4.1 CLI 只读验收未完成：`x capabilities` 显示 Twikit 可用、CLI 未认证；自动浏览器会话导入、`x account`、Home 与 Following 均返回 `BACKEND_ERROR`，无帖子或媒体可统计。CLI 发现 3 个浏览器 profile，但计算机控制浏览器服务不可用。未执行点赞/关注。
- [ ] 4.2 变更与主规格严格校验均通过（8/8 主规格，X change valid）；设计沿用既有 `VenireSidebar`、主题组件与共享视频面板，未修改 `venire.DESIGN`。原版 X Web 与 Ptilo 并排截图、真实解码播放及设备验收尚未完成。

## Workflow follow-up

- 归档前确认两个 X capability 的并行未归档变更已完成合并策略，避免重复创建主规格。
- 只有取得原版 X Web 与 Ptilo 同条件的真实截图并排证据后，才可将视觉状态或迁移账本相关条目标记为 VERIFIED。
