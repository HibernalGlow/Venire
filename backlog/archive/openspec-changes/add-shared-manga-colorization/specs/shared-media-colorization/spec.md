# Spec Delta

## Purpose

为 Venire 媒体消费者提供可复用、可管理且可许可追溯的漫画着色能力，同时保持源漫画的亮度结构、线稿与文字细节。

## ADDED Requirements

### Requirement: 共享漫画着色模型可按需安装和移除
共享媒体 AI SHALL 在宿主注入的 Freya 共享模型目录管理漫画着色模型。模型可由统一模型管理器按需下载，也可从预置文件校验后登记。

#### Scenario: 用户安装着色模型
- **WHEN** 用户从 Rossi Reader 发起尚未安装模型的下载
- **THEN** 模型 SHALL 下载至共享模型目录、验证预期 SHA-256 后才标记为已安装，并提供模型来源与许可信息

#### Scenario: 采用预置模型
- **WHEN** 共享目录中已有固定 revision 的模型文件
- **THEN** 模型管理器 SHALL 校验文件大小与 SHA-256 后登记现有文件，不得复制权重文件，并提供模型来源与许可信息

#### Scenario: 下载中断或摘要不符
- **WHEN** 模型下载未完整结束或校验摘要不符
- **THEN** 不完整文件 SHALL 不可被推理读取，且状态 SHALL 报告安装失败

#### Scenario: 用户移除模型
- **WHEN** 用户移除已安装的漫画着色模型
- **THEN** 该模型 SHALL 从共享清单及磁盘目录移除，Rossi Reader 后续页面 SHALL 回退显示原始页面

### Requirement: 着色推理保留源页面线稿与亮度
漫画着色 SHALL 允许仅将模型预测的 Lab 色度与源图亮度融合，并允许用户调节预测色度的融合权重。

#### Scenario: 默认 Lab 色差融合
- **WHEN** 用户对适用页面启用着色并选择 Lab 色差融合
- **THEN** 输出 SHALL 使用源页面的 L 通道和模型输出的 a/b 色度通道，且输出尺寸 SHALL 与源页面一致

#### Scenario: 调节色度融合权重
- **WHEN** 用户将色度融合权重从零调至最大值
- **THEN** 输出 SHALL 从源页面颜色逐步过渡到模型预测色度，且权重 SHALL 持久保存并用于后续页面

#### Scenario: 融合模型高光亮度
- **WHEN** 模型 L 通道混合选项开启
- **THEN** 输出 SHALL 按用户配置的权重有限度混合模型 L 通道与源 L 通道，避免模型亮度变化覆盖原始线稿细节

### Requirement: Rossi Reader 着色是可选且失败安全的
Rossi Reader SHALL 仅在用户启用着色且页面符合配置条件时运行着色推理，并在不可用时保留原图阅读路径。

#### Scenario: 从 Reader 顶栏菜单打开着色设置
- **WHEN** 用户在 Reader 顶栏菜单选择漫画着色入口
- **THEN** Reader SHALL 打开包含启用开关、模型管理与融合参数的图片设置页

#### Scenario: 彩色页面保持原样
- **WHEN** 页面分类为彩色，且用户选择仅着色近黑白页面
- **THEN** Reader SHALL 跳过着色推理并显示原始页面

#### Scenario: 模型缺失或推理失败
- **WHEN** 着色模型未安装、后端不可用或推理失败
- **THEN** Reader SHALL 显示原始页面并提供可理解的状态提示，不得阻断翻页或覆盖源文件

#### Scenario: 重复翻页复用结果
- **WHEN** Reader 再次请求同一源页面且模型版本与设置未改变
- **THEN** Reader SHALL 复用已缓存的着色结果，不重复推理

### Requirement: 漫画着色模型的来源和许可可追溯
共享模型安装界面及分发元数据 SHALL 展示漫画着色模型的来源、固定 revision、署名和 CC BY-NC-SA 4.0 许可信息。

#### Scenario: 用户查看模型许可
- **WHEN** 用户打开着色模型详情或下载确认界面
- **THEN** 界面 SHALL 展示模型来源、许可类型、署名信息和许可文本入口

### Requirement: 着色模型不与现有生成式或色差模型混用
漫画着色模型 SHALL 以独立模型身份和缓存键管理，不得替代 Sana 或 mImage V6 模型及其既有模式。

#### Scenario: 切换既有着色方案
- **WHEN** 用户选择 Sana 或 mImage V6
- **THEN** Rossi SHALL 使用对应方案自己的模型、设置与缓存，且 Manga Light Colorizer 的权重或结果不得复用
