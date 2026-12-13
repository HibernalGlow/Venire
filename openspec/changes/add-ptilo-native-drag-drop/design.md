# NativeDragDrop 接入设计

## Context

[行为规格](specs/native-drag-drop/spec.md)限定 macOS 和 Windows。文件管理器需要文件，编辑器可能只接受图片或文本。同一个来源需要按目标选择提供数据，尤其要避免在悬停时下载大图。

## Goals / Non-Goals

共享层管理系统会话、格式和传输生命周期，Ptilo 选择作品、原图页和公开链接。Out of scope 包括自行维护 AppKit 与 OLE 两套实现、重写下载调度、定义每个页面的导入动作和改动剪贴板。

## Decisions

- 遵循 `contract.module.isolation`，在 `flutter/packages/` 提供领域无关的适配层，Ptilo 经公开接口消费。插件类型止于适配层，图片浏览器无须持有全局拖放状态。
- 采用 [super_drag_and_drop 0.9.1](https://pub.dev/packages/super_drag_and_drop/versions/0.9.1)（`super_clipboard` 提供格式与读写模型）。其 README 列出自定义格式及两端虚拟文件，文件路径型插件无法覆盖无路径图片和远端按需交付。该版本经 `super_native_extensions` 约束 `device_info_plus <12`，而工作区其他模块使用 13；在根 `dependency_overrides` 固定 13，插件仅用它读取 Android SDK 版本，macOS 构建与注册已通过，Android 侧不在本次范围内。共享格式编解码不访问系统剪贴板。
- 按 `contract.backend.ptilo_rust_first` 复用 Rust 原图缓存与传输，经生成的异步 FRB 供给内容。外部只提供公开作品链接和经清理的建议文件名。请求头、私有下载地址与内部对象留在应用内。
- 遵循 `venire.DESIGN` 的 `policy.reuse` 和 `components.workspace_bubble`。限定系统拖拽起点，保持 `interaction.ptilo.bubble_drag`、列表滚动和阅读器平移各自的手势范围。
- 详情页入口放在身份卡动作区，由详情自定义配置控制且默认关闭；只在桌面且有可拖内容时出现，不使用覆盖画布的手柄。主图点击、竖向切换作品和长按上下文菜单保持原状；拖拽预览使用作品缩略图而非按钮本身。

| 拟议接口 | 职责 |
| --- | --- |
| `NativeDropTarget` | `onEnter`、`onOver` 协商格式，`onDrop` 按对象读取，`onExit` 和会话结束清理反馈 |
| `NativeDragSource` | 以 `DragPayload` 描述 text、html、image、file、directory、url、custom 与虚拟文件，共用会话和数据模型 |
| `DragPayload` | 一个对象的多格式表示；虚拟文件携带建议文件名、格式和按需内容提供者 |

## Risks / Trade-offs

- 接收端格式偏好不同。分别验证 Finder、Explorer、浏览器和编辑器对同一对象的选择，记录实际请求格式和字节数。
- 文件请求可能晚于拖拽手势结束。按传输生命周期持有提供者，完成、取消或失败后释放。取消只结束本次读取，保留已有下载与缓存。
- 平台可能限制虚拟文件与其他格式组合。实现前实测插件能力，保留兼容的链接和文本。仅交付链接无法通过文件验收。

## Migration Plan

先测试共享适配器，再接入 Ptilo 来源与接收区域，最后分别验证两端。遇到平台回归时可停用对应入口，保留原有保存和复制操作。

## Open Questions

待验证两端在多格式混合时的选取顺序、取消回调及失败后的目标侧残留。
