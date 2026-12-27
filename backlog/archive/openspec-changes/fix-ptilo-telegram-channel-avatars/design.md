# 设计

- 在 Rust Telegram 请求解析器中增加 `chats.photo`。请求使用有符号 `chatId`，只解析此前由已授权会话列表或搜索记住的 peer，并从 Telegram `InputPeerPhotoFileLocation` 读取小尺寸头像。
- 复用消息图片的 base64 响应解码流程。bridge 暴露 `telegramChatPhoto`，返回 `Uint8List?`，没有头像时返回空值。
- `ChatSummary` 增加 `hasPhoto`，避免为无头像的会话发起读取请求。Ptilo 适配层仅对有照片的会话读取预览，并忽略单张照片失败。
- 在会话列表、搜索结果和当前会话标题栏中，将头像字节传给 `VenireExpressiveAvatar.image`。“我的收藏”继续显示书签。
- 不修改视觉 token。头像形状、尺寸、选中态颜色和占位回退继续遵循 `venire.DESIGN`。

## 范围外

不引入公开图片链接、共享磁盘缓存、后台轮询或新视觉组件。
