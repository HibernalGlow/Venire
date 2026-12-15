# Spec Delta

## Purpose

定义 Rossi 阅读器被其他 Venire 模块嵌入时，视频播放 chrome 对窗口拖动、播放器操作与活动后端信息的跨模块可见行为。

## ADDED Requirements

### Requirement: 嵌入式阅读器保留标题栏拖动
当桌面宿主使用透明或融合标题栏时，嵌入式阅读器 SHALL 保留空白标题栏区域的窗口拖动与系统双击标题栏行为，且该区域 SHALL NOT 阻断覆盖在其下的可点击播放器操作。

#### Scenario: 全屏视频中的标题栏拖动
- **WHEN** 用户在 Ptilo 嵌入的 Rossi Reader 中打开视频并启用阅读器全屏
- **THEN** 用户仍可在标题栏空白区域拖动窗口，且顶栏播放器操作不被拖动区域截获

### Requirement: 播放器操作在阅读器 chrome 下可达
嵌入式视频播放的全屏、后端切换及宿主提供的次要动作 SHALL 位于播放器底部控制区或其他不与阅读器顶栏重叠的可交互区域。

#### Scenario: 阅读器顶栏显示时使用播放器操作
- **WHEN** 阅读器顶栏可见且视频控制区显示
- **THEN** 用户可触发所有宿主提供的播放器操作，无需命中被阅读器顶栏覆盖的区域

### Requirement: 底部控制区标识活动后端
视频控制区 SHALL 显示实际活动 transport 所属的 Rossi、Fushi 或 WebView 后端；transport 切换完成后，标识 SHALL 更新为当前活动后端。

#### Scenario: 播放后端切换完成
- **WHEN** Rossi Reader 中的视频后端切换并创建新 transport
- **THEN** 底部控制区显示新 transport 对应的 Rossi、Fushi 或 WebView 名称

## Out of scope

- 本 capability 不规定各播放后端的解码、网络访问或控制能力差异。
