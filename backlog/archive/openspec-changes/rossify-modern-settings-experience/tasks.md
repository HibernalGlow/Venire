# Tasks

## 1. 经典与现代界面共存

- [x] 1.1 移除主题对现代设置 UI 的硬门槛，确保 Calm 与其他主题都能从经典/现代界面双向切换；补充并运行 `rossi_modern_settings_ui_test.dart` 的 Calm 主题回归。
- [x] 1.2 验证设置界面选择使用现有持久化键跨页面重建保留，且经典页面始终显示新版入口；通过控制器与 Widget 测试验证。

## 2. 设置首页与详情预览

- [x] 2.1 让 Bento 首页按 Rossi 稳定设置 ID 选择核心 Hero 项，确保可选 Venire 工作区入口不会改变重点顺序；用含/不含该入口的 Widget 测试验证。
- [x] 2.2 为具有内嵌详情表单的 Rossi 分区补齐与实际设置内容对应的预览场景及连线锚点，保留现有表单为唯一编辑器；以页面 ID 覆盖测试验证每个场景和设置表单入口。
- [x] 2.3 验证宽屏折叠轨、搜索直达、窄屏返回，以及引线/画布/列表模式下选择节点后打开同一现有设置表单；运行定向 Widget 测试。

## 3. 集成与视觉核验

- [ ] 3.1 对照 `venire.DESIGN` 执行 VERIFY，检查深浅主题、桌面与窄屏布局，并生成 Rossi/Ptilo 对照截图及差异说明；明确标记尚未验证的运行时状态。（桌面运行受阻于 Xcode 无法通过 TLS 拉取 `sentry-apple-binaries`，截图待补。）
- [x] 3.2 运行 Rossi 设置目标测试与 `openspec validate --specs --strict`，逐项核对 `design-integration` requirement、`openspec/ids.yaml` 与实现；将 ID 状态和截图证据状态更新为实测结论。
