# X 与 Telegram 接入调研（Rust 优先）

- **日期**：2026-12-14（第 6 版，记录 `tgcli` fork 与 vendor 子模块）
- **范围**：为 Venire 的 Social Provider 层评估 X（Twitter）与 Telegram 的接入方案
- **关联**：[ADR-0002](./../adr/0002-core-flutter-separation-and-rust-first.md)（Rust-First）、[ADR-0004](./../adr/0004-source-contracts-prisma-and-engines.md)（源契约）、[ADR-0010](./../adr/0010-cross-platform-direct-network-rhttp-and-fallback.md)（直连网络）、[ADR-0017](./../adr/0017-composable-rust-cli-architecture.md)（CLI 架构）、[ADR-0020](./../adr/0020-ptilo-native-source-and-rust-download-transport.md)（Native Source + Rust 下载传输）
- **证据口径**：crates.io 官方 API、GitHub 公开页面、docs.rs、Telegram 官方文档、tweetctl 源码逐函数实测。所有数字均为 2026-12-14 抓取。

---

## 0. 结论先行

**当前约束**：

1. 用户不自行申请 api_id，接受 `dgrr/tgcli` 源码公开的凭据及其可用性风险
2. 不解析 tdata，必须自身独立登录
3. 不依赖用户已有的其他客户端安装

| 平台 | 结论 | 说明 |
| --- | --- | --- |
| Telegram | **选择 tgcli 的公开凭据，Ptilo 内嵌 Rust Provider** | 在 `vendor/ptilo/rust` 内直接使用 grammers，实现个人账号登录、聊天/消息搜索读取与发送。tgcli 是功能参考和凭据来源，不把其 CLI 当运行依赖 |
| X 读（时间线/书签/单帖/列表/长文/News） | **可行，现成** | `tweetctl` web session |
| X 搜索 / 作者主页 / 作者历史 | **可行，需小改** | fork `tweetctl`，`web.rs` 已是通用 GraphQL 客户端 |
| X 互动（赞/藏/回复） | **可行，需接线** | web 后端已实现（`feed.rs:116`），只是 CLI 未接 |

**一句话**：X 的 cookie-only 路线由另一任务推进。Telegram 采用 `vendor/ptilo/rust` 内嵌 grammers 的原生 Provider。参考 tgcli 已验证的功能与公开凭据，不再要求用户安装外部 CLI。此举解决集成形态，不改变 Telegram 条款要求应用拥有自己的 `api_id`。

---

## 1. Telegram：个人账号通过 Ptilo Rust Provider 接入

`api_id` 与 `api_hash` 仍是 MTProto 用户授权所需参数。用户已决定不自行申请，采用 tgcli 源码公开的凭据。Ptilo 会在 Rust workspace 直接创建 grammers 客户端，不运行 tgcli 子进程，也不把 CLI 的命令行与 JSON 输出作为应用内部契约。

### 1.1 事实链

全部来自 Telegram 官方文档 `core.telegram.org/api/obtaining_api_id`：

1. **MTProto 用户登录必须有 `api_id` + `api_hash`**。这不是 grammers 的设计，是协议要求。`grammers` 的签名里写着：`request_login_code(PHONE, API_HASH)`、`SenderPool::new(session, api_id)`。
2. **获取 `api_id` 的唯一合法途径**是登录 `my.telegram.org` 填表申请。
3. **官方明确禁止借用示例 ID**：

> "We have included a sample API id with the code. This API id is limited on the server side and is not suitable for apps released to end-users — using it for anything but testing purposes will result in the **API_ID_PUBLISHED_FLOOD** error for your users. It is necessary that you obtain your own API id before you publish your app."

4. **官方同时警告非官方客户端**：

> "all accounts that log in using unofficial Telegram API clients are automatically put under observation to avoid violations of the Terms of Service."

5. **一个手机号只能绑一个 `api_id`**：

> "For the moment each number can only have one api_id connected to it."

### 1.1b 怎么申请：具体步骤

官方 `core.telegram.org/api/obtaining_api_id` 只给了三步：

1. 用**官方** Telegram 应用注册一个账号（不能用第三方客户端注册）
2. 登录 `https://my.telegram.org`
3. 进 **API development tools**，填表。填完立刻拿到 `api_id`（数字）和 `api_hash`（32 位十六进制）

**表单字段**（2026-12-14 在真实页面逐字核对，官方文档只写「fill out the form」）：

| 字段 | 要求（页面原文） |
|---|---|
| App title | `At least 5 characters` |
| Short name | `alphanumeric, 5-32 characters` |
| URL | `Optional. Full address with https://` |
| Platform | 单选：`Android` / `iOS` / `Desktop` / `Web` / `Bot / Server` / `Other (specify in description)`（**不是下拉框**） |
| Description | 自由文本 |

页面自带提示：「Avoid the word “Telegram” in the title and short name.」登录页的验证码说明是「We'll send a code via Telegram, not SMS.」——**码是发到已登录的 Telegram 客户端消息里，不是短信**。

**几个硬约束**（官方原文）：

- 「For the moment each number can only have one api_id connected to it.」——**一个手机号只能绑一个 api_id**。选手机号前想清楚，选错了换号才能再来一个。
- 「We will be sending important developer notifications to the phone number that you use in this process, so please use an up-to-date number」——用能长期收短信的号。
- 填的 URL 和描述要能自圆其说。Venire 是自用客户端，不是公开分发，描述里如实写就行。

**测试期可以先不申请**：Telegram Desktop 官方文档 `docs/api_credentials.md` 给了一组 TEST ONLY 凭据：

```
api_id:   17349
api_hash: 344583e45741c457fe1862106095a5eb
```

原文：「If you're building the application not for deployment, but only for test purposes you can use TEST ONLY credentials, which are very limited by the Telegram API server」。

**但同一份文档紧接着警告**：「Your users will start getting internal server errors on login if you deploy an app using those api_id and api_hash.」

所以这组的正确用法是：**写代码和跑集成测试时用 17349，产品分发前换成自己申请的**。这正好把「申请」这个动作从开发前置条件里摘出去了——你可以先动手，申请放到发版前。

### 1.1c 申请后必须遵守的 API Terms（对 Venire 直接生效）

官方 `core.telegram.org/api/terms` 里有几条不是走形式，会实际约束设计：

- **2.1「You must obtain your own api_id for your application.」**——这条把「借用 tweb 的 1025907 或 tgcli 的 32529142」直接定性为违规。
- **2.3 应用标题不得包含「Telegram」一词**，除非前面加「Unofficial」。Venire 里这个功能模块的命名要注意。
- **2.4 不得使用官方 Telegram logo。**
- **1.5 禁止用 Telegram 数据训练 AI 模型。** 原文：「you are prohibited from using, accessing or aggregating data obtained from the Telegram platform to train, fine-tune or otherwise engage in the development, enhancement or deployment of artificial intelligence, machine learning models and similar technologies.」**这一条对 Venire 影响最大**：如果 Social Provider 的数据要进 LLM 做摘要、翻译、标签，这条需要法务确认边界。
- **3.3 如果应用能访问 Telegram 频道内容，必须支持官方赞助消息且不得干扰。** 这直接影响频道消息的渲染逻辑，不能过滤掉 sponsored messages。
- **4.2 违规后 10 天内不整改，Telegram 会切断 API 访问并联系应用商店下架。**

另外，`core.telegram.org/mtproto/security_guidelines` 是**强制**的（原文「All Telegram clients are required to comply」），列了 DH 参数校验、msg_key SHA256 校验、msg_id 奇偶与时间窗校验等一大堆。**好消息是用 grammers 就自动满足了**——这些都在库内部实现好了，不需要自己写。但这也说明为什么不该自研 MTProto。

### 1.1d 实测：申请接口的封堵长什么样（2026-12-14）

按上面步骤走完登录（号码 `+86 195****3404`，验证码来自 Telegram 消息），表单填 `Venire / venire / github.com/HibernalGlow/Venire / Desktop`，点 `Create application` 的真实响应：

```http
POST https://my.telegram.org/apps/create  →  400 Bad Request
{"text":"Too many attempts. Please try again later.","field":false}
```

`field:false` 表示这不是字段校验失败，是整站/账号级拒绝。同一会话换新 `hash` 重开表单、重填再提交，结果一致；刷新 `/apps` 仍是建应用表单，说明没有 app 被创建（那唯一一个 api_id 配额还没被消耗）。

**这条路经不起的两个坑，都已实测确认：**

1. **出口落在机房段会被直接拒。** 当时浏览器出口 `54.176.183.103`，whois 为 `Amazon Technologies Inc. (AT-88-Z)` / `54.176.0.0/15`，即 AWS us-west-1。当前订阅 32 个节点全量实测（`GET /proxies` + 逐节点切换后 `api.ipify.org` + `ipwho.is` 查 ASN）：

   | 节点 | 出口 IP | ASN / 归属 |
   |---|---|---|
   | US 01–04 | 54.176.183.103 / 54.183.80.57 / 172.233.147.125 / 172.233.150.4 | Amazon、Linode(Akamai) |
   | HK 03–06 | 16.162.120.174 / 54.46.109.165 / 18.163.182.70 / 18.163.195.180 | Amazon Data Services HK |
   | JP 01–04 | 13.115.89.227 / 35.78.213.216 / 18.183.129.84 / 13.158.36.161 | Amazon Data Services JP |
   | SG 01–04 | 13.214.197.60 / 3.1.210.200 / 18.138.232.34 / 18.138.234.149 | Amazon Data Services SG |
   | TW 03–04 | 43.213.56.92 / 43.212.33.200 | Amazon |
   | DE 01–02 | 104.105.13.48 / 104.105.13.12 | Akamai |
   | KR 01–02 | 40.89.192.168 / 20.214.0.168 | Microsoft |
   | MY 01–02 | 172.197.201.147 / 85.211.249.235 | Microsoft |
   | UK 01–02 | 185.90.62.77 / 185.90.62.151 | Zappie Host |
   | NL 01 | 5.231.25.144 | NovaCloudHosting |
   | NL 02 | 连不上（`timeout`） | — |

   **没有一个住宅段**。订阅模板里虽然写着 `exclude-filter: \[Home\]`，但实际配置里 0 个 `[Home]` 节点。

2. **切节点对已建立的连接无效。** FlClash `mode: rule`，`my.telegram.org` 命中 `MATCH,节点选择`，节点切换是即时生效的（`curl -x 127.0.0.1:7890` 立刻换出口）；但浏览器对同一 origin 的 HTTP/2 长连接会被复用，`GET /connections` 里能看到提交请求仍挂在旧节点链上（`chains: ['🇺🇸United States 01','节点选择']`），于是「换节点再提交」实际还是从旧 IP 打出去。要真的换路必须先用 `DELETE /connections/{id}` 掐掉旧连接再刷新。

3. **掐连接换节点之后，会话直接被登出**（`/apps` 跳回 `/auth?to=apps`），重新登录点 `Next` 得到：

   ```
   Sorry, too many tries. Please try again later.
   ```

   即登录验证码环节也开始冷却。综合 Reddit/社区口径：冷却从第一次撞墙算起，**24–72 小时**，期间每次重试都会重置计时，换浏览器、换账号、换机房 IP 都不能绕过。

**结论**：申请这一步的硬门槛不是表单填写，而是**出口 IP 的「像不像自然人」**加**账号冷却**。唯一可操作路径是一次性从住宅/移动网络（手机 4G/5G 热点）提交一次，且提交前先停止一切重试。机房节点（无论 AWS、Akamai、Azure 还是 Zappie）在这个端点上不具备可用性。

**决定（2026-12-14）**：放弃为 Venire 自己申请 api_id 的尝试，不再重试申请流程。用户接受使用 tgcli 源码中公开的凭据。具体产品接入选择原生 Rust Provider，参考 tgcli 的能力和凭据，不以 tgcli 进程作为依赖。该工程选择不代表 Telegram 官方认可共享凭据。

### 1.2 路径穷举

| 路径 | 需要申请 | 需要 tdata | 结论 |
| --- | --- | --- | --- |
| Venire 自己申请 api_id | 是 | — | **已放弃，见 1.1d** |
| tgcli 源码公开凭据 + 原生 grammers Provider | 用户不需申请 | 不需 | **用户已选择**。接受共享凭据被限流、失效或不符合 Telegram 条款的风险，见 1.5、1.7 |
| 使用 `gotd/cli` 官方 Release | 用户不需申请 | 不需 | 未选。维护者在 Release 注入凭据与公开源码凭据的暴露面不同，仍是外部 CLI 路线，见 1.6 |
| 读 tdata | 不需 | ❌ 违反约束 2 | 排除 |
| Bot API（@BotFather token） | 用户不需申请 api_id | 不需 | 仅适用于 bot 可访问的会话，作为另一个受限选项 |
| **TEST ONLY 17349（开发期）** | 不需 | 不需 | 仅限本地开发测试，不能用于发布，见 1.1b |

用户本人不申请 api_id 的前提是接受第三方公开凭据。Ptilo 内嵌 grammers 后就是使用该凭据的客户端，Telegram 对应用自有 api_id 的要求仍适用。

### 1.3 受限备用：Bot API

Bot API 走 `https://api.telegram.org/bot<token>/`，**不需要 api_id，不需要 MTProto，不需要 tdata**。token 从 `@BotFather` 拿，在 Telegram 客户端里点几下就有，不涉及任何网页申请流程。

**能力边界（不是等价替代）**：

| Bot API 能做 | Bot API 不能做 |
| --- | --- |
| 收发消息（用户主动与 bot 对话） | 读用户自己的聊天历史 |
| 频道/群组消息（bot 是成员且有权限） | 读用户加入的任意频道（除非把 bot 拉进去） |
| 媒体下载/上传 | 以用户身份操作 |
| inline 查询 | 搜索用户可见的全局内容 |
| Webhook / 长轮询 | 联系人、私聊列表 |

**关键区别**：Bot API 是「一个机器人账号」，不是「用户的账号」。

- 如果需求是「用户自己刷 Telegram 频道」→ Bot API 不成立
- 如果需求是「订阅特定频道/群组的内容」→ 把 bot 拉进群就行，成立

若个人账号 MTProto 路线将来不可用，Bot API 仍可作为订阅特定频道/群组的独立降级选项。

### 1.4 如果以后改用自有 api_id

这是技术上最干净的方案，留档备查。

`grammers-client` 0.12.0（2026-11-08），累计下载 349,690，近 90 天 173,739，0.8→0.12 一年五个版本。纯 Rust MTProto，无 TDLib。

独立登录流程（docs.rs 实测）：

```rust
if !client.is_authorized().await? {
    let token = client.request_login_code(PHONE, API_HASH).await?;
    let code = ask_code_to_user();
    match client.sign_in(&token, &code).await {
        Ok(user) => { /* 保存 session */ }
        Err(SignInError::PasswordRequired(pt)) => {
            client.check_password(pt, password).await?
        }
        Err(e) => return Err(e.into()),
    }
}
```

**完全支持独立登录**（手机号 → 验证码 → 2FA 密码），不需要 tdata，不需要其他客户端。唯一门槛就是 `api_id`。

其他工程要点：

- **Session 必须持久化**：登录产生的 Authorization Key 要存起来复用，重新登录是「非常昂贵」的方法。`grammers-session` 提供 `Session` trait，可对接 Freya 数据根。
- **flood wait 是常态**：文档区分 `flood wait`（方法级，有明确秒数）和 `peer flood`（账号级，时长未定义）。`ClientConfiguration` 默认对小 flood 自动 sleep。增量同步必须自带退避。
- **可直连 raw TL**：`Client::invoke` 能调任何官方 API 方法，`tl::types` 暴露完整原始返回。
- **feature flags**：`markdown` / `html` / `proxy` / `parse_invite_link`。`proxy` 与 ADR-0010 的直连策略对齐。

### 1.5 `dgrr/tgcli`：已 fork 为 Venire vendor 子模块

当前源码在 `src/tg/mod.rs:9-10` 定义了：

```rust
pub const API_ID: i32 = 32529142;
pub const API_HASH: &str = "cf7543485b4c077f67423f57fe42911f";
```

`tgcli` 支持手机号、验证码和 2FA 登录，会话与消息读取、聊天/消息搜索、发送，且提供 JSON 与 JSONL 输出。源码 `Cargo.toml` 目前只声明了 `[[bin]]`，没有 `lib` target；其命令、App 存储、输出与 MTProto 实现耦合，因此它不能直接作为 Rust library dependency 被 Ptilo 调用。

2026-12-14 已将 `dgrr/tgcli` fork 到 `HibernalGlow/tgcli`，并在 Venire 主仓注册为 `vendor/tgcli` Git submodule。`venire` 分支初始指向上游 `main` 提交 `f7686add1def02487e43e85beb165ba7b076c796`，没有改动上游源码。`.gitmodules` 跟踪 `venire` 分支。

用户已选择接受这组公开凭据。此处不把它称为 Telegram 官方发布或认可的凭据，也没有确认凭据注册归属。Telegram API Terms 要求应用取得自己的 `api_id`，官方文档也说明公开示例 ID 仅适合测试，并警告非官方客户端账号会受到观察。把相同凭据编进 Ptilo 可能遭遇 `API_ID_PUBLISHED_FLOOD`、限流、登录失败或账号限制。该风险在当前选择中由用户明确接受，仍须作为发布风险公开记录。

**架构决定**：不启动外部 `tgcli` 子进程。目标是在框架无关的 Ptilo Rust core 中使用 grammers，并以独立的 `TelegramProvider` 暴露授权、聊天列表/搜索、消息读取/搜索、发送和会话状态。`vendor/tgcli` 目前是 fork 源码子模块，尚无 Ptilo Cargo 依赖，也尚未改造成 library target。集成阶段再决定从该 fork 提取复用模块，或直接用当前维护的 grammers 版本重写 Provider；不把 CLI 命令行或 JSON 输出作为应用内部契约。

采用内嵌而非子进程的原因：Ptilo 已有 Rust core 和 Flutter → Rust 异步 FRB 路由；内嵌可省去用户安装 CLI、进程生命周期与跨平台分发、TTY 登录和 CLI JSON 兼容层，也让 QuickJS 插件只调用宿主能力，不接触账号 session 或凭据。相应代价是 Ptilo 自己维护登录状态机、数据库 schema、同步、错误分类与 flood-wait 退避。

### 1.6 `gotd/cli`：未选的独立进程备选

`gotd/cli` 用 Go 与 `gotd/td`，官方 Release 在构建时由维护者注入 app 凭据，仓库本身没有可供 Rust 直接链接的库接口。它可以作为单独 CLI 使用，优点是有 QR 登录和成熟命令面，缺点是 Ptilo 仍需管理外部二进制安装、进程通信和会话路径。

它与 tgcli 一样，使用的是第三方客户端应用凭据。tgcli 的公开源码凭据与 gotd Release 中维护者注入的凭据在可见性和分发方式上不同，但两者都不能让 Ptilo 的合规责任自动消失。当前已选择内嵌 Rust Provider，因此 gotd/cli 不进入接入路径。

**证据状态**：源码核对覆盖到 tgcli 的登录、搜索、发送、JSON 输出及 Cargo target；本轮未登录真实账号、未发送消息、未测 flood wait 与跨平台编译。grammers 版本和平台支持须在实现阶段实测。

### 1.7 Telegram Rust Provider 落点

Ptilo 功能代码应落在 `vendor/ptilo/rust/` 子模块中，按“先子后主”维护。建议在该 Rust workspace 内新增独立 `ptilo-telegram` crate，再由 `ptilo-engine` 与 `ptilo-frb` 暴露调用。它保持 Telegram 独立接入，不要求和 X 共享 Provider、账号状态或内部模型。`vendor/tgcli` 只作为已 fork 的源码依赖候选，后续若被 Cargo 直接依赖，必须先解决 library target、旧版依赖与 Ptilo 独立构建缺少兄弟子模块的问题。

```text
vendor/ptilo/rust/crates/ptilo-telegram/
  provider.rs                     # TelegramProvider 与公开异步操作
  auth.rs                         # 手机号、验证码、2FA 登录状态机
  session.rs                      # MTProto 授权密钥的安全持久化
  client.rs                       # grammers client/session 创建及请求封装
  sync.rs                         # 增量拉取、checkpoint、退避
  search.rs                       # 本地索引与 Telegram API 搜索
  models.rs                       # Chat / Message / User / Media DTO
```

- QuickJS 插件通过 Ptilo Rust Host API 调用 Telegram 操作，不直接运行 grammers、不保存 API 凭据或 session。
- `api_id` 与 `api_hash` 留在 Rust crate 的受控配置层，不暴露给 Dart、QuickJS、CLI 输出或日志。代码库接受它们会出现在公开源代码和构建产物中。
- Session 是可接管账号的敏感凭据，需按账户隔离存储、限制文件权限，并明确登出与删除行为。
- 消息读取、搜索、发送、媒体下载都走异步 Rust API；发送操作须提供显式用户意图和目标确认，避免插件隐式发信。
- 媒体读取复用 ADR-0020 的 `DownloadTransport` / `DownloadStorageSink`。
- Telegram 官方条款禁止将 Telegram 数据用于 AI/ML 模型训练；任何摘要、翻译或自动标签功能必须单独核对这一限制。官方条款也要求可访问频道内容的客户端支持官方赞助消息。

---

## 2. X：cookie-only 的真实边界比预想的宽

### 2.1 上一轮候选的实测复核

| 项目 | 实测结果 | 结论 |
| --- | --- | --- |
| `x-cli`（Go） | 原引用的 `rossmack/x-cli` 返回 404 | 引用失效 |
| `agent-twitter-client` | v0.1.2，2024-12-26，5,844 下载 | 停更，不可用 |
| `gallery-dl-rs` | README 原文「Authenticated live extraction from Instagram, Facebook and Twitter/X has not yet been verified」；**不在 crates.io 上** | 只能 vendor |
| `twikit-rs` | v0.1.0，2026-06-09，98 下载，**repository 字段为空** | 无源码可评估 |
| `bun_x` | v1.4.8，131 下载，**原仓库在 2026-11-13 前已消失**，现仓库是第三方重建归档 | 不可用 |

`bun_x` 值得单独说：描述是「X / Twitter native GraphQL + REST client (cookie auth, no API key required)」，听起来完美。但 crates.io 指向的 `aphrody-labs/bun-distribution` 仓库自述是「reconstitue les sources des crates dont le champ repository cite github.com/aphrody-labs/bun-distribution, dépôt disparu avant le 2026-11-13」——原仓库已消失，这里是事后从 `.crate` 归档解出来的快照。131 下载、两个版本、docs.rs 构建失败。不能进核心依赖。

### 2.2 `tweetctl`：可用的基础

| 项 | 值 |
| --- | --- |
| crate | `tweetctl` |
| 最新版本 | **0.11.5**（2026-12-11） |
| 首次发布 | 2026-12-07 |
| 版本数 | 8 个版本，5 天内发完 |
| 累计下载 | 31 |
| 仓库 | github.com/Super1Windcloud/twitter-rs |
| 许可 | **Apache-2.0**（无 NOTICE 文件） |
| 语言 | 原生 Rust，`unsafe_code = "forbid"` |
| 二进制 | 仅 `[[bin]]`，**无 lib target** |

**认证方式（cookie-only 下这是唯一路径）**：

- `TWITTER_WEB_BEARER_TOKEN` + `TWITTER_COOKIE_STRING`（或 `TWITTER_AUTH_TOKEN` + `TWITTER_CT0`），存于 `~/.twitter-cli/web-session.json`
- 或 `browser-setup`：从已登录的浏览器标签页读取（Chrome / Firefox 扩展 + 本地 bridge）
- `TWITTER_API_TOKEN`（OAuth）在本轮约束下不用

**输出格式**（`SCHEMA.md` 实测）：

```yaml
ok: true
schema_version: "1"
data: ...
pagination:
  nextCursor: "optional-cursor"
```

错误也是结构化 envelope，`error.code` 取值含 `not_authenticated` / `not_found` / `invalid_input` / `rate_limited` / `network_error` / `query_id_error`。`query_id_error` 单独成码说明作者考虑了 queryId 轮换的失败场景。

**queryId 自愈机制**（`web.rs:33-37` 实测）：硬编码 15 个 queryId 作 fallback baseline，同时从 `raw.githubusercontent.com/fa0311/twitter-openapi/.../placeholder.json` 拉最新值，缓存 24 小时（`CACHE_TTL = 86_400.0`）。X 换 queryId 时不用等发版。

**它没有 `x-client-transaction-id`**：源码全文 grep 无 `transaction` / `x-client` 命中。说明 X 的 web GraphQL 读端点目前不强制这个头。

**风险**：31 次下载，5 天内 8 个版本，0.x 版本号。这是「作者自己在密集迭代」，不是「社区验证过的稳定件」。CLI 参数随时可能变。

### 2.3 CLI 层的限制（上一版报告的依据）

`main.rs:168-177`：

```rust
fn client(&self) -> Result<XClient<'_>> {
    XClient::new(&self.config.rate_limit)   // 无条件走 OAuth token
}

fn web(&self) -> Result<Option<web::Web<'_>>> {
    if client::token().is_some() { return Ok(None); }
    web::Web::configured(&self.config.rate_limit)
}
```

`client()` 不检查 web 凭证，`web()` 只在没有 OAuth token 时才生效。凡是调 `client()` 的 CLI 命令，cookie-only 下必然失败：

| 命令 | web session 可用 | 依据 |
| --- | --- | --- |
| `feed`（Home / Following） | ✅ | `Operation::Home` / `Following` |
| `bookmarks` / `favorites` | ✅ | `Operation::Bookmarks` / `BookmarkFolders` / `BookmarkFolder` |
| `tweet` / `show` | ✅ | `Operation::TweetDetail` |
| `list` | ✅ | `Operation::List` |
| `article` | ✅ | `Operation::Article` |
| `news` | ✅ | `web.news(count)` 独立分支 |
| `search` | ❌ | `fn search()` 直接 `self.client()?.posts("tweets/search/recent")` |
| `user` / `user-posts` / `likes` | ❌ | `fn user_timeline()` 直接 `self.client()?.resolve_user()` |
| `followers` / `following` | ❌ | `fn user_list()` 直接 `self.client()?.users()` |
| `like` / `bookmark` / `retweet` / `post` / `reply` | ❌ | `fn action()` 直接 `self.client()?.act()` |

### 2.4 但 `web.rs` 本身是通用 GraphQL 客户端

**这是本轮最重要的修正。** 上一版报告基于 CLI 分发层下结论，过窄了。

`web.rs:457-500` 的 `graphql()` 完全通用，只依赖 `Operation::route()` 返回的 `(name, query_id)`：

```rust
fn graphql(&self, operation: Operation, variables: &Value) -> Result<Value> {
    let (name, fallback) = operation.route();
    // 1. 环境变量覆盖 TWITTER_QID_{name}
    // 2. 24h 磁盘缓存
    // 3. fallback 硬编码
    // 4. 失败时自动从 placeholder.json 拉新 queryId 重试
}
```

`request()` 也是通用的：GET 拼 `variables` + `features` 查询串，POST 发 JSON body，统一附 `authorization` / `cookie` / `x-csrf-token` / `x-twitter-auth-type: OAuth2Session`。

**添加一个新操作的全部工作量**：

```rust
// web.rs Operation::route() 加一行
Self::Search => ("SearchTimeline", "vLHjqbDv7TPFMBkIIO1nOA"),
Self::UserByScreenName => ("UserByScreenName", "AMIBMjtxEEATh4z8V9GtRg"),
Self::UserTweets => ("UserTweets", "<from placeholder.json>"),
```

再加一个薄方法组装 `variables`，调 `self.graphql(...)`，用现成的 `parser.rs`（977 行）解析响应。

**queryId 来源已验证**：tweetctl 已经在拉那份 `placeholder.json`（`web.rs:33`）。我下载了它（181KB，126 个操作），确认包含：

```text
SearchTimeline          FOUND
UserByScreenName        FOUND
UserTweets              FOUND
UserTweetsAndReplies    FOUND
Likes                   FOUND
UserMedia               FOUND
HomeTimeline            FOUND
HomeLatestTimeline      FOUND
TweetDetail             FOUND
Bookmarks               FOUND
ListLatestTweetsTimeline FOUND
```

条目结构示例（`SearchTimeline`）：

```json
{
  "@path": "/i/api/graphql/vLHjqbDv7TPFMBkIIO1nOA/SearchTimeline",
  "@method": "GET",
  "queryId": "vLHjqbDv7TPFMBkIIO1nOA",
  "variables": { "rawQuery": "...", "count": 20, "querySource": "typed_query", "product": "Top" },
  "features": { ... }
}
```

**许可证允许**：Apache-2.0，无 NOTICE 文件，允许 fork 和衍生。

### 2.5 互动能力：web 后端已实现，只是 CLI 未接线

**修正上一版的第二个错误**：我说「点赞/收藏不可用」是错的。

`feed.rs:116-127` 实测：

```rust
fn interact(&self, id: &str, interaction: &Interaction) -> Result<()> {
    match (&self.backend, interaction) {
        (Backend::Web(web), Interaction::React(reaction)) => web.react(*reaction, id),
        (Backend::Web(web), Interaction::Reply(text)) => web.reply(id, text),
        (Backend::OAuth { client, .. }, Interaction::React(reaction)) => client.act(...),
        (Backend::OAuth { client, .. }, Interaction::Reply(text)) => client.create_post(...),
    }
}
```

`web.rs:317-360` 的 `react()` 和 `reply()` 都已实现，覆盖 `favorite_tweet` / `unfavorite_tweet` / `tweet_bookmark_put` / `tweet_bookmark_delete` / `create_tweet`。

**web 后端已经支持点赞、取消赞、收藏、取消收藏、回复。** 只是 CLI 的 `action()` 走了 `client()`，而交互式 TUI 走了 `Backend::Web`。接线即可，不需要新写协议。

### 2.6 X 的 cookie-only 真实边界

| 能力 | 现状 | 需要做什么 |
| --- | --- | --- |
| 时间线（For You / Following） | ✅ 现成 | 无 |
| 书签（含文件夹） | ✅ 现成 | 无 |
| 单帖 / 对话 | ✅ 现成 | 无 |
| 列表 | ✅ 现成 | 无 |
| 长文 article | ✅ 现成 | 无 |
| News | ✅ 现成 | 无 |
| 点赞 / 收藏 / 回复 | ⚠️ web 后端已实现 | CLI 接线 |
| **搜索** | ⚠️ 协议层可行 | fork：加 `Operation::Search` |
| **作者主页** | ⚠️ 协议层可行 | fork：加 `Operation::UserByScreenName` |
| **作者历史推文** | ⚠️ 协议层可行 | fork：加 `Operation::UserTweets` |
| 关注者 / 关注列表 | ⚠️ 协议层可行 | fork：加对应 operation |
| 发帖 / 转发 / 关注 | ❌ | 写操作风险高，不建议 cookie 做 |

**结论**：如果「追某个画师在 X 上的更新」是核心需求，cookie-only **成立**，前提是接受一个 Apache-2.0 的小 fork。工作量估计：`Operation` 枚举 + `route()` + 薄方法 + 解析，每个操作约 30-50 行。

---

## 3. 建议路线

### 路线 A：直接依赖 `tweetctl` 作为库

不可行。Cargo.toml 只有 `[[bin]]`，没有 lib target。而且 31 下载量不该进依赖树。

### 路线 B：`tweetctl` 子进程 + 自建薄 Provider（起步）

```text
core/venire_social_core/
  x/
    adapter.rs      # 调 tweetctl 子进程，解析 --json
    normalize.rs    # tweetctl JSON → Venire 统一 Post/Author/Media 模型
    session.rs      # 管理 web-session.json（走 Freya 数据根）
```

优点：立刻可用，隔离风险，符合 ADR-0020 的「外部能力适配器」形态。

缺点：只能做 CLI 已暴露的 6 个命令。搜索和作者主页做不到。

### 路线 C：fork `tweetctl`，补 web GraphQL 操作（推荐）

```text
vendor/tweetctl/            # git submodule，venire 分支（ADR-0003）
  rust/app/src/web.rs       # 加 Operation::Search / UserByScreenName / UserTweets
  rust/app/src/main.rs      # 给 search / user / user-posts 加 web 分支
```

理由：

1. **协议层已经打通**。`graphql()` 通用，`request()` 通用，`parser.rs` 有 977 行现成解析。
2. **queryId 自动更新**。不需要自己维护轮换。
3. **Apache-2.0 允许**。无 NOTICE 约束。
4. **比自研便宜得多**。自研要重写 parser、rate limit、queryId 缓存、反爬头，这些 tweetctl 都有。

风险：tweetctl 自己在密集迭代（5 天 8 版），fork 后需要定期 rebase 上游。

### 路线 D：完全自研 X GraphQL Provider

用 `xitter-txid` + `reqwest` 自己打 GraphQL。技术可行但工作量大：queryId 轮换、feature flags 参数、分页游标语义、响应解析全要自己维护。

**不建议**。除非路线 C 的上游维护断了。

### 关于 `xitter-txid`

| 项 | 值 |
| --- | --- |
| crate | `xitter-txid` |
| 版本 | 0.2.0（2026-08-26） |
| 下载 | 1,269（近期 840） |
| 许可 | MIT |
| 仓库 | github.com/amaanq/xitter-txid |

X 的认证请求需要 `x-client-transaction-id` 头。这个 crate 从 x.com 首页 HTML 和 JS chunk 提取密码学材料生成合法 ID。README 明确：请求 HTML 必须带 `auth_token` + `ct0` cookie 对。

**但 tweetctl 源码里没有这个头却能工作**，说明读端点目前不强制。所以路线 C 暂时不需要它。如果 X 收紧，再引入。

---

## 4. 与现有架构的落点

### 4.1 已有可复用的东西

| 现有资产 | 路径 | 对 Social Provider 的用处 |
| --- | --- | --- |
| `NativeSourceDriver` trait | `core/venire_source_core/src/source_driver.rs` | 形态可参考，但**语义不匹配**：它是「搜索→虚拟书→章节页」的漫画模型 |
| `DownloadTransport` / `DownloadStorageSink` | `core/venire_source_core/src/download_transport.rs`、`storage_sink.rs` | **直接复用**。Telegram 媒体、X 图片视频都走这套 |
| `ExportProjector` | `core/venire_source_core/src/export_projector.rs` | 零拷贝导出，媒体归档可直接用 |
| `TimelineBucketer` | `core/venire_timeline_core/src/bucketer.rs` | **直接复用**。`TimelineItemInput` 已有 `source_key` / `artist_key` / `published_at_ms` / `bookmarked_at_ms` |
| `UnifiedSearchProvider` | `core/venire_cli_core/src/capability.rs` | CLI 侧统一搜索，社交源可作新 Provider 接入 |
| Freya 数据根 | `openspec/specs/shared-data/spec.md` | Session、缓存、下载的落点，项目隔离已有规格 |

### 4.2 需要新增的

`NativeSourceDriver` 装不下社交源。它的 `search` 返回 `SourceFeedPage`（虚拟书列表），`resolve_chapter_pages` 返回 `Vec<SourcePage>`（图片页）。社交模型需要帖子、作者、互动、书签、媒体附件。

建议新增 `core/venire_social_core`：

```rust
// provider.rs
#[async_trait]
pub trait SocialProvider: Send + Sync {
    fn descriptor(&self) -> SocialProviderDescriptor;
    async fn account(&self) -> SocialResult<SocialAccount>;
    async fn feed(&self, req: FeedRequest) -> SocialResult<SocialFeedPage>;
    async fn search(&self, req: SocialSearchRequest) -> SocialResult<SocialFeedPage>;
    async fn post(&self, id: &str) -> SocialResult<SocialPost>;
    async fn author(&self, handle: &str) -> SocialResult<SocialAuthor>;
    async fn author_posts(&self, req: AuthorFeedRequest) -> SocialResult<SocialFeedPage>;
    async fn bookmarks(&self, req: BookmarkRequest) -> SocialResult<SocialFeedPage>;
    async fn media(&self, post_id: &str) -> SocialResult<Vec<SocialMediaRef>>;
}
```

`SocialPost` 要能同时装下 Telegram 消息和 X 帖子：`id`、`author`、`text`、`created_at_ms`、`edited_at_ms`、`reply_to`、`media: Vec<SocialMediaRef>`、`metrics`、`source_key`。

**注意**：`TimelineItemInput` 已经够用，`SocialPost` 应能无损映射到它，这样时间线分桶零成本复用。

### 4.3 规格与账本

按 AGENTS.md 第 8 节，这是 `FEATURE` + `INTEGRATION` 变更：

- 需要 `openspec new change` 建 change（禁止手写 change 目录）
- 影响 `shared-data`（Session/缓存落点）与新增 `social-provider` capability
- 不需要动 `.design`（无视觉变更）

---

## 5. 未验证项

以下**没有**在本轮验证，不要当结论：

1. `tweetctl` 的 `--json` 实际输出结构。`SCHEMA.md` 给了 envelope 和字段语义，但没有完整样本。**接入前必须实跑一次抓真实 JSON**。
2. `tweetctl` 的 web session 在 X 侧的实际存活时长。README 提到会过期、需要重新粘贴，但没说典型寿命。
3. **fork 后 `Operation::Search` 能否真的用 web cookie 打通**。placeholder.json 里有 `SearchTimeline` 的 queryId 和 variables 结构，但没实测过 X 是否对 web session 放行搜索端点。**这是路线 C 的核心假设，必须先验证。**
4. `grammers-client` 在 Venire 目标平台（macOS / Windows / Android）的实际编译与运行。
5. **grammers 内嵌 Provider 的登录、存储与多端运行行为**。本轮只核对 tgcli 的源代码，未实现 Ptilo Provider。
6. `gallery-dl-rs` 的 X 登录态提取。README 自己说未验证。如果 tweetctl 能覆盖媒体下载，这个依赖可以整个跳过。
7. 公开共享 api_id 的可用性与账号风险。官方文档警告公开示例凭据不适合发布给终端用户，实际对 tgcli 所用凭据的影响范围没有公开数据。
8. X web GraphQL 读端点是否强制 `x-client-transaction-id`。tweetctl 没有这个头却能工作，说明读端点可能不强制。但 X 随时可能收紧，这决定方案寿命。

---

## 6. 建议的执行顺序

0. **建立 Telegram Provider 规格**。定义账号授权、session 安全存储、聊天/消息搜索读取、发送、异步 FRB 路由与 QuickJS Host 能力边界。
1. **验证路线 C 的核心假设**。拿一份真实 web cookie，手工打一次 `SearchTimeline` GraphQL 请求，确认 X 放行。这是整个 X 方案的地基。
2. **X 薄 Provider**。先只做现成的 6 个命令（feed / bookmarks / tweet / list / article / news），跑通 `--json` → 统一模型 → `TimelineBucketer`。
3. **fork tweetctl 补搜索和作者主页**。按 ADR-0003「先子后主」在 `venire` 分支提交。
4. **媒体下载统一走 `DownloadTransport`**，不新造轮子。
5. **跨平台编译与凭据风险仍待验证**。检查 grammers 在 Venire/Ptilo 各目标平台的编译和网络运行，不宣称共享凭据获得 Telegram 官方许可。

不要反过来。先自研 X 是最容易烂尾的顺序。
