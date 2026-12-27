# Design

## Context

移动端和桌面共用 Ptilo 的 Rust 路由。xsh 的 core 包已有搜索、动态、点赞和关注实现。现有 QuickJS 图站插件的 extern 会把参数交给插件，不能承担会话管理。

## Goals / Non-Goals

只维护一份请求实现和一个 Cookie Editor JSON 导入入口。范围外（out of scope）包括独立 CLI 进程、浏览器数据库提取、WebView 登录、第二套 GraphQL、生产 QuickJS transport、新 UI、Telegram、发帖和私信。

## Decisions

- vendor/xsh 是 HibernalGlow/xsh 的真实子模块，venire 分支跟踪上游 master 的更新。复用 core、models 及用户时间线解析器，fork 仅补关键词搜用户和受限的进程内入口。
- Go 以 c-archive 编译，由 Rust 内部适配层链接。Go 没有现成 Rust 绑定，故仅在此处以 C ABI 传递有界请求和结果，调用方负责释放返回内存。上游有等价稳定库接口时退役此层。Flutter 走 PtiloBackendRouter 和 FRB，CMP 走 UniFFI。阻塞调用移到工作线程，通过上下文取消。
- venire_social_core 统一管理凭据、请求约束、分页、DTO 和错误。Ptilo 的引擎负责按需装配。会话引用只在宿主授权时交出，浏览器导出只进入导入边界。设备安全存储保存解密密钥和会话密文；启用 HTTPS WebDAV 且配置密码时，Rust 使用 WebDAV URL、用户名和密码经 PBKDF2-HMAC-SHA256（600,000 次）派生相同的 X 专用密钥，让其他已配置同一同步账号的设备直接恢复 envelope。密钥本身不上传，只上传认证加密的信封。未配置可派生凭据时使用本机随机密钥，X 会话保持本机可用且不参与跨设备同步。撤销清除本地会话和待同步副本。
- QuickJS 仅用于契约实验。插件不得获得密钥和 Cookie。原生库不可用时明确报告，禁止切换到插件执行写操作。
- 互动请求只有明确确认才返回成功。超时、取消或断线造成结果未知时禁止自动重放。所有错误仅跨边界传递固定类别。

## Risks / Trade-offs

应用需承载 Go 运行时，按目标 ABI 构建，检查最终链接和移动端体积。X 的非公开接口可能变化，离线测试无法确认真实账号权限。

## Migration Plan

先固定子模块和接口，验证 Go、Rust 和跨语言链接，再接入 Ptilo 现有生成绑定及安全存储。升级时在 fork 的 venire 分支合并 upstream/master，复跑上述检查后再更新 gitlink。回滚时取消 X 路由和依赖，撤销本地会话。

## Open Questions

真实账号可用性、移动端启动和已授权设备的同步验收仍需实测。
