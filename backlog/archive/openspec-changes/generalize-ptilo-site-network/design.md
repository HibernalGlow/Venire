# Design

## Context

参见 `proposal.md` 的 Why。`ptilo-network::SourceNetworkPolicy` 已定义按 `source_id` 关联的传输模式、DoH、ECH、SNI、代理和超时字段，但当前只在 crate 内定义，`ptilo-engine` 的有效设置与外站请求客户端尚未消费它。Pixiv API 等目标已有独立 Rust 传输路径和旧设置键。实施须遵循 ADR-0018 的 Rust 单一真源、生成绑定和适配层边界，并保留子模块未提交改动。

## Goals / Non-Goals

**Goals:**

- 把 `SourceNetworkPolicy` 作为 Ptilo 站点网络策略的单一 Rust 契约，支持标准化站点 ID 和策略序列化。
- 在后端设置存储与真实请求客户端之间打通策略读取，使每个已注册外站（Pixiv 除外）能分别直连、跟随系统代理或使用自定义代理。
- Rust 外站客户端与 QuickJS 站点插件读取同一份站点策略；QuickJS HTTP 配置按插件运行时隔离，避免不同站点互相覆盖。
- 主动测速使用站点实际访问的基础 URL，组合测试连接模式、DoH 与 SNI 选项。成功收到任意 HTTP 状态响应即视为网络连通，测量到响应头的延迟。
- 选择成功候选中延迟最低的方案。若直连延迟不超过最低延迟加 `max(50 ms, 最低延迟的 10%)`，优先选择该直连方案。测速全部失败时保留原配置。
- 提供按站点选择和编辑策略的 Ptilo Flutter 设置面板，配置经既有 `settings.set` 持久化。
- 保持 Pixiv 现有目标级传输模式与旧设置键兼容。

**Non-Goals:**

- 不把 Flutter 包 `venire_network_direct` 变成第二份 Ptilo 网络真源；该包当前只有自身测试导入。
- 不重写 Pixiv ECH、图片分流或自动调优算法，不改变站点 API 和数据模型。
- 不修改 `venire.DESIGN`，不新增外部网络依赖。

## Decisions

### 以 `ptilo-network` 的既有策略模型为唯一策略契约

扩展既有 `SourceNetworkPolicy` 以表达站点域名 IP 覆盖和站点级设置，并保持 camelCase JSON 序列化兼容。`ptilo-engine` 从设置键 `network.sitePolicies` 读取以小写站点 ID 为键的 JSON 映射。未配置站点时根据现有 Pixiv 或外站默认路由生成有效策略，不复制 Pixiv 的主机名和 IP 回退池。

选择此方案是因为该 crate 已是框架无关 Rust 网络共享层。把策略放到 Dart 公共包会绕开 Ptilo Rust 后端单一真源，也无法让 Rust 外站客户端直接消费。

### 外站请求经统一站点客户端工厂

外站凭据上下文携带有效站点策略；共享 HTTP 客户端工厂按策略配置显式代理、`no_proxy`、超时、域名解析覆盖和 TLS SNI。站点直连解析使用现有 `DirectDnsService`，解析结果只绑定到该站点请求客户端。SNI 绕过继续使用证书验证，并保留原始 URL 主机名用于 Host 和证书校验。Pixiv 已有 `PixivNetworkTarget` 的 ECH / 兼容路由继续走其专用客户端。

未选该方案时，各外站调用点会继续各自创建 `reqwest::Client`，容易遗漏某些站点 API；把模式映射到 Dart client 同样无法覆盖 Rust 网络调用。

### Pixiv 保持在通用站点策略之外

站点策略编辑器、Rust 外站策略解析和 QuickJS 站点策略注入均排除 `pixiv`。Pixiv API、OAuth、网页与图片继续使用各自已有的目标级传输路径及旧设置键，不读取 `network.sitePolicies.pixiv`。这样可避免把 Pixiv 的多目标直连、ECH、绕代理与兼容路由折叠进通用外站客户端。

### Flutter 复用现有设置体验

保留网络设置页中的独立站点选择与策略编辑区域，并在站点管理列表的每个支持站点上提供网络策略入口。站点管理入口直接打开该站点的策略编辑器，不要求用户再次选择站点。使用已有设置容器、表单控件、颜色和排版令牌，并复用 `PtiloSettingsStore` 保存 JSON 配置。Pixiv 不出现在通用策略入口中。标签和说明使用现有 slang 本地化文件。控件按 Material 3 Expressive Flutter 规范实现，无新增自定义动效。

## Risks / Trade-offs

- [配置 JSON 损坏可能使单站点设置失效] → 对每个站点单独解析和校验，坏条目回退该站点默认策略，不影响其他站点。
- [站点 ID 大小写或旧别名可能造成重复配置] → 加载和写入前统一 trim 与小写，保留未知 ID 配置以支持站点目录增量加载。
- [SNI 绕过可能与站点证书配置不兼容] → 只在用户显式启用时应用，保持证书校验，连接失败时返回原始站点错误。
- [旧 Pixiv 网络设置键仍需长期支持] → 暂不删除或自动迁移旧键，测试覆盖旧键读取与新策略覆盖优先级。

## Migration Plan

新增 JSON 设置键默认为空；不改写现有数据库或 Pixiv 旧键。应用升级后无站点条目时走原有路径。用户保存某站点配置后只影响该站点。回滚代码时 JSON 键可保留且不会影响旧版本未识别的设置读取。

## Out of Scope

- 不迁移全量应用网络请求到一个新 HTTP 栈，不触碰独立版 Ptilo Compose UI。策略适用于 Ptilo Rust 外站 API 和 QuickJS 站点插件发出的 HTTP 请求。
- 不将 Pixiv 请求接入通用站点网络策略或改写既有 Pixiv 路由。
- 不更改账号认证、站点启用状态、下载队列或图片缓存策略。
- 不更新历史 ADR 或生成新的迁移账本。
