# Spec Delta

## Purpose

让用户在 Ptilo X 站点内直接查看已登录账号的 Home 与 Following 动态，并从主内容栏阅读媒体及执行明确的点赞和关注操作。本增量不提供通知、私信、发帖、回复、书签、Premium、账号自动化、第三条右侧栏；移动端可适配紧凑导航，不要求复制桌面双侧栏。

## ADDED Requirements

### Requirement: Ptilo X 动态工作区

Ptilo SHALL 在 X 站点提供 Home 与 Following 动态、搜索入口和帖子互动，并遵循 `venire.DESIGN` 的组件、语义 tokens、可访问性与错误文案约束。

#### Scenario: 已验证账号进入 X 站点
- **WHEN** 已验证账号首次打开 X 站点或主动刷新 Home
- **THEN** 主内容栏 SHALL 显示 Home 动态、帖子作者与文本、可用的图片或视频媒体，并提供明确的加载、空、失败与继续加载状态

#### Scenario: 桌面动态使用连续单列信息流
- **WHEN** 用户在桌面宽度以信息流模式浏览 Home 或 Following
- **THEN** 页面 SHALL 按时间线顺序以完整内容宽度纵向排列帖子，帖子提供媒体时 SHALL 在对应帖子内显示媒体，且相邻帖子之间 SHALL 不出现由多列瀑布流留下的大块空白；用户仍可主动切换至瀑布流模式

#### Scenario: 动态页顶栏操作
- **WHEN** 已验证账号浏览可用的 X 动态
- **THEN** 页面顶栏 SHALL 保留发现、发帖、刷新与更多菜单入口，并将操作置于一致的顶栏区域

#### Scenario: 切换 Home 和 Following
- **WHEN** 用户在 X 站内导航选择 Home 或 Following
- **THEN** 主内容栏 SHALL 请求所选的对应动态流，保留帖子原有点赞状态，并允许刷新与继续加载

#### Scenario: 桌面动态布局
- **WHEN** 用户在桌面宽度使用 X 站点
- **THEN** 页面 SHALL 依次显示 Venire 主侧栏、X 站内导航侧栏和动态主栏，不显示第三条最右搜索栏；帖子搜索与用户搜索 SHALL 在主栏内打开

#### Scenario: 播放动态视频
- **WHEN** 用户打开带可播放地址的 X 动态视频
- **THEN** 页面 SHALL 使用共享 `VideoPageSurface` 播放视频，提供播放控制与错误重试，并且不得将 X 动态播放进度或历史写入跨站共享记录

#### Scenario: 点赞与关注
- **WHEN** 已认证用户显式切换帖子点赞或作者关注状态
- **THEN** 页面 SHALL 调用真实 X 动作，并仅在成功响应后更新状态；结果未知、限流、权限拒绝或认证失效时 SHALL 显示可理解提示且不得自动重放

#### Scenario: 未验证或不可用状态
- **WHEN** 会话尚未通过 X 账号验证或在线能力不可用
- **THEN** 页面 SHALL 保留登录/能力说明，并禁用 Home、Following、搜索和互动请求，不得以空动态伪装请求成功

