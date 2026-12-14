# Design

## Context

`venire_source_core` 已有 Native Rust source driver、统一错误和异步边界，可作为新的社交 core 设计参考。现有 `VenireQjsPluginHost` 支持 bundle 加载、异步 `fetch`、`extern` 参数和任务取消。现有 QJS 契约没有浏览器 Cookie 读取、宿主凭据代理或社交写操作确认；Rossi 的 QJS 运行时也主要围绕图站函数与下载任务组织。仓库已有 `flutter_inappwebview` 的 Cookie API 和 `venire_secure_store`，不过本变更不把 WebView 作为认证入口，避免为 Android、iOS、桌面分别维护 Cookie 行为。

`xsh` 已提供 X 网页 Cookie 登录、帖子搜索、用户动态、点赞和关注，并支持 JSON 输出。它是 Go CLI，不能作为 QuickJS bundle 嵌入，也不能在 Android APK 中直接假定存在。

## Goals / Non-Goals

**Goals:**

- 在 Rust core 形成与 transport 无关的 X 数据模型、动作模型和错误模型。
- 以 Cookie Editor JSON 导入作为唯一认证入口，导入后由 Rust 会话 broker 统一提供给所有 transport。
- 移动端和桌面端使用同一条 Rust X transport，避免把 Go CLI 当作移动端运行时依赖。
- 桌面端可以用受控 `xsh --json` 适配器做开发验证，不能新增第二套登录和 Cookie 提取流程。
- 让上层只看统一的查询和动作结果，不依赖 `xsh` 的文本输出或退出码细节。
- 让 QuickJS 保持可选 transport 入口，明确凭据只通过不透明 session reference 由宿主提供，插件不能自行寻找 Cookie。
- 对无 transport、无会话、同步失败和写操作未知结果给出可诊断状态。

**Non-Goals:**

- 本阶段不把 X GraphQL 全部重写进 Rust，也不把 `xsh` 源码复制进 Venire。
- 本阶段不把 X 账号 Cookie 传入普通 QuickJS `extern`，不扩展现有图站插件 ABI。
- 本阶段不为 Android 打包 Go 运行时，也不把浏览器 Cookie 数据库读取能力带入移动端。
- 本阶段不新增社交 UI、导航项或迁移账本条目。
- out of scope：Telegram、私信、发帖、回复、书签、媒体上传和 X Developer API。

## Decisions

### 1. Rust core 先定义 `SocialProvider`、`XSessionBroker` 与 `XTransport`

在新的 `core/venire_social_core` crate 中放置框架无关模型和 trait。`XSessionBroker` 负责校验导入的 Cookie Editor JSON、生成不透明 session reference、从安全存储读取会话，并为同步层生成加密 envelope。`SocialProvider` 负责能力描述、查询和动作语义，`XTransport` 只负责一次请求的外部执行与原始结构化结果。解析、字段归一化和错误分类位于 Rust core，避免 Dart、Kotlin、QuickJS 各维护一套 X DTO。

候选方案是把 X 适配放入 `venire_source_core`。该 crate 的实体围绕虚拟书、章节和下载，直接放入社交模型会扩大边界并把内容源与社交数据耦合，因此不选。

### 2. 认证只保留 Cookie Editor JSON 导入

导入端只接受浏览器 Cookie Editor 的 JSON 导出，要求存在 X 会话所需的 `auth_token` 和 `ct0`。导入器只保留标准化字段，原始 JSON 不进入普通设置、日志或内容数据库。会话写入 `venire_secure_store` 对应的安全存储，跨设备同步使用加密 envelope，移动端收到后直接恢复本地 session reference。

候选方案是读取桌面 Chrome/Firefox Cookie 数据库或在应用内嵌 WebView 登录。前者需要维护平台数据库和钥匙串解密，后者需要维护多端 WebView CookieStore 和登录状态，都会产生第二套认证行为，因此不选。

### 3. 移动端优先使用原生 Rust transport

Android 和 iOS 不能依赖桌面 `xsh` 可执行文件。生产请求由 Rust `XTransport` 直接执行，读取 `XSessionBroker` 提供的会话，不让 Flutter 或 QuickJS 持有长期 Cookie。桌面可以复用同一 transport，`xsh --json` 只作为可选的开发诊断适配器。

### 4. QuickJS 只接收不透明 session reference

QuickJS 若要执行 X 请求，必须由宿主提供不透明 session reference 或受控 HTTP capability。插件不能通过文件系统扫描浏览器 Cookie，也不能从普通 `extern` 接收 `auth_token`、`ct0` 或完整 Cookie 字符串。生产默认走 Rust transport，QJS 只承担可替换请求执行和 fixture/parser 实验，不承担认证生命周期。

候选方案是把 Cookie 放进插件配置，再由 QJS bundle 直接调用 X GraphQL。它会把高敏感凭据暴露在插件命名空间，并让 QJS 自己维护认证失效和同步，故不作为默认路径。

### 5. 写操作使用不可重放的动作语义

`like`、`unlike`、`follow`、`unfollow` 每次生成一个动作请求，transport 返回明确成功或失败。超时发生在服务端结果未知时，core 返回 `ResultUnknown`，上层不得自动重试。这样可以避免把点赞/关注重复发送当成普通网络重试。

### 6. 平台能力显式声明，禁止静默降级

只有存在有效 session reference 和可用 Rust transport 时才声明 X 读取和写入能力。导入前、同步失败、会话失效或 transport 不支持某动作时，能力描述和错误结果都要明确标记。不能因为 QuickJS 可用就把未经认证的读请求当作可用，也不能把 native 失败静默改走另一套写入实现。

### 7. 桥接只暴露统一请求

后续 FRB/CLI bridge 只暴露 `x.account`、`x.searchPosts`、`x.searchUsers`、`x.userTimeline`、`x.like`、`x.unlike`、`x.follow`、`x.unfollow` 这类稳定操作。桥接层负责 DTO 编解码、取消和错误传递，不包含 X 查询规则。Flutter UI 通过 Ptilo 的统一后端路由访问，不直接启动进程或调用 QuickJS。

## Risks / Trade-offs

- [xsh 上游使用 X 内部 GraphQL，端点可能失效] → 保留 transport trait、版本探测、JSON fixtures 和明确的 `TransportUnavailable`，不把 xsh 输出格式扩散到 UI。
- [xsh 只适合桌面运行环境] → 它只作为可选桌面诊断适配器，移动端默认使用同一份 Rust transport。
- [浏览器 Cookie 属于高敏感凭据] → 不进入 Social DTO、日志、普通 QuickJS `extern` 或 Freya 内容数据库，由 `XSessionBroker` 和安全存储管理。
- [写操作超时后无法确认平台状态] → 返回 `ResultUnknown`，要求用户显式复核，不自动重放。
- [QuickJS 与 Rust 的请求模型可能分裂] → QuickJS 只能实现 `XTransport` 适配，不得新增第二套公共 DTO；正式接入前必须通过同一组 Rust fixtures。
- [现有工作区有大量未提交并行改动] → 新增文件限定在 OpenSpec 工件与独立 social crate/测试目录，不触碰现有 vendor gitlink 和无关改动。

## Migration Plan

1. 先合并 OpenSpec 规格、稳定 ID 和设计决策。
2. 新增纯 Rust 会话模型、Cookie Editor JSON 导入、加密同步 envelope、错误分类和 transport trait。
3. 接入移动端和桌面端共用的 Rust X transport，导入前保持不可用。
4. 经 FRB/CLI bridge 接入 Rust connector 和会话导入/同步操作，先提供查询，再提供显式写操作。
5. 可选接入受控 `xsh --json` 桌面诊断适配器，复用同一份 session reference，不新增登录流程。
6. 用真实 X 会话做一次搜索、用户动态、点赞和关注验证，记录失败类型与未验证项，禁止记录 Cookie。
7. 若需要 QuickJS，增加只接受 session reference 的 QJS transport 适配器，该步骤不改变现有图站插件 ABI。
8. 回滚时移除 connector 注册和 bridge 路由即可，删除安全存储中的 X session，不触碰其他插件会话。

## Open Questions

- 加密会话同步应复用现有 Ptilo/Freya 同步 envelope，还是建立只服务凭据的独立密钥包。这个选择不改变本规格的上层操作名。
- 首个 FRB bridge 应归入现有 `ptilo_bridge`，还是建立独立 `social_bridge` 包。这个选择不改变本规格的上层操作名。
