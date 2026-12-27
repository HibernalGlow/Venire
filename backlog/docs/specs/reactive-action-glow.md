---
id: doc-11
title: "spec: reactive-action-glow"
---
# reactive-action-glow Specification

## Purpose
定义 Venire 对 Yoin 响应光效与播放脉冲系统的 1:1 复刻契约，覆盖 19 种动作光效、播放/暂停蓄力与双圈扩散/收缩下沉爆发、体育场 SDF 六角点阵波纹、零重建信号总线、缓冲吸收状态机以及在 `venire_media_player` 中的共享接线与等级门控规则。具体数值以仓库根 `venire.DESIGN` 的 `tokens.action_glow` 与 `components.action_glow_layer` 为准。

## Requirements

### Requirement: 1:1 Yoin 响应光效与零重建信号总线
系统 SHALL 在 `venire_design_system` 中提供 `components.action_glow_layer` 与 `patterns.reactive_action_light` 契约对应的响应光效系统（1:1 对齐 Yoin `ActionGlow`、`EdgeDotBand` 与 `NowPlayingAuroraBackground`），覆盖全部 19 种 `VenireActionGlowKind`、零重建信号总线 `VenireActionGlowSignal` 与惰性 `Ticker` 生命周期。

#### Scenario: 静止态零帧调度并在结束时自动停表
- **WHEN** 页面处于静止态或所有运行中的光效、爆发、点阵与包络均已完成
- **THEN** 内部的 `Ticker` SHALL 保持停止状态且不继续调度动画帧，避免空转耗电

#### Scenario: 19 种动作光效、同族交接与上限裁剪
- **WHEN** 触发 `VenireActionGlowKind` 列表中的任一光效，或连续快速切换播放模式 / 翻译波浪光效
- **THEN** 系统 SHALL 按对应时长与覆盖色 HSL 派生调色板绘制光效（深暗模式采用 `tokens.action_glow.blendDark`、浅亮模式采用 `tokens.action_glow.blendLight`）；同族（`isPlayMode` 或 `translationWave`）新光效 SHALL 退役旧光效并在交接窗口内快速淡出；并发运行和待消费队列 SHALL 分别受 `tokens.action_glow.maxRunningGlows` 和 `tokens.action_glow.maxPendingGlows` 限制

#### Scenario: 播放暂停脉冲与缓冲吸收状态机
- **WHEN** 用户按下或提交播放/暂停操作、切歌或拖动进度条后播放器触发短暂缓冲暂停与恢复
- **THEN** 按住播放键时在 `rich` 档位 SHALL 汇聚蓄力光晕；提交播放 SHALL 触发双圈上浮扩散，提交暂停 SHALL 触发收缩下沉光晕；六角晶格体育场 SDF 点阵环 SHALL 沿按键外轮廓扩散（`lean = -1 / 0 / +1`）；切歌或拖动后的短暂缓冲抖动 SHALL 由 `VenirePlaySettle` 吸收而不会误触发无源爆发

### Requirement: 共享播放器集成与动效等级门控
系统 SHALL 在 `venire_media_player` 的 `VenireMediaPlayerShell` 与 `VideoPageSurface` 中集成 `VenireActionGlowLayer` 与透明触发器，并严格受 `VenireMotionTier` 门控。

#### Scenario: 播放器高频操作触发对应光效
- **WHEN** 用户在共享播放器点击播放/暂停、上一首/下一首、快退/快进、进度条拖动与松手、画面点按分区、置顶、循环模式切换或截图
- **THEN** 对应操作 SHALL 向最近的 `VenireActionGlowScope` 发布锚点与脉冲/光效信号，在画面前景层绘制不阻塞点击的响应光效

#### Scenario: 低动效档位下播放器光效降级为零负载
- **WHEN** 共享播放器处于 `VenireMotionTier.off`、`VenireMotionTier.reduced` 或系统、宿主、视频设置中的任一项要求减少动效
- **THEN** 播放器交互功能 SHALL 保持完全可用，同时 `VenireActionGlowLayer` SHALL NOT 挂载光效绘制层或 `Ticker`。重新开启时 SHALL 丢弃关闭期间的点击和待绘制光效

#### Scenario: 外置控制栏与画面点按
- **WHEN** 用户通过内嵌控制栏、阅读器外置紧凑控制栏或视频画面的点按分区操作当前视频
- **THEN** 光效 SHALL 由当前视频的同一绘制层处理。按钮使用实际屏幕边界作为锚点，画面分区使用触点。后台视频失去活动状态时 SHALL 停止响应

#### Scenario: 按压取消与静止
- **WHEN** 用户按住播放键后保持静止、取消手势或点击禁用的切换键
- **THEN** 蓄力稳定后 SHALL 停止调度额外动画帧，取消时 SHALL 释放蓄力。取消和禁用操作 SHALL NOT 提交点击点阵或播放脉冲
