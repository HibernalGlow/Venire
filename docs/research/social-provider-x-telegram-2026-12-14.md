# X 与 Telegram 接入调研（Rust 优先）

- **日期**：2026-12-14（第 3 版，按「cookie-only + 独立登录 + 不解析 tdata」重写）
- **范围**：为 Venire 的 Social Provider 层评估 X（Twitter）与 Telegram 的接入方案
- **关联**：[ADR-0002](./../adr/0002-core-flutter-separation-and-rust-first.md)（Rust-First）、[ADR-0004](./../adr/0004-source-contracts-prisma-and-engines.md)（源契约）、[ADR-0010](./../adr/0010-cross-platform-direct-network-rhttp-and-fallback.md)（直连网络）、[ADR-0017](./../adr/0017-composable-rust-cli-architecture.md)（CLI 架构）、[ADR-0020](./../adr/0020-ptilo-native-source-and-rust-download-transport.md)（Native Source + Rust 下载传输）
- **证据口径**：crates.io 官方 API、GitHub 公开页面、docs.rs、Telegram 官方文档、tweetctl 源码逐函数实测。所有数字均为 2026-12-14 抓取。

---

## 0. 结论先行

**硬约束（三条叠加）**：

1. 不接受任何需要申请 API 的路径
2. 不解析 tdata，必须自身独立登录
3. 不依赖用户已有的其他客户端安装

| 平台 | 结论 | 说明 |
| --- | --- | --- |
| Telegram | **当前约束下无解** | 独立登录必须 `api_id`；不申请就只能借第三方 ID，官方明确会触发 `API_ID_PUBLISHED_FLOOD` |
| X 读（时间线/书签/单帖/列表/长文/News） | **可行，现成** | `tweetctl` web session |
| X 搜索 / 作者主页 / 作者历史 | **可行，需小改** | fork `tweetctl`，`web.rs` 已是通用 GraphQL 客户端 |
| X 互动（赞/藏/回复） | **可行，需接线** | web 后端已实现（`feed.rs:116`），只是 CLI 未接 |

**一句话**：X 的 cookie-only 比上一版报告写的宽得多——搜索和作者主页都能做，代价是一个 Apache-2.0 允许的小 fork。Telegram 撞上了协议层的硬墙，需要重新决策。

---

## 1. Telegram：三条约束的交集是空集

这是本轮最重要的发现，必须直说。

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

### 1.2 路径穷举

| 路径 | 需要申请 | 需要 tdata | 结论 |
| --- | --- | --- | --- |
| 自己申请 api_id | ❌ 违反约束 1 | — | 排除 |
| 硬编码第三方 api_id | 不需 | 不需 | 触发 `API_ID_PUBLISHED_FLOOD`，违反条款，排除 |
| 读 tdata | 不需 | ❌ 违反约束 2 | 排除 |
| **Bot API（@BotFather token）** | **不需 api_id** | **不需** | **唯一出口，见 1.3** |

**这不是选型问题，是约束自相矛盾。** 必须放宽其中一条。

### 1.3 唯一出口：Bot API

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

**这是产品定位问题。** 必须先回答：Venire 的 Telegram 功能是「用户自己的账号」还是「订阅内容源」？

### 1.4 如果放宽约束 1（允许申请 api_id）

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

### 1.5 `dgrr/tgcli`：它把 api_id 硬编码了

源码实测（`src/tg/mod.rs:9-10`）：

```rust
pub const API_ID: i32 = 32529142;
pub const API_HASH: &str = "cf7543485b4c077f67423f57fe42911f";
```

32529142 是 Telegram Desktop 的公开 ID，不是作者自己申请的。**这正是官方文档点名会触发 `API_ID_PUBLISHED_FLOOD` 的做法。** 26 stars 的项目替你做的这个决定，不建议跟。

它的真正价值是抄设计不是依赖：

1. **`sync` 与 `daemon` 分离**。`sync` 周期性拉取（cron / 按需 / 补漏），`daemon` 长连接实时监听。README 明确「大多数场景用 sync」。
2. **checkpoint 存库，不存内存**。`--full` 强制忽略 checkpoint 重来。
3. **`--stream` 输出 JSONL**。给 Agent / 管道消费的接口形态，与 ADR-0017 契合。

注意：v0.3.7 的 changelog 就是在改 `--output` → `--dest` 的参数冲突，CLI 契约不稳定，不要当依赖。

### 1.6 Telegram 落点建议

```text
core/venire_social_core/
  provider.rs                     # SocialProvider trait
  model.rs                        # Post / Message / Author / Media / Bookmark 统一模型
  telegram/
    bot/                          # Bot API 路径（约束内可行）
      client.rs                   # api.telegram.org 长轮询 / webhook
      media.rs                    # 媒体下载 → 复用 DownloadTransport
    mtproto/                      # MTProto 路径（需放宽约束 1）
      credentials.rs              # api_id/api_hash 管理
      client.rs                   # grammers Client 生命周期 + Session 持久化
      sync.rs                     # checkpoint 增量同步
```

- **不要**把 `tgcli` 作为子进程依赖。
- **要**复用 ADR-0020 的 `DownloadTransport` / `DownloadStorageSink`。
- Session 存储走 Freya 数据根（`shared-data` 规格要求项目隔离），不要写 `~/.tgcli/`。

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
5. **Bot API 是否满足产品需求**。这是产品决策，见 1.3。
6. `gallery-dl-rs` 的 X 登录态提取。README 自己说未验证。如果 tweetctl 能覆盖媒体下载，这个依赖可以整个跳过。
7. 硬编码 api_id 的封号风险。官方文档明确会触发 `API_ID_PUBLISHED_FLOOD`，但实际影响范围没有公开数据。
8. X web GraphQL 读端点是否强制 `x-client-transaction-id`。tweetctl 没有这个头却能工作，说明读端点可能不强制。但 X 随时可能收紧，这决定方案寿命。

---

## 6. 建议的执行顺序

0. **先决策 Telegram**。三条约束下无解，必须选：放宽约束 1（申请 api_id）、接受 Bot API 的功能限制、或砍掉 Telegram。**这一步不做，后面全是白工。**
1. **验证路线 C 的核心假设**。拿一份真实 web cookie，手工打一次 `SearchTimeline` GraphQL 请求，确认 X 放行。这是整个 X 方案的地基。
2. **X 薄 Provider**。先只做现成的 6 个命令（feed / bookmarks / tweet / list / article / news），跑通 `--json` → 统一模型 → `TimelineBucketer`。
3. **fork tweetctl 补搜索和作者主页**。按 ADR-0003「先子后主」在 `venire` 分支提交。
4. **媒体下载统一走 `DownloadTransport`**，不新造轮子。
5. **Telegram 按第 0 步的决策落地**。

不要反过来。先自研 X 是最容易烂尾的顺序。
