# Spec Delta

## Purpose

为已认证的 X 账号提供可区分的 Home 与 Following 动态读取，并将页面展示和显式互动所需的数据通过统一分页 DTO 交给调用方。本增量不定义搜索、用户个人动态、发帖、回复、书签、通知、私信或自动互动行为。

## ADDED Requirements

### Requirement: X Home 与 Following 动态读取

系统 SHALL 分别读取账号的 Home 与 Following 动态，并以稳定 DTO 返回按时间线顺序排列的帖子、作者资料、媒体引用、初始点赞状态和可继续使用的分页游标。

#### Scenario: 读取 Home 动态
- **WHEN** 已认证调用方请求 Home 动态的首屏或后续页
- **THEN** 系统 SHALL 使用 X 的 Home 时间线，返回该流的帖子、媒体引用、作者与 `favorited` 状态，并在可继续时返回下一页游标

#### Scenario: 读取 Following 动态
- **WHEN** 已认证调用方请求 Following 动态的首屏或后续页
- **THEN** 系统 SHALL 使用 X 的 Following 时间线，返回关注账号的动态而非 Home 推荐流，并保留时间线顺序与下一页游标

#### Scenario: 继续读取下一页
- **WHEN** 调用方提交由同一动态流返回的下一页游标
- **THEN** 系统 SHALL 在相同的 Home 或 Following 流中继续请求，保持游标不透明，并将结果以相同 DTO 返回

#### Scenario: 动态来源不可用或会话失效
- **WHEN** 当前 transport 不支持动态读取或 X 拒绝已保存会话
- **THEN** 系统 SHALL 返回统一的不可用或需认证结果，不得把失败伪装成空动态页

