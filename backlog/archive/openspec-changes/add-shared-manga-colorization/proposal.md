# Proposal

## Why

黑白漫画着色模型直接输出 RGB 时会因低分辨率推理而损伤原始细线、网点和文字。Venire 需要提供可复用的模型管理与推理契约，由 Rossi Reader 以保留原图亮度和细节的 Lab 色差融合方式消费，同时允许用户调整模型色度贡献。

## What Changes

- 新增跨模块共享的漫画着色模型目录与安装能力，使用 Venire 注入的共享模型目录，支持按需下载、校验、移除和许可信息展示。
- 在 Rossi 现有 ONNX Rust 运行时中增加 Manga Light Colorizer 推理与 Lab 色差融合适配，默认使用 512 推理并保留输入图像的 L 通道，暴露可调融合权重。
- 在 Rossi Reader 设置中提供着色启用、融合权重和模型状态入口，模型缺失时保持原图显示并提供下载入口。
- 将黑白页判断、模型推理、Lab 融合、共享模型管理和 Reader 接线分别测试；不把 Sana 或 mImage V6 模型映射为 Manga Light Colorizer。
- 记录模型归属与 CC BY-NC-SA 4.0 许可要求，并随模型元数据及分发清单提供署名和许可文本。

## Capabilities

### New Capabilities

- `shared-media-colorization`：共享漫画着色模型的安装、许可元数据、推理契约与 Rossi Reader 的可选集成行为。

### Modified Capabilities

无。

## Impact

- 分类为 `FEATURE`、`BEHAVIOR`、`ARCHITECTURE`、`INTEGRATION`。
- 共享包 `flutter/packages/venire_media_ai/` 负责模型清单、共享目录及下载生命周期；Rossi Rust ONNX API 负责推理和图像融合，Rossi Dart 层负责设置和 Reader 接线。
- 涉及 `vendor/rossi/rust/src/api/mimage_onnx.rs` 及其测试、Rossi `real_sr` 设置/缓存/Reader 呈现路径、共享模型管理包、相关测试和 `openspec/ids.yaml`。
- 模型权重不进入 Git 仓库；按固定 revision 下载，校验文件摘要。各平台实际 ONNX Execution Provider 与 M4 实速仍须设备实测。

## Out of Scope

- Sana 生成式着色和 mImage V6 色差/RGB 模式的实现、迁移或权重替换。
- 自动着色彩色页、视频帧或扫描件批处理。
- 修改 `venire.DESIGN` 或生成 Rossi/Ptilo 独立应用副本。
- 本变更不会批量创建其他 capability，也不会宣称模型样例之外的视觉质量或跨平台性能已经验证。
