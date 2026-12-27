# Spec Delta

## ADDED Requirements

### Requirement: 原生插件随应用构建与签名分发
平台原生插件代码 SHALL 随宿主应用构建并包含在对应平台的发布产物中；移动端 SHALL NOT 下载、安装或从应用可写目录加载新的原生可执行代码。

#### Scenario: Android 发布插件宿主
- **WHEN** 构建 Android 发布包
- **THEN** Go Hub 与其他原生插件产物 SHALL 仅包含请求的 Android ABI，并随宿主包一同分发

#### Scenario: iOS 发布插件宿主
- **WHEN** 构建 iOS 发布包
- **THEN** 插件原生代码 SHALL 静态链接或随 App Bundle 一同签名，不依赖运行时下载的可执行代码

#### Scenario: 安装后请求新增原生插件
- **WHEN** 已安装的移动端应用收到尚未随包提供的原生插件
- **THEN** 宿主 SHALL 拒绝执行并返回可识别的未打包插件错误
