# Proposal

## Why

用户希望先接入 X（Twitter），满足搜索帖子、搜索用户、查看动态、点赞和关注，并让 Ptilo 的 Rust 后端可以直接消费结果。移动端是主要使用场景，认证需要只维护一条路径。系统采用桌面浏览器导出的 Cookie Editor JSON 作为唯一导入格式，导入一次后把加密会话同步到移动端和其他设备。这样不需要分别维护内置 WebView、系统浏览器 Cookie 读取、桌面浏览器数据库解析和手动 Cookie 输入。

本变更属于 **FEATURE、ARCHITECTURE、INTEGRATION**。它建立 X 的 Rust SocialProvider 契约，优先接入统一的会话 broker 和原生 Rust transport，同时为桌面 `xsh` 与 QuickJS 保留可控的替换边界。

## What Changes

- 新增 `social-provider` capability，定义 X 账号、帖子、用户、搜索、时间线、点赞和关注的框架无关契约。
- 在 Rust core 建立 `XSessionBroker`、`XCredentialStore` 和 `XConnector`。Cookie Editor JSON 只在导入边界解析一次，之后由安全存储和加密同步提供会话。
- 移动端和桌面端使用同一份 Rust X transport。桌面 `xsh` 只作为可选的开发验证适配器，不再作为移动端运行时依赖或第二套登录流程。
- 规定 X 的真实写操作必须经过 Rust connector 的显式动作接口，返回成功、认证失败、限流、权限不足和结果未知等可区分状态。
- 规定 QuickJS 只能作为可替换的请求执行器或解析实验适配器。它只能获得不含 Cookie 的会话引用，插件不得读取浏览器 Cookie、宿主 Token 或核心数据库。
- 为移动端提供导入后直接使用的能力，不新增 WebView Cookie 自动提取、系统浏览器 Cookie 回读或手动粘贴 Cookie 入口。
- 为 Rust 单元测试、CLI JSON fixture、QuickJS transport 互操作和桥接层调用预留验证锚点。

## Capabilities

### New Capabilities

- `social-provider`: 为 X 等社交平台提供账户、内容查询和受控互动的统一 Rust 契约，本变更先实现 X。

### Modified Capabilities

- 无。现有 `backend-contracts`、`module-integration` 和 `shared-data` 的长期要求保持不变，本变更通过新 capability 消费这些边界。

## Impact

- 受影响代码将集中在 `core/` 的新 Rust social crate、未来的 FRB/CLI bridge，以及 Ptilo 的社交入口装配层。
- 桌面开发环境增加 `xsh` 可执行文件探测和版本/JSON 能力检查，不能把绝对路径写入发布配置。
- QuickJS 侧只复用现有 `VenireQjsPluginHost` 和 `extern` 信封，不修改现有图站插件 ABI。
- 本阶段不修改 `vendor/rossi` 或 `vendor/ptilo` 上游源码，不接入 Telegram，也不把 X 账号 Cookie 写入普通插件配置。
- out of scope：X 官方 Developer API、内置 WebView 登录、系统浏览器 Cookie 自动提取、桌面浏览器数据库解析、手动粘贴 Cookie、私信、发帖、回复、媒体上传、书签和真实账号截图验收。
