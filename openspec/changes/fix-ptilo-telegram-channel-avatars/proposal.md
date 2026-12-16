# 提案

## Why

Ptilo 的 Telegram 会话行和会话页标题栏目前只显示生成的首字母或语义占位图标。已授权的 MTProto peer 数据中包含频道头像，但聊天契约在到达 Flutter 渲染前丢弃了照片信息。

## What Changes

- 在 Rust Telegram 服务中增加已授权的 `chats.photo` 操作。
- 通过 Ptilo bridge 和 Telegram UI 模型传递解码后的预览字节。
- 在会话列表、搜索结果和当前会话标题栏显示照片。
- 增加 Rust、bridge 和 Flutter 回归测试。

## Out of Scope

不提供公开 Telegram URL，不写入共享缓存，不增加后台轮询，也不改变“我的收藏”书签头像。

## Impact

影响 Ptilo Rust Telegram 会话服务、嵌套 tgcli 子模块、Ptilo bridge、Telegram 公共 UI 模型和 Ptilo Flutter 会话页。头像继续使用 `VenireExpressiveAvatar` 的现有形状与占位回退，不修改 `venire.DESIGN`。
