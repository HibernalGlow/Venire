# Tasks

## 1. Rust 社交 core 与会话 broker

- [ ] 1.1 新增 `core/venire_social_core` crate，定义 X 能力描述、账号、帖子、用户、分页、动作结果和统一错误模型，并为会话导入、查询和动作 Requirement 增加 `openspec/ids.yaml` 稳定 ID；验证 `cargo test --manifest-path core/venire_social_core/Cargo.toml` 与 `openspec validate --specs --strict` 通过。
- [ ] 1.2 定义 `XSessionBroker` 与 `XCredentialStore`，解析 Cookie Editor JSON，只保留 `auth_token`、`ct0` 和必要域信息，生成不透明 session reference；验证缺字段、重复字段、过期字段和撤销路径不会发起外部请求。
- [ ] 1.3 定义加密跨设备同步 envelope，保证原始 Cookie 不进入普通设置、日志、帖子、用户或 QuickJS 参数；验证导出、导入、删除和恢复测试覆盖移动端路径。
- [ ] 1.4 定义 `SocialProvider` 与 `XTransport` 的异步边界，覆盖空参数、能力声明、分页和 `ResultUnknown` 不可自动重放语义；验证 Rust 单元测试覆盖每个公开操作和错误类别。

## 2. 移动端和桌面端共用 Rust X transport

- [ ] 2.1 实现基于 `XSessionBroker` 的 Rust X transport，加入请求超时、响应大小上限、认证失败、限流、权限不足和结果未知映射；验证未导入会话时不发起网络请求。
- [ ] 2.2 添加搜索帖子、用户查询、用户动态、点赞、取消点赞、关注和取消关注的 JSON fixtures 与解析测试；验证 fixture 解析只生成 `venire_social_core` DTO，不泄漏 Cookie 或原始命令行字段。
- [ ] 2.3 添加 Android、iOS、macOS 和 Windows 的能力探测与版本诊断。移动端不得依赖 `xsh` 可执行文件；验证没有有效 session reference 时能力明确标记为需要认证。
- [ ] 2.4 可选添加受控 `xsh --json` 桌面诊断 transport，复用同一份 session reference；验证它不会引入第二套浏览器读取、登录或 Cookie 存储流程。

## 3. QuickJS 边界验证

- [ ] 3.1 在 `venire_source_contracts` 增加 X transport capability 契约测试，确认现有 `VenireQjsPluginHost` 可以传递非敏感 session reference、取消任务并返回结构化结果；验证不传 session reference 时返回需要认证。
- [ ] 3.2 编写一份仅使用测试 endpoint/fixture 的 X QJS bundle，验证 `extern` 信封、分页和错误映射，不读取文件系统、不读取浏览器 Cookie、不写入普通插件配置；验证该测试 bundle 不会被注册为生产 X provider。
- [ ] 3.3 明确 QJS 宿主只能通过 session broker 访问会话，禁止 `auth_token`、`ct0` 和完整 Cookie 字符串进入 `extern`；验证 native Rust transport 仍是移动端默认路径。

## 4. Rust bridge 与 Ptilo 装配

- [ ] 4.1 通过现有 FRB/CLI bridge 暴露 `x.session.importBrowserJson`、`x.session.sync`、`x.session.revoke`、`x.account`、`x.searchPosts`、`x.searchUsers`、`x.userTimeline`、`x.like`、`x.unlike`、`x.follow`、`x.unfollow`；验证 Dart/Kotlin 只做 DTO 编解码，不能直接启动 `xsh`、读取 Cookie 数据库或调用 QJS。
- [ ] 4.2 注册 X provider 的能力描述和按需初始化路径，确保没有已导入会话时不影响 Rossi、Ptilo 其他模块；验证初始化失败隔离测试和 Rust-first 路由测试。
- [ ] 4.3 为 bridge 增加取消、认证失败、限流、权限不足、同步失败和结果未知的结构化映射；验证每种错误在 Dart 测试中保持可区分，不被折叠成普通字符串。

## 5. 真实验证与交付记录

- [ ] 5.1 使用用户明确授权的 Cookie Editor JSON 会话完成一次搜索帖子、用户动态、点赞和关注验证；验证记录导入来源、connector 版本、平台、时间和结果类型，禁止记录 Cookie。
- [ ] 5.2 在移动端恢复同一加密会话，完成一次读取请求和一次显式写操作验证；验证不需要重新读取系统浏览器 Cookie，并记录未执行的平台验证。
- [ ] 5.3 执行 Rust core、bridge、QuickJS fixture 和相关 Flutter 测试，并记录 focused green tests、环境缺失和未知行为。
- [ ] 5.4 对照 proposal、design、social-provider spec 和 `venire.DESIGN` 完成变更分类、规格覆盖、设计漂移和 out of scope 检查；验证 `openspec validate --specs --strict` 通过后再决定是否归档。

## Workflow follow-up

- 在用户明确要求进入实现后，运行 `openspec instructions apply --change "add-x-social-provider" --json` 并进入 apply workflow。
- 完成实现与验证后，再同步长期 `openspec/specs/social-provider/spec.md` 并归档变更。
