# Spec Delta

## ADDED Requirements

### Requirement: 桌面侧栏材质即时应用与透明度定制
桌面侧栏材质 SHALL 在 Venire 聚合入口和独立 Ptilo 入口即时应用；用户 SHALL 能在侧栏定制中调节并持久化材质背景不透明度，默认值为 50%。该设置 SHALL 仅影响 macOS 与 Windows 桌面侧栏，并遵循 `venire.DESIGN` 的可读性约束。

#### Scenario: 在 Venire 聚合入口启用材质
- **WHEN** 用户在运行中的 Venire 聚合应用开启侧栏材质
- **THEN** 当前桌面窗口 SHALL 应用平台支持的原生材质，侧栏 SHALL 以保存的不透明度透出材质，且无需重启应用

#### Scenario: 调节并保存背景不透明度
- **WHEN** 用户在侧栏定制中调整材质背景不透明度
- **THEN** 侧栏 SHALL 即时显示调整结果，设置 SHALL 持久化，并在下次启动后继续使用

#### Scenario: 关闭材质后保留定制值
- **WHEN** 用户关闭侧栏材质开关
- **THEN** 窗口 SHALL 移除原生材质，侧栏 SHALL 恢复不透明背景，已保存的不透明度 SHALL 保留以供再次启用

#### Scenario: 当前平台不支持材质
- **WHEN** 用户在不支持侧栏系统材质的平台打开侧栏定制
- **THEN** 材质开关和不透明度控件 SHALL 不显示，原有侧栏外观 SHALL 保持不变
