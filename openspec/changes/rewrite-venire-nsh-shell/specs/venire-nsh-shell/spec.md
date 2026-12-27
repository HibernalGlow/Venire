# Spec Delta

## Purpose

定义 NSH Reader 如何保留轻量界面控制，同时通过统一阅读会话安全读取归档页面，并在桌面 GPU 视口呈现解码内容。

## ADDED Requirements

### Requirement: NSH 阅读器呈现本地归档页面
NSH Reader MUST 按稳定页序呈现本地 ZIP/CBZ 中受支持的图像页面，并在 Rust 阅读会话中处理来源读取、解码与页边界；界面控制只发送页面导航等小型命令。

#### Scenario: 打开并翻阅真实 CBZ
- **WHEN** 用户打开包含多个受支持图像条目的有效 CBZ 并导航到另一页
- **THEN** Reader 按确定页序显示对应解码页面，首尾导航保持在有效页范围内

#### Scenario: 页面进入 GPU 视口
- **WHEN** Rust 阅读会话完成当前页解码并将其交给 NSH GPU 视口
- **THEN** 视口更新可见页面纹理，页面像素不会作为整页数据经 TSX 控制桥传输

#### Scenario: 归档无效或页面无法解码
- **WHEN** 用户打开损坏归档或当前页无法解码
- **THEN** Reader 返回可识别的来源/解码失败状态，保留界面可响应性且不显示上一页作为当前成功结果

#### Scenario: 使用原生平台宿主
- **WHEN** NSH Reader 在需要平台原生集成的宿主上运行
- **THEN** 原生代码只提供文件授权、窗口或显示集成，阅读页序、归档读取和会话状态仍归 Rust 阅读核心所有

## Out of Scope

- 此 spike 不保证 GPUI 与 NSH/wgpu 共享 GPU 设备或纹理，也不声称 Metal 零拷贝。
- 此 spike 不证明 Android/iOS 真机性能、系统文件授权生命周期或全格式解码覆盖。
- Swift 等宿主适配不负责实现第二套阅读器业务逻辑。
