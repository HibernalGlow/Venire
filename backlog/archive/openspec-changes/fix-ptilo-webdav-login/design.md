## Context
FlClash 的 WebDAVForm 依赖应用私有的设置、主题与本地化。Ptilo 的同步由 Rust 执行，密码与公开配置分开保存。
## Goals / Non-Goals
同账户复用，目标切换隔离。保留原文件路径和同步格式。
## Decisions
把 FlClash 的表单和密码行适配到 venire_settings_kit。保存的密码由后端使用，普通状态与导出均不携带明文。输入新密码时可切换可见性。复用现有 Rust 传输与桥接。
## Risks / Trade-offs
只读实测无法验证写入配额。使用本地服务验证上传和下载。
