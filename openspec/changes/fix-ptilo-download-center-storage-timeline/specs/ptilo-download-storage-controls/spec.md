# Spec Delta

## ADDED Requirements

### Requirement: Android SAF 下载根授权与公共目录创建反馈
Android 下载设置 SHALL 明确反馈 SAF 持久读写授权的成功、取消或失败，并允许用户自动创建和检查公共 Download/Freya 下载目录。

#### Scenario: SAF 目录授权完成后注册并反馈
- **WHEN** 用户在 Android SAF 选择一个目录且系统返回持久化读写授权
- **THEN** 系统 SHALL 验证授权并将目录注册为活动下载根，同时显示成功状态

#### Scenario: SAF 选择取消或授权无效
- **WHEN** 用户取消 SAF 选择或系统没有授予持久化读写权限
- **THEN** 系统 SHALL 结束等待状态，不得注册目录，并向用户显示可理解的状态或错误

#### Scenario: 自动创建公共统一下载目录
- **WHEN** 用户请求创建默认统一下载目录
- **THEN** 系统 SHALL 通过 Android 存储 API 创建或确认 Download/Freya/ptilo 可用，并反馈最终目录或失败原因

#### Scenario: 共享存储不支持文件锁
- **WHEN** Android 共享存储返回不支持文件锁且用户选择统一落盘
- **THEN** 系统 SHALL 通过兼容的跨进程互斥方式保存布局及下载根，重启仍可读回，权限或空间错误仍须反馈

#### Scenario: 尚无可用于迁移的文件系统目录
- **WHEN** Android 用户选择统一落盘、创建公共目录或在没有可用文件系统目录时打开迁移向导
- **THEN** 系统 SHALL 检查公共目标的直接写入和重命名能力，成功后复用或注册该路径，保留已激活的自定义目录及 SAF 选择
- **AND** 不能直接写入时 SHALL 提示所需访问权限，不得把 SAF URI 当作文件系统路径
- **AND** 打开向导 SHALL 仅预检，预检未成功或没有待迁移文件时不得启动迁移

