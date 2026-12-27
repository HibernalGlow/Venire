# Tasks

## 1. tgcli library 门面
- [x] 1.1 为 tgcli package 增加 library target 与框架无关 DTO，公开认证挑战、账号状态、会话搜索、消息搜索/历史、文本发送接口。
- [x] 1.2 将现有 CLI 能力改为复用 library API，并通过 tgcli 单测与 `cargo check` 验证 binary 和 library 同时可用。

## 2. Ptilo Rust 服务
- [x] 2.1 在 Ptilo workspace 接入 fork library，建立 Telegram service 与 Ptilo 私有 session 目录，覆盖认证挑战状态、会话查询、消息搜索/历史和发送。
- [x] 2.2 将 `telegram.*` 请求接入 Ptilo engine，验证参数、认证错误、Telegram 错误和敏感数据日志过滤。
- [x] 2.3 增加无账号依赖的 Rust 合约测试，覆盖状态转换、查询 DTO、未认证拒绝、分页与发送错误映射。

## 3. 异步生成绑定与路由
- [x] 3.1 为 Telegram 网络操作增加 FRB 异步入口，并确认 Flutter 调用走生成绑定且不阻塞 UI isolate。
- [x] 3.2 为 Telegram 网络操作接入 UniFFI/Gobley 异步入口，通过生成的 suspend API 与 Android/JVM 编译确认无需同步阻塞调用。
- [x] 3.3 将 `telegram.*` 标为 Rust-only 路由，验证失败直接返回且不会回退 Kotlin 重放写操作。

## 4. 验证与凭据风险记录
- [x] 4.1 运行 tgcli CLI/library、Ptilo Rust 与 FRB/UniFFI 定向测试和目标平台编译，记录真实通过项与未验证项。
- [x] 4.2 将 Telegram 稳定 ID 登记到 `openspec/ids.yaml`，运行 `openspec validate --specs --strict`。
- [x] 4.3 更新调研报告，区分源码/构建验证与真实 Telegram 账号行为验证，明确公开凭据风险。

## 5. 图片读取

- [x] 5.1 验证 tgcli 图片选择、大小限制、引擎授权与生成绑定的图片路由。tgcli-embedded 7/7，ptilo-engine telegram::tests 8/8，带原生库的 FRB 3/3。真实账号媒体读取见 6.1。Android 设备显示待核。

## 6. 作品资料与视频

- [x] 6.1 验证作品映射、视频读取、授权与隔离。tgcli-embedded 8/8、tgcli 8/8、`cargo test --offline -p ptilo-engine telegram::` 10/10、FRB 离线 3/3。使用已授权账号运行 `ptilo telegram status`、`chats`、`history` 以及 `cargo run --offline -p ptilo-engine --example telegram_media_check -- "$PTILO_TELEGRAM_CHECK_DB"`。检查收藏 100 条及三个频道各 40 条的消息作品映射，取可预览样本解码图片、封面与视频首帧，验证尾部 Range 和关闭后无法访问。只读检查不发送消息。

## Out of Scope

不新增 Telegram UI 页面或视觉样式，不在本 change 中实现 X/Twitter，不进行真实账号登录、发消息或正式发布凭据。
