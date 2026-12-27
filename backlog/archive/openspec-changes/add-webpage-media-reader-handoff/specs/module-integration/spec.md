# Spec Delta

## ADDED Requirements

<!-- Out of scope: browser implementation, DOM extraction, article reading, DRM/MSE conversion, and bypass are excluded. -->

### Requirement: 网页媒体进入 Ptilo 详情并移交 Rossi Reader
Ptilo SHALL 将用户从当前网页选出的可交付图片和视频呈现为混合媒体详情，并保留来源页与每个媒体项目的必要元数据和请求信息，以供 Rossi Reader 使用。

#### Scenario: 扫描并多选当前页面媒体
- **WHEN** 用户在 Ptilo 打开的网页中扫描当前已渲染内容并选择一个或多个图片或可直接交付的视频
- **THEN** Ptilo SHALL 为每项媒体保留媒体 URL、类型、当前页面 URL、页面标题、Referer、可用请求 headers 与适用的 poster，并创建可打开的混合媒体详情

#### Scenario: 从混合媒体详情打开 Reader
- **WHEN** 用户从网页媒体详情打开图片或视频阅读
- **THEN** Ptilo SHALL 将选中项及同一作品中的可交付媒体交给现有 Rossi Reader，并保持图片与视频的媒体顺序

#### Scenario: 网页媒体无法交付
- **WHEN** 扫描结果包含 `blob:`、DRM、MSE-only 或其他无法由现有 Reader 直接获取的媒体
- **THEN** Ptilo SHALL 拒绝该媒体并向用户显示该项无法交付的具体原因，且不得将其伪装为可打开的 Reader 项目

### Requirement: 网页媒体凭据仅在当前 Reader 会话使用
Ptilo SHALL 将网页媒体的 User-Agent、Referer 与 Cookie 限定为当前 Reader 会话的临时请求信息，不得将 Cookie 持久化或写入日志。

#### Scenario: 准备网页媒体 Reader 请求
- **WHEN** Ptilo 为网页媒体建立 Reader 请求且目标媒体需要请求凭据
- **THEN** Ptilo SHALL 仅按需透传 User-Agent 和 Referer，并且只从该媒体 URI 对应域读取 Cookie，Cookie 只保存在该 Reader 会话的内存中

#### Scenario: 关闭详情或 Reader
- **WHEN** 网页媒体详情或对应 Reader 会话关闭
- **THEN** Ptilo SHALL 释放该会话持有的 Cookie 与临时请求 headers，且不得将这些凭据写入收藏、下载记录、共享偏好或日志
