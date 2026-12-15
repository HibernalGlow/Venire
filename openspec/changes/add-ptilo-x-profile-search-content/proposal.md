# Proposal

## Why

Ptilo X 的搜索入口在尚未提交查询时会显示“暂无结果”，账号页主要呈现会话设置，用户容易将已验证的 X 站点误认为只有动态可用。参考 Flare 的 X 搜索与个人主页路径，补齐清晰的搜索首屏状态和本人资料动态，让两条侧栏入口打开后都有明确内容与下一步操作。

## What Changes

- **FEATURE、BEHAVIOR、VISUAL**：账号页显示已验证账号资料和本人动态，复用现有 `x.account` 与 `x.userTimeline` Rust/FRB 调用，并保留会话管理能力。
- **BEHAVIOR、VISUAL**：搜索页区分尚未查询、查询中、无结果和请求失败状态；结果继续支持帖子、用户和用户动态查询及分页。
- **VISUAL**：参考 Flare 的搜索框、结果列表和个人资料时间线信息层级，维持 Venire 主侧栏、X 内部侧栏与主栏，不添加最右搜索栏。
- 受影响的稳定 ID 为 `screen.ptilo.x_profile` 与 `screen.ptilo.x_search`。

## Capabilities

### New Capabilities

- `ptilo-x-profile`：已登录账号的资料摘要和本人动态浏览。
- `ptilo-x-search`：搜索首屏、查询状态、结果与分页的可理解呈现。

### Modified Capabilities

无。

## Impact

影响 `vendor/ptilo/flutter/lib/features/x/` 中的 X 页面、双语字符串和 Flutter 页面测试。后端能力继续复用已有 Rust X transport、RPC 与 FRB 生成绑定，不增加 Dart 侧数据真源。视觉参考为 `ref/Flare` 中的 `social/xqt` 搜索分页和个人主页路径。

## Out of Scope

本变更不新增 X 传输协议，不增加关注者/关注列表、通知、私信、发帖或书签，不自动执行点赞/关注，不修改 `venire.DESIGN` 的 locked 路径，也不改动 Flare 参考仓库。
