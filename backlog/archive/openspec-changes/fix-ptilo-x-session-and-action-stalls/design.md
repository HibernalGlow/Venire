# Design

## Context

X 会话由 Rust broker 管理，但宿主目前把加密 envelope 与其 key 写入 macOS login Keychain fallback。Rust X RPC 可以访问已初始化的 `LocalEngine`，其数据库位置位于 Freya 的 Ptilo 项目目录。XService 的请求 future 当前没有默认时限，Flutter 页面只有在调用返回后才解除忙碌状态。

## Goals / Non-Goals

**Goals:**

- 让同一 Freya Ptilo 项目下的 Debug 与发布构建共享本机会话。
- 对旧 Keychain 项执行一次兼容迁移，之后启动恢复不再读取该项。
- 在 Rust 请求边界确保所有 X 查询和写入都有时限。
- 写操作超时返回 `X_RESULT_UNKNOWN`，不重放动作。

**Non-Goals:**

- 不改变 WebDAV 加密同步协议与 X 登录方式。
- 不自动查询或修正真实账号动作状态。
- 不修改视觉布局，也不再次向真实账号发起点赞或关注。

## Decisions

### Freya 本机文件作为宿主持久化

通过 `LocalEngine.database_path()` 定位 `projects/ptilo/config/x-session.v1.json`。Rust 暴露受限的 `x.session.local.read/write/delete` RPC，Dart 只负责调用和兼容迁移。写入使用同目录临时文件、同步后原子替换；目录和文件在 Unix 上分别限制为当前用户可读写与仅当前用户可读写。Windows 依赖 Freya 项目目录继承的当前用户 ACL。

不继续依赖 login Keychain 作为常规读取路径，因为应用签名或构建身份变化会造成反复授权。旧存储只在本机文件不存在时读取，只有文件写入成功后才删除旧项。envelope 与解密 key 都保存在该私有文件中，因此它依赖 Freya 目录权限和设备账户保护，不能抵御同一系统账户下的恶意进程。使用独立 Keychain key 会保留当前反复授权问题，不满足跨构建复用目标。

### X 请求默认时限

在 `venire_social_core` 的 XService 请求 future 上执行统一时限，读取请求采用 20 秒，写请求采用 15 秒。超时会丢弃当前 transport future。读取映射为 `X_REQUEST_FAILED`，写入映射为 `X_RESULT_UNKNOWN`。传入 request ID 的请求仍可显式取消；取消写入继续按结果未知处理。

Flutter 已有 `finally` 忙碌状态释放和 `X_RESULT_UNKNOWN` 提示。补测验证延迟 transport 下页面能够恢复交互，且不会自动重试。

## Risks / Trade-offs

- [风险] Freya 配置文件在当前用户账户内可读 → 使用私有目录权限、原子写入并避免日志暴露。与现有 macOS Keychain 相比，安全边界变为当前账户文件权限，需在产品说明中保持透明。
- [风险] 超时前服务端可能已完成写入 → 统一显示结果未知，清除乐观状态，不自动重发。
- [风险] Rust engine 未初始化时无法定位 Freya 文件 → 返回固定存储错误，不回退到工作目录或应用 bundle。

## Migration Plan

1. 读取 Freya 会话文件，存在时直接恢复 Rust session。
2. 文件不存在时尝试读取旧 Secure Storage 项，将其迁入 Freya 文件。
3. 确认文件写入成功后删除旧项。迁移失败时保留旧项并报告错误。
4. 用户撤销时同时清理 Freya 文件和旧项。

回滚时可删除新文件并由旧项恢复；本次实现不删除 Freya 数据库或其他项目数据。
