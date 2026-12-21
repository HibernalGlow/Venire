# Proposal

## Why

Venire 要先在现有 Flutter 中按页嵌入 NSH，最终让 NSH 和 Rust 接管统一应用，同时保留 Rossi、Ptilo 的独立维护与组合能力。仓外样例已把部分嵌入路径跑通，真正决定能否切换的是双主题一致性、阅读性能、文件身份和 Breeze 旧插件在换宿主后能否继续工作。

## What Changes

**待评审** · ARCHITECTURE / INTEGRATION / REFACTOR / VISUAL / BEHAVIOR。保留现有阅读行为和双主题，适配文件选择交互。实施、默认切换和退役分别验收。

- **第一阶段交付 NSH 图片与漫画 Reader 和裁剪后的 Skwir 应用内文件选择器**。先在 Android 真机验证 Flutter 内嵌，再在 macOS 验证同窗交互。首条验收路径为选中散图、目录或支持的归档 → 进入指定页 → 翻页缩放 → 返回原位置 → 重开续读。书架和编辑页的导入仍需明确确认。
- **Skwir 同时覆盖内核和 UI**。以专用选择模式为起点，桌面优先提取原 GPUI 面板，验证能否真正挂到现有窗口。现有 Linux 门户对话框会自开窗口，Skwir 与 NSH 的 GPUI 依赖不同，原样内嵌无证据。移动端和暂不支持原生面板的桌面复用裁剪后的选择逻辑，以 NSH TSX 呈现，单列原 UI 复用缺口。保留系统授权。
- Flutter 暂管入口、导航、工作区和未迁页面。选择器界面、文件读取、Reader 页面与呈现器可分别回退。外观设置、站点、泳道和气泡的页面替换安排在首期之后。
- **P0 控件复用**。共享 TSX 直接使用 `nsh/base`，桌面原生面板直接复用合适的 GPUI Component / Base 控件。两条路径都由 VenireDesignSystem 提供语义与双主题。使用 `nshm` 组织模块，Web 复用页面供调试。独立版与聚合版使用同一业务入口。
- 以 Skwir 替换 mImageViewer 衍生的文件浏览、枚举和监听，后续按操作迁移写入。保留 Wulfperl 的漫画页序、归档与图像处理。Freya 继续管理数据归属和下载根。
- 保留 Breeze 的 rquickjs 宿主、老插件包、回调与更新协议。将宿主生命周期从界面分离，逐平台证明与 NSH 脚本引擎可安全共存。
- 让 GPUI 在桌面承担窗口、分屏、输入与原生 Reader 画布的候选实现。与现有 Flutter Texture 和 NSH 原生渲染做同机对照，达到画质和性能门槛后才替换对应平台的呈现器。
- **P0 阅读与缓存**。深入研究 Lumia，尝试抽取可见分块计算、在途预算和取消策略，接入 Wulfperl 现有调度。桌面图标和缩略图直接使用或扩展 GPUI `ImageCache`。macOS 优先验证 BGRA 原生视图合成，单独核算上传、回读与显示延迟。
- **P1 对照、P2 跟踪**。分别对照 SimpleImageViewer 的大图分块、sriv 的纹理管理、ComicRD 的 Rust Reader 边界和 ViewSkater 的预加载与缓存。mcomix-rs 仅参考阅读业务，Tileink 保持观察，tpt-view 只看内核。均不作为首期必选依赖。
- **BREAKING** 仅限通过退役评审的平台。最终统一应用不再装载 Flutter Engine，也不再向内部模块提供 Dart 页面挂载接口。旧插件、偏好、阅读进度、来源和文件引用仍须兼容。

## Capabilities

### New Capabilities

无。复用现有需求锚点，本变更不会批量生成其他 capability。

### Modified Capabilities

| 规格增量 | 稳定 ID | 拟补充的契约 |
| --- | --- | --- |
| [module-integration](specs/module-integration/spec.md) | `contract.module.isolation`、`feature.module.capability_dispatch` | 独立与内嵌复用、按页装配、选择、导入和 Reader 原位接管、插件保活与失败隔离 |
| [navigation](specs/navigation/spec.md) | `feature.navigation.retained_workspace`、`feature.navigation.ptilo_tabs` | 选择器返回、跨宿主保活、泳道宽度、气泡返回、热更新和焦点 |
| [design-integration](specs/design-integration/spec.md) | `contract.design.single_source`、`contract.migration.checklist` | 双主题共用、组件等价、Web 预览与真机验收边界 |
| [shared-data](specs/shared-data/spec.md) | `data.freya.shared_root`、`data.freya.preferences_backend` | 跨提供器的授权、身份、单写入与偏好连续性 |
| [backend-contracts](specs/backend-contracts/spec.md) | `contract.backend.ptilo_rust_first` | 不同前端共享 Rust 路由、取消和写入结果 |
| [distribution](specs/distribution/spec.md) | `contract.distribution.abi` | 混合及独立宿主的原生库、开发入口与退役门禁 |

## Impact

- 影响统一入口、公共组件、模块注册与来源桥、Rossi 阅读器和文件服务、Ptilo 业务接线、各平台构建与验证。拟新增的依赖和宿主边界见 [技术设计](design.md)，执行顺序见 [验收任务](tasks.md)。
- 四项 POC 分别验证呈现、混合输入、阅读预取与 Freya 索引。桌面研究可提前，产品验收仍先 Android 真机、再 macOS 同窗。Freya 十万图库与标签检索为首期之后的独立研究，不扩大选择器范围。
- 保持 `behavior.module_integration.creator_media_reader_handoff`、`contract.plugin_host.legacy_coexistence`、`component.ptilo.workspace_bubble`、`interaction.ptilo.bubble_drag` 以及 `ptilo-reader-auto-save` 的既有归属。并行提案合并顺序见设计。
- **证据边界**。现有样例仅支持继续验证。生产页面、跨平台双引擎、移动文件后端与 Reader 性能均为 unknown。本文不提升迁移账本状态。
- **范围外（out of scope）** 包括本轮实现或试跑、同步主规格、修改 ID 注册表或设计契约、复制子仓、替换系统授权界面、扩建完整文件管理器、重写插件、引入线上热更新，以及承诺各平台同时移除 Flutter。
