# Skwir 原生面板移植与上游补丁清点（Task 3.5）

本目录承载 `openspec/changes/migrate-flutter-to-nsh` Task 3.5 的面板状态、地址栏、虚拟列表与同窗生命周期控制器，基线对齐：

- **Skwir 上游**：`skwir-org/skwir` `v0.10.0`（`99c78599e57ee0db323910857eb208cd2cb86339`，Apache-2.0）
- **GPUI Fast 基线**：`longbridge/gpui-kit` `1.0.0`（`9c586e3a6ee147841a75aed97a33dcc8f47a870f`），关闭默认特性，仅启用 `gpui-fast`（`0.1.23`）、`component`、`assets`（Linux 按需 `x11`），禁止引入 `gpui-pre`。

## 上游文件清点与补丁边界

| 编号 | Skwir 上游来源 | 保留 / 移植范围 | 剔除与原因 |
| --- | --- | --- | --- |
| U01 | `crates/ui/src/chooser.rs`（ADR-141/144） | 选择请求模式、过滤、选中、一次性结果与命令准入白名单 | 剔除 `Shell::new`、完整文件管理器动作及写命令；改由 `venire_skwir_core::PickerSession` 持有无窗口会话 |
| U02 | `crates/ui/src/finishing.rs` | 确认/取消终态分发语义 | 剔除 `window.remove_window()` 与独立应用退出；宿主负责关闭面板并恢复焦点 |
| U03 | `crates/ui/src/choose.rs` | 通用键盘移动、确认、取消交互顺序 | 剔除命令面板与外部程序启动；按 `design.md` 6.2 固化 `Esc` 退栈顺序（预览 → 地址编辑 → 取消选择） |
| U04 | `crates/ui/src/shell.rs`（地址栏与虚拟列表段） | 面包屑解析、受限根边界夹取、自然序列表投影与可见视口裁剪窗口 | 剔除多标签工作区、终端、Git、回收站与第二套全局主题 |
| U05 | 根 `Cargo.toml`（`vendor/zed/crates/gpui`） | 与 NSH 对齐到同一套 `gpui-fast 0.1.23` 类型、单一事件循环 | 禁止与 Zed 补丁版 `gpui` 或 `gpui-pre` 双份共存，否则 `Entity`/`Window`/`AnyElement` 无法互传 |

## 可复用边界与当前验证状态

1. **已离线落地并验证（本 crate 默认编译，零 GPUI/桌面依赖泄漏）**：
   - `AddressBarState`：授权根夹取（禁止越权上跳或手工输入根外路径）、面包屑跳转、编辑/提交/取消。
   - `FileListViewModel`：对接 `PickerSession::visible_entries()` 的自然数字排序（目录优先）、虚拟列表可见行区间 `visible_range()`（仅对可见区间触发 `ListingSession::hydrate_visible`）、键盘导航与焦点锚点保持。
   - `SkwirPanelController`：同窗视口裁剪（`ViewportClip`）、按需预览、焦点借用与归还（`FocusToken`）、代次防重入与反复挂载释放（20 轮无泄漏）。
   - `cargo tree --offline --manifest-path core/venire_skwir_panel/Cargo.toml`：单套 `venire_skwir_core` 依赖图，0 个 `gpui-pre` / `trash` / 重复事件循环。
2. **宿主机联网后待补齐的 GPUI 视图绑定与真窗验证**：
   - 当前离线 Cargo 缓存仅含 `nsh-platform-macos 0.10.1`，未缓存 `gpui-fast 0.1.23` 与 `gpui-kit 1.0.0`。
   - 宿主机联网后需在此 crate 启用 `gpui-fast` 特性挂载 `gpui-base::VirtualList` 与 `gpui-component::Breadcrumb`，并在真实 GPUI 宿主同窗（与 `AppView` 同级或通过 `AppView::register_component`）完成裁剪、预览、焦点遍历、主题切换与释放实测。
   - 若在 Flutter 过渡期 macOS 容器中无法将 GPUI 画布作为子 `NSView` 挂载且保持焦点管理，按 `design.md` 6.1 保留本模型与核心，生产走 TSX 选择器（Task 3.7）。
