---
id: doc-8
title: "spec: ptilo-artist-workspace"
---
# ptilo-artist-workspace Specification

## Purpose
画师气泡工作区是 Ptilo 的一个复杂页面：以画师为主体，聚合其作品网格、相关信息区块与可保活的气泡实体。本 capability 记录其框架无关的功能与交互契约，使换框架实现时能仅凭规格重建行为。业务归属 `module:ptilo`（源码在 vendor/ptilo）；视觉依据见仓库根 `venire.DESIGN` 的点路径，稳定 ID 与证据见 `openspec/ids.yaml`。本 capability 为规格体系验证样板，刻意只覆盖关键行为契约，不含完整页面细节（见变更归档记录中的完整性检查）。

## Requirements

### Requirement: 画师气泡工作区主壳
系统 SHALL 提供一个以画师为中心的页面主壳，在单一工作区内聚合画师身份信息、作品网格与相关区块，并在加载、就绪、空数据与错误四种状态间给出确定表现。

本需求只规定画师插画列表对现有分页游标的消费，不扩展站点数据请求层，也不更改 Rust 后端分页契约或其他画师内容分页。

#### Scenario: 进入画师工作区
- **WHEN** 用户从插画列表或详情选择一位画师并进入其工作区
- **THEN** 系统 SHALL 展示画师身份信息、作品网格与相关区块；数据加载期间 SHALL 显示加载态而非空白

#### Scenario: 无作品数据
- **WHEN** 画师工作区加载完成但该画师无可用作品
- **THEN** 系统 SHALL 展示空状态并保留画师身份信息，SHALL NOT 呈现破碎或空白的网格

#### Scenario: 数据加载失败
- **WHEN** 画师工作区数据读取失败
- **THEN** 系统 SHALL 展示错误状态并提供可重试的操作，SHALL NOT 静默显示空页面

#### Scenario: 首屏短列表仍可继续加载
- **WHEN** 画师插画首屏带有后续页游标，且当前作品不足以产生可滚动区域
- **THEN** 系统 SHALL 提供明确的加载更多操作；请求成功后 SHALL 保留已有作品、追加不重复的作品，并更新后续页状态

#### Scenario: 滚动加载后续作品
- **WHEN** 画师插画列表有后续页且用户滚动至列表末尾
- **THEN** 系统 SHALL 请求后续页并追加不重复的作品，已有作品 SHALL 保持可见

#### Scenario: 没有后续作品
- **WHEN** 后端未提供后续页游标或最后一页已加载
- **THEN** 系统 SHALL 隐藏加载更多操作并停止请求后续页

### Requirement: 工作区气泡
系统 SHALL 在画师工作区中以气泡形式承载可跨页面保活的浮动实体；气泡 SHALL 具有静止、拖拽、悬停在投放区与关闭中四种状态。

#### Scenario: 气泡常态呈现
- **WHEN** 画师工作区处于就绪状态
- **THEN** 相关浮动实体 SHALL 以气泡形态呈现，且其视觉（圆角、缩放、透明度）SHALL 符合 venire.DESIGN 的 `components.workspace_bubble` 契约

#### Scenario: 气泡跨页面保活
- **WHEN** 用户离开画师工作区后返回
- **THEN** 系统 SHALL 恢复离开前的气泡集合与位置，SHALL NOT 重新创建或丢失气泡

### Requirement: 气泡拖拽与吸附
系统 SHALL 允许用户拖动气泡，并在拖动越过阈值后进入可关闭/可投放状态；拖动 SHALL 有明确的视觉反馈与触觉反馈，且 SHALL NOT 与普通点击手势冲突。

#### Scenario: 拖动气泡
- **WHEN** 用户按住气泡并拖动超过 64px 阈值
- **THEN** 系统 SHALL 进入拖拽态，按 venire.DESIGN 的拖拽视觉反馈缩放与降透明度，并在命中投放热区（膨胀 24px）时给出高亮反馈

#### Scenario: 拖入关闭区
- **WHEN** 用户在拖拽态把气泡移入关闭区并释放
- **THEN** 系统 SHALL 播放关闭动画、给出中等强度触觉反馈，并从工作区移除该气泡

#### Scenario: 长按后拖动
- **WHEN** 用户按住气泡达到 220ms 的长按阈值后继续拖动
- **THEN** 系统 SHALL 进入拖拽态；长按与拖动 SHALL 使用同一手势仲裁，避免与页面滚动冲突

#### Scenario: 手势不冲突
- **WHEN** 用户只是轻点气泡而未移动
- **THEN** 系统 SHALL 按点击处理，SHALL NOT 触发拖拽或关闭；拖动识别 SHALL 在指针开始移动后才抢占 pan，不吞掉 tap

### Requirement: 画师页进入与单步返回
系统 SHALL 支持从上层页面进入画师工作区，并提供单步返回到来源页面的路径；进入与退出 SHALL 保持导航栈的一致性。

#### Scenario: 从上层进入
- **WHEN** 用户从插画详情或搜索结果点击画师入口
- **THEN** 系统 SHALL 打开画师工作区并把来源页压入返回栈

#### Scenario: 单步返回
- **WHEN** 用户在画师工作区触发返回
- **THEN** 系统 SHALL 单步返回到来源页面，且 SHALL NOT 一次弹出多个页面或回到无关页面

#### Scenario: 搜索气泡打开画师后原位继续浏览
- **WHEN** 用户在搜索气泡滚动到结果中段，打开画师气泡，再直接切回或单步返回仍保活的搜索气泡
- **THEN** 系统 SHALL 在切换期间保留搜索结果和滚动位置，返回首帧即在原位置显示同一作品，无需触发进度恢复
- **AND** 后台搜索气泡 SHALL NOT 响应画师气泡的返回操作

范围外（out of scope）包括关闭、休眠或重启后的恢复。

### Requirement: 画师工作区数据经真后端读取
系统 SHALL 经真实后端契约读取画师工作区所需数据，SHALL NOT 仅在客户端内存中伪造数据使页面看似可用。

#### Scenario: 读取画师数据
- **WHEN** 画师工作区请求画师身份与作品数据
- **THEN** 系统 SHALL 经 `backend-contracts` 约定的 Rust 优先路由（或迁移期的 Kotlin 兼容回退）发起真实数据请求

#### Scenario: 禁止内存伪造
- **WHEN** 实现画师工作区的数据层
- **THEN** 系统 SHALL NOT 仅修改客户端内存字段来假装数据生效；所有持久化数据 SHALL 经真实后端 RPC 读写
