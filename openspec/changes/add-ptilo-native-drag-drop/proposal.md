# Ptilo 桌面原生拖放

## Why

同一张 Pixiv 作品拖到文件管理器时，用户需要原图文件，拖到编辑器时可能只需要作品链接。独立的系统拖放能力可以让多个入口共享格式协商和按需传输，省去预先保存图片的步骤。

## What Changes

- 将 `NativeDragDrop` 登记到 [Ptilo 跨平台 Native 能力清单](../../../docs/PTILO_NATIVE_CAPABILITIES.md)。分类为 FEATURE、BEHAVIOR、INTEGRATION，Flutter 桌面端已接入，macOS/Windows 跨应用实测待补。
- 在 macOS、Windows 上支持外部内容拖入和作品、标签、下载文件拖出，保留多种数据表示，独立于剪贴板。
- 支持远程原图以虚拟文件交付，明确请求时机、取消与失败语义。

## Capabilities

### New Capabilities

- `native-drag-drop`：桌面双向拖放、格式协商和虚拟文件交付。对应 `contract.native.drop_target`、`contract.native.drag_source`、`contract.native.virtual_file`。

### Modified Capabilities

无。沿用 `contract.module.isolation`、`contract.backend.ptilo_rust_first`，保留 `interaction.ptilo.bubble_drag` 的应用内手势。

## Impact

由共享 Flutter 包 `venire_native_drag_drop` 适配系统拖放，Ptilo 提供业务数据。采用 `super_drag_and_drop` 0.9.1，不改变剪贴板、阅读器与图源契约，也不改变迁移账本。

## Out of scope

不扩展移动端、Linux、Web 或非 Flutter 客户端，不改剪贴板、阅读器与图源契约，不批量生成其他 capability。
