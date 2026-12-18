# Design

## Context

Rossi 泳道直接进入 Reader，Ptilo 气泡先进入临时详情。既有站点自动保存依赖可恢复来源，网页来源只有临时授权。

## Goals / Non-Goals

共享选择和阅读操作，沿用 Reader 控件。无需重建站点下载中心、替换网页引擎或复制上游源码。

## Decisions

使用 Otoban 统一处理浏览器操作和 DOM 证据，正文区域、导航和相关推荐结构可用于分类，缺少证据归入未确定。沿用 venire.DESIGN 的 voice、constraints、patterns.retained_workspace_switch 及宿主主题。选择器保留顺序、显示已选数及分类，批量操作明确边界。下载意图只绑定一次选择，通过现有 Reader 接入层复用下载动作，禁止将请求头写入持久化任务。发送失败不应导致错误下载。

## Risks / Trade-offs

动态页面和媒体站可能缺少语义标记，允许用户修正选择。原生 WebView 行为须与组件测试分开报告，未通过真实设备验收前不提升迁移账本状态。
