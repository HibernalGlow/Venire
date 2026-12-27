# Spec Delta

## ADDED Requirements

### Requirement: 桌面侧栏材质背景透出
当用户启用桌面侧栏系统材质时，系统 SHALL 让窗口背景透过侧栏半透明表面显示原生材质，并 SHALL 保持侧栏以外的内容表面不变。关闭材质或运行于不支持平台时，系统 SHALL 保持既有不透明背景。

#### Scenario: 支持平台启用材质
- **WHEN** 用户在 macOS 或 Windows 启用侧栏系统材质
- **THEN** 侧栏下方 SHALL 可见窗口原生材质，右侧内容面板 SHALL 保持既有不透明表面

#### Scenario: 关闭材质
- **WHEN** 用户关闭侧栏系统材质
- **THEN** 窗口根背景 SHALL 恢复既有不透明主题背景

#### Scenario: 不支持平台
- **WHEN** Ptilo 在不支持窗口材质的平台运行
- **THEN** 侧栏 SHALL 使用既有不透明背景且 SHALL NOT 变为透明
