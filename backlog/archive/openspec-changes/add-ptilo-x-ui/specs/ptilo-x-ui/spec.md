# Spec Delta

## Purpose

让用户从 Ptilo 桌面侧栏与移动端站点切换器进入独立的 X 站点，完成 Cookie Editor JSON 会话导入、本地安全存储恢复、WebDAV 加密同步与撤销，并在在线后端停编或不可用时准确展示降级状态，离开后回到原图库浏览位置。

**Out of Scope** 不提供内置 WebView 登录、移动端系统浏览器 Cookie 回读、手动单字段粘贴 Cookie、发帖、回复、私信、书签、媒体上传或跨站图库聚合搜索。

## ADDED Requirements

### Requirement: X 站点入口与能力降级页面

系统 SHALL 在桌面侧栏与移动端站点切换器提供独立 X 站点入口，继承 `venire.DESIGN` 的 `themes`、`tokens.typography`、`tokens.spacing`、`tokens.radius`、`voice.errors` 与 `policy.a11y`，并沿用宿主页面转场与减少动态效果偏好。

#### Scenario: 打开与返回
- **WHEN** 用户从桌面侧栏或移动端顶栏站点胶囊选择 X
- **THEN** 系统 SHALL 将 X 设为活动站点并显示选中态，进入独立 X 页面后尝试恢复本地会话并查询 `x.capabilities`。手机通过页首站点选择器、桌面通过侧栏切回其他站点时 SHALL 恢复来源图库浏览位置。未进入 X 时不得访问 `x.*` 接口。

#### Scenario: 首次选择与冷启动恢复
- **WHEN** 已有站点清单缺少 X 或上次关闭时停留在 X
- **THEN** 系统 SHALL 在现有五项直达站点（Pixiv、Pawchive、Danbooru、Yande.re、Telegram）之后提供唯一 X 入口，保持 Pawchive 快捷位与原有 13 个主导航项不变。首次选择时持久化独立站点 `x`（无图源绑定），冷启动时恢复活动站点且不挂载图库或触发作品刷新。离开 X 时 SHALL 销毁页面内的临时输入，工作区快照只保留首页标识。

#### Scenario: 在线后端停编或不可用时的准确降级展示
- **WHEN** `x.capabilities` 返回 `available = false`（例如 xsh 与 Go Hub 处于停编状态）
- **THEN** 页面 SHALL 明确展示当前 X 在线后端已暂停/不可用的原因与下一步可行操作（而不是只显示原始错误码），并将帖子搜索、用户搜索、用户动态、点赞与关注全部标记为不可用且禁止触发在线请求，即使本地已有已认证会话亦不得将其显示为在线可用。

#### Scenario: 桌面系统浏览器自动获取、Cookie Editor JSON 导入、加密同步与撤销
- **WHEN** 用户在桌面端触发系统浏览器登录与本机 Chromium 浏览器自动获取会话，或在双端提交 Cookie Editor JSON、执行 WebDAV 推送/拉取或撤销会话
- **THEN** 系统 SHALL 仅通过 `PtiloXClient` 调用 Rust-only 桥接完成浏览器打开、Cookie 读取与安全存储封装、加密同步或撤销，提交后立即清空输入框，不在页面、日志或错误提示中回显 `auth_token`、`ct0` 或原始 JSON；导入缺少字段或同步失败时展示可理解的中文/英文提示与重试或配置指引。

#### Scenario: 在线后端可用时的受控查询与互动
- **WHEN** `x.capabilities` 返回 `available = true` 且会话已认证
- **THEN** 页面 SHALL 允许执行帖子搜索、用户搜索、用户动态分页查询，以及显式的点赞、取消点赞、关注与取消关注动作；对 `X_RESULT_UNKNOWN`、限流、权限不足与认证失效分别展示清晰提示，且禁止自动重放写操作。

#### Scenario: FRB 传输层敏感异常脱敏与未知写结果映射
- **WHEN** `PtiloRustFrbTransport` 执行 `x.*` 调用时发生底层异常
- **THEN** 传输层 SHALL 对错误消息与遥测字段脱敏，不得泄露原始异常中的 Cookie 或密钥内容；对写操作（`x.like`、`x.unlike`、`x.follow`、`x.unfollow`）SHALL 映射为不可重试的 `X_RESULT_UNKNOWN`，其余 `x.*` 传输异常 SHALL 映射为不可重试的 `X_UNAVAILABLE`。
