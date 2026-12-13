# Ptilo 跨平台 Native 能力清单

本清单记录 Ptilo 与操作系统之间的交互能力。表中状态指 Ptilo 实际接入与验收进度。插件声明支持的平台仍需分别实测。

## NativeDragDrop · 系统级双向拖放

**已接入 Flutter 桌面端，双平台人工验收待补。** 共享包 `venire_native_drag_drop` 基于 `super_drag_and_drop` 提供拖入/拖出、虚拟文件与自定义格式；Ptilo 在搜索栏、作品卡片、标签、详情页动作区和下载管理器接入。详情页「拖出」由自定义配置控制且默认关闭，不覆盖主图。共享包测试、Rust 缓存测试与 FRB 原图测试均已通过，macOS/Windows 跨应用实测见验收任务。

| 能力 | 典型操作与预期结果 | macOS | Windows |
| --- | --- | --- | --- |
| 拖入 | 从文件管理器接收多个文件和文件夹，或从浏览器、编辑器接收无路径的图片、文本、URL | 待验收 | 待验收 |
| 拖出原图 | 从图片列表、收藏夹或详情页动作区拖到图像编辑器，交付原图数据 | 待验收 | 待验收 |
| 拖出文件 | 从下载管理器拖出已有图片文件，无需重新下载 | 待验收 | 待验收 |
| 拖出链接与文本 | 拖出公开作品链接或标签文本，保留剪贴板内容 | 待验收 | 待验收 |
| 多格式协商 | 同一对象可提供图片、文件、URL、纯文本、HTML 或自定义格式，接收方选用兼容表示 | 待验收 | 待验收 |
| 虚拟文件 | 将未保存的作品拖到桌面，目标请求内容后才传输原图。仅取链接或提前取消不下载 | Finder 待验收 | Explorer 待验收 |

[行为规格](../openspec/changes/add-ptilo-native-drag-drop/specs/native-drag-drop/spec.md) · [接口与选型](../openspec/changes/add-ptilo-native-drag-drop/design.md) · [验收任务](../openspec/changes/add-ptilo-native-drag-drop/tasks.md)

非 Flutter 客户端如需复用，可沿用上述行为契约并单独评估平台适配器。
