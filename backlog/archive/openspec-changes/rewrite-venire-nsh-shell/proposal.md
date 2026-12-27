# Proposal

## 分类

ARCHITECTURE / UI-REWRITE

## Why

确立 **Rust-first、NSH 负责 UI、TSX 作为可替换前端实现、Theme JSON 单一真源** 的长期路线：核心业务、文件/归档、数据库、图像处理全部留在 Rust；不额外引入新的 QuickJS 引擎，不做 Rust → TS 的代码生成器，也不提前设计复杂的跨框架运行时。

同时在 Rossi 与 Ptilo 之间确立清晰边界：**共享设计规范（`theme.json`）、基础组件规范（`@venire/ui`）、数据契约与适合复用的 Rust 核心能力，各自保留自己的页面、业务组件与产品交互**，避免为了强行复用而把两个产品绑死。迁移顺序上，**优先迁移高频复用基础组件**，同步规范组件调用口径、清理冗余代码，让每个页面都由标准化组件拼接而成，以便未来把稳定基础组件平滑下沉为 Rust 组件（`rossi-ui` / `venire-ui`）而不改动 Rust 核心与主题定义。

## What Changes

- 在 `Venire/` 根目录维护与 `flutter/` 平级的 `nsh/` 前端体系，按 **Theme JSON 单真源（`nsh/theme.json`）+ 共享基础组件库（`nsh/packages/venire-ui`）+ 产品独立页面层（Rossi / Ptilo 各自独立页面与交互）** 组织。
- 确立三阶段演进路径：
  1. **现在（TSX 优先）**：基于 NSH 0.11 + TSX 快速完成高复用基础组件标准化与页面重构，优先封装 `nsh-ui`（通过 `@venire/ui` 唯一入口导出，绝不在业务页裸引 `nsh-ui`）。
  2. **中期（Rust 组件化）**：将稳定、跨项目复用的基础组件逐步下沉为 Rust UI 组件（`rossi-ui` / `venire-ui` crate），直接消费同一份 `theme.json`（Rust `theme()` / TSX `token()`）。
  3. **后期（按需纯 Rust）**：按页面收益逐步替换 TSX，零改动 Rust 核心与主题定义。
- 优先迁移并规范化高频复用组件（Surface、Toolbar、SectionHeader、PillButton、Badge、Card、Popover、EmptyState 等），清理旧页面里的内联重复样式，确保每个界面均由标准化组件拼接而成。
- 复用 `core/rossi_rust`（Wulfperl + 选择性抽取的 ROSIER 媒体能力）与 `bridges/ptilo_bridge` 既有 Rust/JVM 内核，不额外引入 QuickJS，不重写后端业务逻辑。
- Reader 采用 TSX + Rust 混合实现：TSX 管理工具栏、导航与壳层交互，Rust 管理 Rossi/Wulfperl 来源、解码、页状态及 GPU 纹理绘制；整页像素不经 TSX bridge 往返。
- 桌面端参考 Apache Maka（`nsh-platform-gpui` `AppView` + Host 断连恢复），分别验证 NSH GPU view 与 GPUI 原生视口；Swift 等平台原生代码仅承载宿主要求的系统集成，不复制阅读业务逻辑。移动端过渡期继续由 `flutter/` 兜底，每个 NSH 页面保留独立回退开关。

## Capabilities

### New Capabilities

- `venire-nsh-shell`：定义 `Venire/nsh/` 的 Rust-first 分层、单一真源 `theme.json`、高频组件优先迁移规范、Rossi/Ptilo 共享契约与独立页面边界，以及渐进式 Rust UI 演进路径。

### Modified Capabilities

- 无。现有 `flutter/` 与 `integrate-rosier-into-wulfperl` 后端规格保持独立。

## Impact

- 目标目录：`nsh/theme.json`、`nsh/packages/venire-ui`、`nsh/packages/{site-shell,reader-kit}`、`nsh/workbench`、`nsh/hosts/desktop-gpui`、`openspec/changes/rewrite-venire-nsh-shell/`。
- 上游隔离：`vendor/rossi`、`vendor/ptilo`、`vendor/skwir` 均不承载 NSH UI 代码，Breeze 插件继续沿用既有插件体系。
- 执行工具链：本地命令与截图验收优先使用 Zeron，Paseo 仅作为第二回退手段；Rust 构建缓存继续指向 `/Volumes/BOX/rossi-target`。

## Out of Scope

- 不额外引入新的 QuickJS 运行时（仅按需保留现有 Breeze/Ptilo 插件体系）。
- 不开发 Rust → TS 通用代码生成器，也不开发通用 Dart → TSX 语法转译器。
- 不强行合并 Rossi 与 Ptilo 的全部业务页面实现。
- 本阶段不承诺 Metal/wgpu 设备间零拷贝、GPUI 与 NSH GPU 纹理共享或移动端真机性能；这些仍需独立平台验证。
- 不在未通过真实并排截图与桥接测试前将迁移项标为 `VERIFIED`。
