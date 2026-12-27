# Design

## Context

见 `proposal.md` 与两个 Spec Delta。上游原版的 `tgcli` package 只有 CLI binary，内部已有可复用的 `TgClient`、认证、对话、历史和发送实现。Ptilo 的网络与服务入口位于 `vendor/ptilo/rust/crates/ptilo-engine`，Flutter 由 FRB 接入，CMP 使用 Gobley/UniFFI；通用 RPC dispatcher 当前会在 Rust Tokio runtime 上同步等待，因此 Telegram 的网络调用不能未经验证就塞入该同步入口。

## Goals / Non-Goals

**Goals:**

- 在 `vendor/tgcli` 暴露稳定、框架无关的 Rust library 门面，CLI 继续复用同一能力。
- Ptilo Rust 后端独立持有 Telegram 会话状态，session 放进 Ptilo 私有目录。
- 对 Flutter 与 CMP 提供可跨越验证码/2FA 的认证状态机，以及查询和发送方法。
- 网络 I/O 使用实际异步绑定，错误与 DTO 不依赖 Clap、终端输入或 CLI 输出格式。

**Non-Goals:**

- 实现 QuickJS 插件、外部 CLI 子进程、Telegram Bot API 或 X Provider。
- 实现 tdata 导入、通用附件传输、实时更新 daemon、群组管理或频道管理。
- 复用 tgcli 的本地消息数据库作为 Ptilo 数据库，或同步保存 Telegram 消息副本。
- 改写其他后端能力路由、增加 Telegram Kotlin 业务实现、批量同步或重组其他 capability。
- 变更 `venire.DESIGN` 或添加 Telegram 专属视觉设计系统。

## Decisions

1. **fork 同时提供 library 与 binary。** 在 fork 的 Cargo workspace 中新增独立的 tgcli-embedded library。CLI 复用其连接池、会话与验证码请求，继续自行处理终端输入和本地消息索引。Ptilo 通过本地 crate 依赖调用该 API，避免启动子进程、解析 stdout 或维护第二套 MTProto 实现。公开 crate API 使用 serde DTO 与明确的登录步骤结果，不暴露 Clap 类型。
2. **Ptilo service 持有认证状态。** 登录验证码与两步验证 token 暂存在进程内的 Telegram service 状态机中，已授权 session 由 grammers SQLite session 持久化。重启后未完成的挑战要求重新发起登录，已授权 session 继续使用。桌面使用 Ptilo 项目数据库同级的私有 telegram 目录。Android 从宿主初始化参数里的应用私有 fallbackDbPath 推导目录，不跟随共享存储切换。内存实例不创建文件。
3. **复用稳定 Ptilo Rust RPC 模式。** Telegram 方法归入 `telegram.*` Rust-only 前缀。Flutter 和 CMP 通过各自生成绑定调用同一 Rust service。必须提供真实异步网络边界，不能仅把同步 FFI 函数包装为 Future；若当前 UniFFI/Gobley 表面不支持异步，先扩展该绑定的异步桥接契约并测试线程行为。
4. **首期只通过 MTProto 实时访问。** 会话列表/名称搜索、服务端消息搜索、指定会话历史和文本发送直接请求 Telegram。消息与查询结果不另存一份本地索引，避免引入同步、删除和数据保留语义。
5. **公开凭据风险显式隔离。** 只在 tgcli fork 的协议客户端层保留其现有公开 App 凭据。凭据集中于单一模块，Ptilo UI 与调用方看不到配置入口，也不得尝试轮换到其他公开 ID。代码可用性和 Telegram 条款合规均标记为未验证风险，发布前需要独立处理。

6. **SQLite 在整个进程只链接一次。** grammers-session 0.8 依赖 sqlite3-sys，Ptilo 依赖 rusqlite。工作区用 compat/sqlite3-src 把前者的原生链接转给后者使用的 libsqlite3-sys。保留 grammers 原生 SQLite 会话格式，CLI 单独构建时使用上游依赖。
7. **会话目标和错误。** 统一使用有符号对话 ID 区分用户、小群与频道，按 Telegram 返回顺序保留公开搜索目标的访问引用。历史用额外一条结果判定是否还有下一页。无认证、挑战不存在、验证码无效或过期、密码错误、限流及发送结果未知均返回独立错误码。发送失败不自动重试，退出时即使远端不可达也清理本地会话并报告失败。
8. **绑定只接收 Telegram 域。** Flutter 经 PtiloBackendRouter 和 FRB，CMP 经 Gobley 的 suspend 函数，均等待 Rust 长生命周期 Tokio runtime 上的同一服务。同步入口拒绝 Telegram 请求，避免写操作重放及参数日志泄露。

9. 图片通过现有异步 telegram.messages.image 按会话和消息重新核对权限与媒体，优先取缩略图，单张最多 8 MiB。只传内存数据，UI 线程外解码响应。

10. `feature.ptilo.telegram_queries` 的历史、搜索和发送结果共用作品映射。以会话和消息编号组成稳定键。作品标题取正文首个非空行，说明保留原文，作者来自发送者或频道，转发来源单独保留。标签按服务端话题实体的 UTF-16 区间提取、按顺序去重。不生成伪造的 Pixiv 地址，不将内容写入跨站共享记录。
11. 普通图片、网页内嵌的 Telegram 媒体和视频封面经图片读取入口获取。显式播放时 `telegram.messages.video` 重新校验会话和消息，返回本次播放专用的随机本机回环地址。只允许读取当前文件，支持单段 Range 与拖动，按 512 KiB 分块读取，不把视频装入 JSON，不向外部网址请求预览。关闭详情时 `telegram.messages.video.close` 按播放标识释放连接。开始新播放或账号退出也会释放旧连接。

## Risks / Trade-offs

- [共享 `api_id` / `api_hash` 可能触发 Telegram 限制、认证失败或账号观察] → 明示该路线只用于用户接受风险的自用集成，测试不发送真实消息，不宣称官方授权；错误需能显示服务端限制。
- [grammers 0.8 与当前 Ptilo 依赖图可能冲突] → library 先独立编译并审查 Cargo tree；只升级 fork 依赖时一并跑 CLI 回归，不把依赖升级藏进 Ptilo。
- [Pending login token 不跨进程持久化] → 将登录状态机设计为短时流程，进程重启后返回需重新请求验证码的明确状态。
- [UniFFI 异步桥与既有同步 RPC 的协作未知] → 编码前先用最小 async 导出验证 Gobley 生成与 Android/Desktop 编译，不可用同步阻塞代替。
- [未持久化消息历史意味着离线搜索不可用] → 首期规格仅承诺 Telegram 当前可用的服务端搜索与历史读取，不承诺离线索引。

## Migration Plan

1. 先在 tgcli fork 加入并验证 library API，确保原 CLI 仍能编译、测试。
2. 在 Ptilo Rust workspace 接入 library，并在隔离临时目录测试登录状态机与查询/发送 DTO。
3. 增加 FRB 与 UniFFI 异步路由，将 `telegram.*` 纳入 Rust-only；构建 Android、Desktop 与 Flutter 绑定。
4. 回归现有 CLI、Ptilo Rust crate 与桥接测试。失败时从 Ptilo Cargo 依赖与路由撤回，不改用户的 Telegram session。

## Out of Scope

不改 Telegram 服务端权限、不保证公开凭据长期有效、不做 API ID 申请、不导入 tdata、不实现通用附件传输或实时 daemon，也不更新 Venire UI 设计契约。
