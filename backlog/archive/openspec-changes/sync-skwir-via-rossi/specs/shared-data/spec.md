## ADDED Requirements

### Requirement: Venire 通过 Rossi 同步 Skwir 和独立 Wulfperl 数据

桌面端 Venire 与独立 Rossi SHALL 复用同一个设置同步开关、账号和加密通道，携带内嵌 Skwir 与独立 Wulfperl 的偏好及手工数据。各宿主继续使用原有本机文件，Freya 项目保持平级。

#### Scenario: 从现有设备换机
- **WHEN** 用户通过 Rossi 设置同步，将已有的收藏、固定标签和搜索预设同步至另一台桌面设备
- **THEN** 两个宿主 SHALL 共享合并后的手工数据，各自恢复可迁移偏好，无需 Wulfperl 单独配置云服务

#### Scenario: 设置同步关闭
- **WHEN** 用户仅启用其他同步项目
- **THEN** Venire SHALL 不采集或写回 Skwir 文件，常规合并上传时保留云端已有的桌面数据
