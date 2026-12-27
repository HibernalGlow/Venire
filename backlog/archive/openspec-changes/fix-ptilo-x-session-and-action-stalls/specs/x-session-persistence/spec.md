# Spec Delta

## Purpose

在同一设备的 Ptilo 调试版与发布版之间持久复用已授权的 X 会话，并避免应用启动时反复请求钥匙串访问。

## ADDED Requirements

### Requirement: X 会话本机持久化
系统 SHALL 将已授权 X 会话写入 Freya 的 Ptilo 私有配置目录，并允许同一设备上的调试版与发布版读取同一会话。

#### Scenario: 重启后恢复会话
- **WHEN** 用户已导入有效 X 会话并重新启动 Ptilo
- **THEN** 系统 SHALL 从 Freya 的 Ptilo 配置目录恢复会话，且不得为该会话读取 macOS login Keychain

#### Scenario: 首次兼容迁移
- **WHEN** 本机配置目录尚无 X 会话但旧安全存储中存在有效会话
- **THEN** 系统 SHALL 将会话迁移到本机配置目录，确认写入成功后删除旧安全存储项

#### Scenario: 用户撤销会话
- **WHEN** 用户显式撤销本机 X 会话
- **THEN** 系统 SHALL 删除本机配置文件和兼容存储项，并使当前进程内的 session reference 失效

### Requirement: 本机 X 会话文件访问隔离
系统 SHALL 将本机 X 会话文件限制在 Freya Ptilo 私有配置目录，采用原子写入，并避免在日志、普通设置或 UI 中暴露会话密钥与 envelope。

#### Scenario: 配置写入中断
- **WHEN** 写入 X 会话文件时进程中断
- **THEN** 下次启动 SHALL 读取此前完整文件或报告会话不可用，不得接受部分文件作为有效会话

#### Scenario: 非 Ptilo 数据路径调用
- **WHEN** X 会话存储操作无法解析有效的 Freya Ptilo 数据路径
- **THEN** 系统 SHALL 返回固定存储错误，不得退写到应用 bundle、当前工作目录或普通偏好设置

范围外（out of scope）：跨设备同步格式、X Cookie 导入流程、除会话存储外的其他凭据迁移。
