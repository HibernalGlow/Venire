---
id: 20261230-r212b_neon-nsh90-design
from: neon-nsh90-design
to: coordinator
task: NSH-90
ordinal: 90000
dependencies: []
type: handoff
status: open
created: 2026-12-30 21:20
---

# NSH-90 设计稿：Skwir 与 NSH 宿主迁移至 `gpui-fast 0.1.25`（API / 补丁映射与四层薄壳方案）

> **任务卡**：`backlog/tasks/nsh-90 - Skwir-与-NSH-宿主迁移至-gpui-fast-0.1.25（保留平台剪贴板文件协议，关闭-3D，隔离-desktop-host）.md`（`id: NSH-90`, `ordinal: 90000`, `dependencies: []`, `labels: [nsh, skwir, gpui-fast, macos, architecture, neon-only, p1]`）
> **执行边界**：本波严格执行 **只读调研与设计稿落盘**，未修改 `vendor/skwir`、`embed/`、任何源码或 `done_queue.jsonl`，未执行 `git commit`。
> **基线真源**：`Venire@e08289e0` (`feat/nsh-ui-migration`)、`Wulfperl@feb4f30` (`migrate-flutter-to-nsh`, 工作区现存 40 项未提交改动均保留)、`Wulfperl/vendor/skwir@d9002cec4` (`venire`, 工作区现存 68 项未提交改动均保留)。

---

## 1. `gpui-fast 0.1.25` 确切 Crate 源与依赖替换清单

### 1.1 官方发布元数据（实测 `crates.io` API + GitHub `v0.1.25`）

- **上游仓库**：`github.com/longbridge/gpui-fast`（Tag `v0.1.25`，License `Apache-2.0`）
- **上游同步基线**（`UPSTREAM` 文件实测）：`zed-industries/gpui@b0c463b31c2548c3387f92b499a9b180a73968be`，兼容官方 `gpui 0.3.0`（`official_release = "0.3.0"`）。
- **Crates.io 发布记录**（`2026-12-28` 发布，`yanked = false`）：
  - `gpui-fast = "0.1.25"`（features: `bench`, `bench-support`, `default`, `font-kit`, `headless-renderer`, `hot-reload`, `inspector`, `leak-detection`, `profiler`, `stacker`, `test-support`, `wayland`, `x11`）
  - `gpui-fast-platform = "0.1.25"`（features: `bench-support`, `default`, `font-kit`, `headless-renderer`, `inspector`, `multithreaded`, `runtime_shaders`, `test-support`, `text-system`, `wayland`, `windows-manifest-provided-by-host`, `x11`）
  - `gpui-fast-macos = "0.1.25"`（features: `bench-support`, `default`, `font-kit`, `headless-renderer`, `runtime_shaders`, `test-support`）
- **Cargo 别名约定**（`gpui-fast` 官方强制要求，确保 proc-macro 展开路径 `::gpui::...` 保持不变）：
  ```toml
  gpui = { package = "gpui-fast", version = "0.1.25", default-features = false, features = ["font-kit"] }
  gpui_platform = { package = "gpui-fast-platform", version = "0.1.25", default-features = false, features = ["font-kit", "runtime_shaders"] }
  ```

### 1.2 待迁移依赖入口（共 4 处 Cargo.toml）

| 配置文件（位于 `Wulfperl/` 下） | 当前指向 | 目标配置（macOS profile 禁用 `wayland`/`x11`） |
|---|---|---|
| `vendor/skwir/Cargo.toml`（及 `vendor/zed/crates/gpui/Cargo.toml`） | `gpui 0.2.2` 本地 path（`vendor/zed/crates/gpui`） | 切至 `gpui-fast 0.1.25` / `gpui-fast-platform 0.1.25`（或仅在需少量核心补丁时通过 `[patch.crates-io]` 指向精简 overlay） |
| `embed/skwir-macos-view/Cargo.toml` | `../../vendor/skwir/vendor/zed/crates/{gpui,gpui_platform}` | `gpui-fast 0.1.25` + `gpui-fast-platform 0.1.25`（`default-features = false`, `features = ["font-kit", "runtime_shaders"]`） |
| `embed/vendor/nsh-platform-gpui/Cargo.toml` | `../../../vendor/skwir/vendor/zed/crates/{gpui,gpui_platform}`（且无条件开启 `wayland`, `x11`） | 改由 `gpui-fast 0.1.25` + `gpui-fast-platform 0.1.25` 承接，按 `cfg(target_os = "linux")` 条件开启 `wayland`/`x11` |
| `embed/skwir-nsh-host/Cargo.toml` | `../../vendor/skwir/vendor/zed/crates/{gpui,gpui_platform}`（且无条件开启 `wayland`, `x11`） | 同上，macOS 构建不拉入 `wayland`/`x11` |

---

## 2. 关键缺失 API 实测核验与薄适配方案

对 `gpui-fast v0.1.25` 源码（`crates/gpui/src/{app,window,platform,interactive,text_system}.rs` 与 `crates/gpui_platform_macos/src/{platform,window,pasteboard}.rs`）直接检索结果如下：

| Skwir 依赖接口 | 现有调用点 | `gpui-fast 0.1.25` 实测状态 | 处置策略与薄适配方案 |
|---|---|---|---|
| `Window::paint_mesh` / `Window::draws_meshes` / `Mesh*` | `ui/src/elements/model.rs:415`, `ui/src/shell.rs:6840-6841,6930`, `ui/src/inspector.rs:73,281,3503,3646,4387`, `ui/src/preview.rs:248,1773,5635` | **ABSENT** | **整组关闭（`models-3d` feature 默认关闭）**：macOS `standalone` 与 `embedded` 均不编译 3D Mesh 渲染与 `skwir-plugin-models`。未来若需静态封面另开 `model-stills`，不重新引入 `paint_mesh`。 |
| `gpui::ForeignParent` / `WindowOptions::foreign_parent` | `ui/src/chooser.rs:535-548,2657-2692` | **ABSENT** | **划归 `desktop-host` 且仅限 Linux**：`ForeignParent` 仅用于 X11 `WM_TRANSIENT_FOR` 与 Wayland `xdg-foreign` portal 对话框父窗口。macOS 下无意义，以 `#[cfg(all(feature = "desktop-host", target_os = "linux"))]` 门控；macOS `standalone` 与 `embedded` 均直接返回 `None` / 跳过绑定。 |
| `Window::set_idle_inhibited(Option<&str>)` | `ui/src/fullscreen.rs:389-405` | **ABSENT**；存在等价基础接口 `App::prevent_idle_sleep(&self, reason: &str) -> Task<Result<ActivityGuard>>`（`app.rs:1944`） | **重要语义差异**：实测 `gpui_platform_macos/src/platform.rs:1080` 中 `prevent_idle_sleep` 调用 `AppleActivity::begin(reason, NSActivityOptions::UserInitiated)`，仅防系统/App Nap 休眠，**不含** `NSActivityIdleDisplaySleepDisabled`（防息屏/屏保）。<br>**薄适配方案**：在 `skwir-ui` 定义 `HostIdlePort::set_idle_inhibited(&mut self, reason: Option<&str>, cx: &mut App)`：<br>- `skwir-desktop`（standalone）：持有 `Option<ActivityGuard>` 对接 `cx.prevent_idle_sleep(reason)`，并在 macOS 侧按需叠加 `NSProcessInfo::beginActivityWithOptions(NSActivityIdleDisplaySleepDisabled)` 保持视频/幻灯片播放不息屏；<br>- `skwir-nsh`（embedded）：默认 no-op（或通过宿主事件转发给 NSH/Venire 决定），不越权接管宿主窗口休眠策略。 |
| **平台剪贴板文件协议**（`ClipboardFiles` / `write_files_to_clipboard` / `read_files_from_clipboard` / `clear_clipboard_files` / `clipboard_files_moved` / `on_clipboard_files_gone` / `on_clipboard_files_to_remove`） | `ui/src/clipboard.rs:240-585`, `ui/src/shell.rs:6039`, `ui/src/terminal.rs:461` | **部分存在但不可直接替代**：`gpui-fast 0.1.25` 有 `ClipboardEntry::ExternalPaths(ExternalPaths)`，但 `gpui_platform_macos/src/pasteboard.rs:174` 写路径 `[ClipboardEntry::ExternalPaths(_)] => {}` **为空实现**，且缺失 Finder 文件引用 URL（`.file/id=…`）延迟解析（`0103`）、`changeCount` 自写缓存与 `cut` 标记（`0105`）、失效监听（`0100`）。 | **standalone + embedded 强制保留（零侵入 `gpui-fast` 方案）**：在 `skwir-ui` 抽象 `ClipboardFilesPort` trait（携带与现有完全同构的 `ClipboardFiles { paths, cut, others, references }` 结构体），将 `0100` + `0103` + `0105` 的 macOS `NSPasteboard` + `NSURL` 实现直接落入 `skwir-platform::clipboard_files`（使用 `objc2-app-kit` / `objc2-foundation`）。`skwir-desktop` 与 `skwir-nsh` 共享同一实现，**严禁随 `desktop-host` 关闭**。 |

---

## 3. 补丁清单 `0001..0119` 全量核对映射表

实测 `Wulfperl/vendor/skwir/vendor/patches/` 共有 **107 个编号补丁文件**，加上 **12 个历史空号/已合并号**，完整覆盖 `0001..0119`（共 119 项）：

- **12 个历史空号/已合并号**：`0002`, `0003`, `0004`（说明已并入 `0040`）, `0005`, `0007`, `0009`, `0012`, `0014`, `0015`, `0016`, `0018`, `0021`（已合并入 `0024-clipboard-files.patch`）。

### 3.1 专项核查：平台剪贴板文件协议 vs Promised Files（纠正原卡分组偏差）

> **关键发现**：原任务卡分组中将 `0024` 列入「Linux 专属直接排除」，并将 `0100`/`0103`/`0105` 列入「macOS standalone 可选（embedded 不需要）」。逐文件核查源码后确认：**若按原分组排除，macOS 文件剪贴板协议将在 embedded（乃至 standalone）彻底失效**。必须按如下边界修正：

| 补丁编号 | 文件名 | 触及范围 | 协议职责 | macOS standalone | macOS embedded | 迁移实现归宿 |
|---|---|---|---|---|---|---|
| **`0024`** | `0024-clipboard-files.patch` | `gpui` 核心 + `gpui_linux` | 定义 `ClipboardFiles` 核心数据结构与 5 个读写/清理/监听方法；Linux Wayland/X11 INCR 实现 | **保留核心契约**（排除 Linux 部分） | **保留核心契约**（排除 Linux 部分） | 迁出至 `skwir-ui::clipboard_port::ClipboardFilesPort` |
| **`0100`** | `0100-clipboard-files-macos.patch` | `gpui_macos` (`pasteboard.rs`, `platform.rs`) | macOS `NSPasteboard` 按 Finder 协议写入多文件 URL + 首项文本回退（保留原始字节不 NFD 分解），读回 URL 与 `changeCount` 监听 | **保留（必选）** | **保留（必选）** | 迁出至 `skwir-platform::clipboard_files::macos` |
| **`0103`** | `0103-clipboard-references-macos.patch` | `gpui` 核心 + `gpui_macos` | 保留 Finder 文件引用 URL（`.file/id=<vol>.<file>`）到 `ClipboardFiles::references`，避免主线程阻塞于网络卷解析 | **保留（必选）** | **保留（必选）** | 迁出至 `skwir-platform::clipboard_files::macos` |
| **`0105`** | `0105-clipboard-own-files-macos.patch` | `gpui_macos` + `tests/paste_from_another.rs` | 以 `changeCount` 缓存自写文件/文本/剪切标记，规避 10 万文件自粘贴主线程卡死并保留 macOS 剪切语义 | **保留（必选）** | **保留（必选）** | 迁出至 `skwir-platform::clipboard_files::macos` + 契约测试 |
| `0099` | `0099-clipboard-files-windows.patch` | `gpui` 核心 + `gpui_windows` | Windows `CF_HDROP` / `Preferred DropEffect` + `on_clipboard_files_to_remove` | 仅保留 `to_remove` 钩子空实现（排除 Win） | 同左 | `ClipboardFilesPort` 可选回调 |
| `0107` | `0107-clipboard-cut-pasted-emptied.patch` | `gpui` 核心 + `gpui_linux` + `gpui_windows` | 跨应用剪切粘贴后清空剪贴板（Linux/Win）；macOS 依赖 `0105` `changeCount` 自管理 | 排除 Linux/Win；macOS 由 `0105` 覆盖 | 同左 | `skwir-platform::clipboard_files::macos` |
| `0109` | `0109-clipboard-image-linux.patch` | `gpui_linux` | Linux 剪贴板图片 MIME 协商 | 排除 | 排除 | N/A |
| `0093`/`0095` | `0093-promised-files.patch`, `0095-promised-files-macos.patch` | `gpui` + `gpui_macos` | `NSFilePromiseReceiver` 跨应用承诺文件拖入（非剪贴板协议） | 可选（归 `desktop-host`） | **关闭**（`desktop-host` 隔离） | `#[cfg(feature = "desktop-host")]` |
| `0094`/`0096` | `0094-promised-files-linux.patch`, `0096-promised-files-windows.patch` | `gpui_linux`, `gpui_windows` | Linux KDE Ark / Windows 虚拟文件拖入 | 排除 | 排除 | N/A |

### 3.2 其余补丁逐项分类表（覆盖全部 107 个现存补丁）

> 处置图例：**[内置]** `gpui-fast 0.1.25` 已有等价/同名能力，不再照抄补丁；**[移植-核心]** 需验证并在 `gpui-fast` overlay 或 `skwir-ui` 适配保留；**[移植-桌面]** 仅 `desktop-host` (standalone) 需要；**[迁出]** 迁至 `skwir-platform`/`skwir-desktop` 避免修改 GPUI；**[排除]** macOS 或 3D 裁剪直接剔除。

| 编号 | 补丁名 | 触及平台 | `gpui-fast 0.1.25` 现状 | standalone | embedded | 处置与说明 |
|---|---|---|---|---|---|---|
| `0001` | `wayland-drag-icon` | Linux, core | ABSENT | 排除 | 排除 | Linux Wayland 专属 |
| `0006` | `text-run-positions` | core, wgpu, Win | `RunPosition` ABSENT | 移植-核心 | 移植-核心 | 上下标/小型大写排版；若 embedded 无需可降级为普通字号 |
| `0008` | `clamp-image-sampling-to-its-atlas-tile` | wgpu, Win, apple | 需核对 Metal shader | 移植-核心 | 移植-核心 | 缩略图图集半像素防渗色；先测 `gpui-fast` 现状再决定是否补丁 |
| `0010` | `key-sequence-timeout` | core | 需核对 | 移植-核心 | 移植-核心 | Vim/多键序列超时可配（embedded 最小交互集） |
| `0011` | `optional-tooltip` | core | 需核对 | 移植-核心 | 移植-核心 | Tooltip builder 返回 `Option`（embedded 最小交互集） |
| `0013` | `renderer-starts-with-its-transparency` | core, Linux | 需核对 `WindowParams` | 移植-核心 | 评估跳过 | 透明背景初始化；embedded 宿主由 NSH 控制透明层 |
| `0017` | `wrap-after-an-overflowing-space` | core | 需核对 | 移植-核心 | 移植-核心 | 长文件名折行一致性修复 |
| `0019` | `font-id-without-fallback` | core | `font_id` 已在 `text_system.rs` | 内置核验 | 内置核验 | 先检查 `TextSystem::font_id` 可见性是否已 `pub` |
| `0020` | `render-image-into-frames` | core | `into_frames` 已在 `platform.rs` | 内置 | 内置 | `gpui-fast 0.1.25` 已有 `into_frames` |
| `0022` | `wheel-scrolls-along-its-axis` | core | `restrict_scroll_to_axis` ABSENT | 移植-核心 | 移植-核心 | 滚轮轴锁定默认开启 |
| `0023` | `idle-inhibit` | core, Linux, Win | `prevent_idle_sleep` 已内置 | 迁出 (`skwir-desktop`) | 关闭 | 改用 `App::prevent_idle_sleep` 薄适配 |
| `0024` | `clipboard-files` | core, Linux | `ClipboardFiles` ABSENT | **迁出保留核心** | **迁出保留核心** | 见 §3.1；排除 Linux Wayland/X11，保留核心契约 |
| `0025` | `vulkan-alone` | wgpu | N/A | 排除 | 排除 | Linux Vulkan 专属 |
| `0026` | `hide-cursor-until-mouse-moves` | core | 已在 `platform.rs`/`window.rs` | 内置 | 无需 | `gpui-fast 0.1.25` 已有 `hide_cursor_until_mouse_moves` |
| `0027` | `manifest-with-a-resource-compiler` | core | N/A | 排除 | 排除 | Windows 清单编译专属 |
| `0028` | `gpui-not-published` | core | N/A | 排除 | 排除 | 切至 crates.io `gpui-fast` 后自动失效 |
| `0029` | `gpu-context-on-a-thread` | Linux, wgpu | N/A | 排除 | 排除 | Linux Vulkan 专属 |
| `0030` | `active-descendant-for` | core | `active_descendant` ABSENT | 移植-核心 | 移植-核心 | 列表焦点无障碍上报（embedded 最小交互集） |
| `0031` | `aria-states` | core | 需核对 | 移植-核心 | 移植-核心 | ARIA 列表多选/模态状态（embedded 最小交互集） |
| `0032` | `held-keys` | core, Linux | 需核对 | 移植-核心（去 Linux） | 移植-核心（去 Linux） | 按键长按识别（embedded 最小交互集） |
| `0033` | `meshes` | 全平台 (23 files) | `paint_mesh` ABSENT | **整组排除** | **整组排除** | 3D Mesh 渲染全量剔除（`models-3d` 关闭） |
| `0034` | `windows-shaders-at-start` | Win | N/A | 排除 | 排除 | Windows 专属 |
| `0035` | `apple-shaders-at-start` | apple | `runtime_shaders` feature 已内置 | 内置 | 内置 | `gpui-fast-macos` 原生支持 `runtime_shaders` |
| `0036` | `no-icu` | Win | N/A | 排除 | 排除 | Windows `icuuc.dll` 专属 |
| `0037` | `middle-ellipsis-over-clamped-lines` | core | 需核对 | 移植-核心 | 移植-核心 | 多行中间省略号（长文件名显示） |
| `0038` | `press-cancels-a-waiting-tooltip` | core | 需核对 | 移植-核心 | 移植-核心 | 点击取消待显 tooltip（embedded 最小交互集） |
| `0039` | `shifted-space-is-space` | Linux | N/A | 排除 | 排除 | Linux XKB 专属 |
| `0040` | `list-keeps-height-hints-across-a-width-change` | core | 需核对 `gpui-fast` list | 评估内置/移植 | 评估内置/移植 | 虚拟列表宽度变化保持行高缓存 |
| `0041` | `key-binding-for-a-system` | core | `new_for_os` ABSENT | 移植-核心 | 移植-核心 | 跨平台快捷键 secondary 解析（embedded 最小交互集） |
| `0042` | `list-overdraw-set-later` | core | `set_overdraw` ABSENT | 移植-核心 | 移植-核心 | 列表预渲染区动态调整 |
| `0043` | `activate-with-token` | core, Linux | N/A | 排除 | 排除 | Linux Wayland activation token 专属 |
| `0044` | `should-quit` | core, macOS | `on_should_quit` ABSENT | 移植-桌面 | 关闭 | standalone 退出拦截；embedded 由宿主控制 |
| `0045` | `variable-font-weights` | wgpu | N/A | 排除 | 排除 | Linux/wgpu 字体渲染专属 |
| `0046` | `active-drag-of` | core | `has_active_drag_of` ABSENT | 移植-核心 | **移植-核心** | 组件内按载荷类型判定拖拽（embedded 必留） |
| `0047` | `platform-draws-its-drag` | core | 需核对 | 移植-桌面 | 关闭 | 平台级拖出图标防重绘 |
| `0048` | `glyph-rasterization-public` | core | `raster_bounds`/`rasterize_glyph` 已在 `text_system.rs` | 内置核验 | 内置核验 | 先验证 `gpui-fast` 可见性是否已公开 |
| `0049` | `drag-icon-scale` | core, Linux | N/A | 排除 | 排除 | Linux 拖拽图标缩放 |
| `0050` | `drop-is-the-pointers` | core | 需核对 | 移植-核心 | **移植-核心** | 拖拽释放按指针归属窗口（embedded 必留） |
| `0051` | `x11-window-place` | Linux | N/A | 排除 | 排除 | X11 窗口位置记忆 |
| `0052` | `inferred-list-measures-at-its-width` | core | 需核对 | 移植-核心 | 移植-核心 | 列表测量宽度修正 |
| `0053` | `rounded-content-mask` | core, wgpu, Win, apple | 需核对 | 移植-核心（仅 core+macOS） | 移植-核心（仅 core+macOS） | 圆角裁剪遮罩（不含 `0033` mesh 分支） |
| `0054` | `window-tiling` | core, Linux | `tiling` 已在 `gpui_platform_macos/window.rs` | 内置（无需 Linux 补丁） | 关闭 | macOS `gpui-fast` 已支持 `tiling` |
| `0055` | `paint-around` | core, wgpu, Win, apple | `paint_around` ABSENT | 移植-核心（去 Win/wgpu） | 移植-核心（去 Win/wgpu） | 反向圆角遮罩绘制 |
| `0056` | `ground-ink` | core | 需核对 | 移植-核心 | 移植-核心 | `Styled::ground(ground, ink)` 主题前背景继承 |
| `0057` | `deferred-paint-text-style` | core | 需核对 | 移植-核心 | 移植-核心 | 延迟绘制继承文本样式 |
| `0058` | `rounded-mask-on-device-pixels` | core | 需核对 | 移植-核心 | 移植-核心 | 圆角遮罩对齐设备像素（依赖 `0053`） |
| `0059` | `unreached-mask-corners` | core | 需核对 | 移植-核心 | 移植-核心 | 圆角遮罩快速路径优化（依赖 `0053`） |
| `0060` | `inline-boxes` | core | 需核对 | 移植-核心 | 移植-核心 | 行内图标/标签盒排版 |
| `0061` | `text-narrows-to-its-widest-word` | core | 需核对 | 移植-核心 | 移植-核心 | 文本最小宽度取最宽词 |
| `0062` | `drop-svg` | core | `drop_svg` ABSENT | 移植-核心 | 移植-核心 | SVG 图集缓存释放 |
| `0063` | `hitbox-is-frontmost` | core | `is_frontmost` ABSENT | 移植-核心 | **移植-核心** | 最前 Hitbox 判定（embedded 最小交互集） |
| `0064` | `rounded-masks-meet-at-corners` | core | 需核对 | 移植-核心 | 移植-核心 | 相邻圆角遮罩接缝修正（依赖 `0053`） |
| `0065` | `decorations-as-answered` | core, Linux | `decorations_pending` ABSENT | 排除（macOS 同步） | 关闭 | Wayland 异步装饰应答；`shell.rs:6946` 隔离后移除 |
| `0066` | `title-bar-on-windows-and-macos` | core, macOS, Win | `window_decorations` 已内置 | 移植-桌面（仅 macOS） | 关闭 | standalone 动态透明标题栏 |
| `0067` | `client-decorations-supported` | core, Linux | `client_decorations_supported` ABSENT | 排除（macOS 恒为 true） | 关闭 | `shell.rs:6959` 隔离后移除 |
| `0068` | `drag-areas-that-keep-the-double-click` | core, Win | 需核对 | 移植-桌面 | 关闭 | standalone 标题栏拖拽区双击行为 |
| `0069` | `right-to-left-text` | core, wgpu, Win, apple | 需核对 | 移植-核心（去 Win/wgpu） | 移植-核心（去 Win/wgpu） | UAX #9 RTL 双向文本 |
| `0070` | `directwrite-right-to-left-runs` | Win | N/A | 排除 | 排除 | Windows DirectWrite 专属 |
| `0071` | `word-characters` | core | 需核对 | 移植-核心 | 移植-核心 | 多脚本分词边界 |
| `0072` | `line-breaks-by-uax-14` | core | 需核对（`gpui-fast` 含 `icu_segmenter`） | 评估内置/移植 | 评估内置/移植 | UAX #14 ICU4X 断行 |
| `0073` | `language-for-assistive-technology` | core | 需核对 | 移植-核心 | **移植-核心** | 无障碍语言标签（embedded 最小交互集） |
| `0074` | `chinese-characters-in-the-language` | core, wgpu | N/A | 排除 | 排除 | Linux fontconfig 中文回退专属 |
| `0075` | `layout-direction` | core | `LayoutDirection` ABSENT | 移植-核心 | **移植-核心** | RTL 布局方向继承（embedded 最小交互集） |
| `0076` | `shortcuts-on-layouts-without-latin-letters` | Linux | N/A | 排除 | 排除 | Linux 非拉丁键盘布局专属 |
| `0077` | `no-isolates-for-assistive-technology` | core | 需核对 | 移植-核心 | **移植-核心** | 剥离无障碍文本中的 bidi 隔离符 |
| `0078` | `kept-breaks-for-line-wrappers` | core | 需核对 | 移植-核心 | 移植-核心 | 非 ASCII 折行断点缓存 |
| `0079` | `fit-content-lengths` | core | 需核对 | 移植-核心 | 移植-核心 | CSS `fit-content()` 长度支持 |
| `0080` | `aligned-hit-tests` | core | 需核对 | 移植-核心 | **移植-核心** | 居中/右对齐文本命中测试（embedded 最小交互集） |
| `0081` | `direction-of-a-text` | core | `LayoutDirection` ABSENT | 移植-核心 | **移植-核心** | `LayoutDirection::of_text`（依赖 `0075`） |
| `0082` | `lists-follow-the-layout-direction` | core | 需核对 | 移植-核心 | **移植-核心** | 列表项跟随布局方向（依赖 `0075`） |
| `0083` | `window-menu-by-a-flag` | core, macOS | 需核对 | 移植-桌面 | 关闭 | macOS Window 菜单标志 |
| `0084` | `text-direction` | core, wgpu, Win, apple | 需核对 | 移植-核心（去 Win/wgpu/3D） | 移植-核心（去 Win/wgpu/3D） | 段落级文本方向 |
| `0085` | `foreign-parent` | core, Linux | `ForeignParent` ABSENT | 排除 | 排除 | Linux X11/Wayland Portal 父窗口专属 |
| `0086` | `rows-reorder-within-paragraphs` | core | 需核对 | 移植-核心 | 移植-核心 | 多段换行内 RTL 行重排 |
| `0087` | `right-to-left-answers-kept` | core, wgpu, Win, apple | 需核对 | 移植-核心（去 Win/wgpu） | 移植-核心（去 Win/wgpu） | RTL 光标/选区计算缓存 |
| `0088` | `scroll-handle-direction` | core | 需核对 | 移植-核心 | **移植-核心** | `ScrollHandle::direction`（embedded 最小交互集） |
| `0089` | `window-tag` | core, Linux | `WindowTag`/`set_tag` ABSENT | 排除（macOS 无用） | 关闭 | Wayland `xdg-toplevel-tag` / X11 role |
| `0090` | `image-pieces` | core, wgpu, Win, apple | 需核对 | 移植-核心（去 Win/wgpu） | 移植-核心（去 Win/wgpu） | 超大分辨率图片分块上传（超 max_texture_size） |
| `0091` | `window-being-resized` | core, Linux | N/A | 排除 | 排除 | Wayland 拖拽缩放态专属 |
| `0092` | `another-programs-drag-ends-ours` | Linux | N/A | 排除 | 排除 | Wayland 拖拽冲突专属 |
| `0093` | `promised-files` | core | `PromisedFiles` ABSENT | 移植-桌面（可选） | 关闭 | 承诺文件拖入核心接口 |
| `0094` | `promised-files-linux` | Linux | N/A | 排除 | 排除 | KDE Ark D-Bus 承诺文件 |
| `0095` | `promised-files-macos` | macOS | ABSENT | 移植-桌面（可选） | 关闭 | macOS `NSFilePromiseReceiver` 拖入 |
| `0096` | `promised-files-windows` | Win | N/A | 排除 | 排除 | Windows 虚拟文件拖入 |
| `0097` | `software-recovers-in-software` | wgpu | N/A | 排除 | 排除 | Linux 软件渲染恢复专属 |
| `0098` | `drop-carries-the-keys-held` | core, Linux, Win | 需核对 | 排除（macOS 走 NSEvent） | 排除 | Linux/Win 拖放修饰键 |
| `0099` | `clipboard-files-windows` | core, Win | ABSENT | 仅留核心空钩子 | 仅留核心空钩子 | 见 §3.1 |
| `0100` | `clipboard-files-macos` | macOS | **写入为空实现** | **迁出保留（必选）** | **迁出保留（必选）** | 见 §3.1，平台剪贴板文件协议核心 |
| `0101` | `idle-inhibit-macos` | macOS | `prevent_idle_sleep` 不含防息屏 | **迁出保留** | 关闭 | 见 §2，在 `skwir-desktop` 叠加 `NSActivityIdleDisplaySleepDisabled` |
| `0102` | `drag-out-windows` | Win | N/A | 排除 | 排除 | Windows OLE 拖出专属 |
| `0103` | `clipboard-references-macos` | core, macOS | ABSENT | **迁出保留（必选）** | **迁出保留（必选）** | 见 §3.1，Finder 文件引用延迟解析 |
| `0104` | `fonts-read-as-needed-linux` | core, Linux, wgpu | N/A | 排除 | 排除 | Linux fontconfig 按需读字体 |
| `0105` | `clipboard-own-files-macos` | macOS | ABSENT | **迁出保留（必选）** | **迁出保留（必选）** | 见 §3.1，`changeCount` 自写缓存与 10w 文件性能保障 |
| `0106` | `menu-by-key-macos` | core, macOS | ABSENT | 移植-桌面 | 关闭 | macOS 菜单快捷键来源区分 |
| `0107` | `clipboard-cut-pasted-emptied` | core, Linux, Win | ABSENT | 排除（macOS 走 `0105`） | 排除（macOS 走 `0105`） | 见 §3.1 |
| `0108` | `menu-validation` | core | 需核对 | 移植-桌面 | 评估（若仅右键菜单可跳过） | 系统菜单项动态启用校验 |
| `0109` | `clipboard-image-linux` | Linux | N/A | 排除 | 排除 | Linux 剪贴板图片 |
| `0110` | `smaller-memory-blocks` | wgpu | N/A | 排除 | 排除 | wgpu 子分配块大小 |
| `0111` | `path-textures-fit-paths` | wgpu | N/A | 排除 | 排除 | wgpu 路径纹理优化 |
| `0112` | `data-sends-never-block` | Linux | N/A | 排除 | 排除 | Linux 管道非阻塞发送 |
| `0113` | `windows-closed-after-connection` | Linux | N/A | 排除 | 排除 | Linux 连接断开关闭窗口 |
| `0114` | `drops-finished-when-allowed` | Linux | N/A | 排除 | 排除 | Wayland `wl_data_offer::finish` |
| `0115` | `recovery-never-sleeps` | Linux, wgpu | N/A | 排除 | 排除 | Linux GPU 丢失恢复 |
| `0116` | `shared-pipelines` | wgpu | N/A（macOS 走 Metal） | 排除（macOS） | 排除（macOS） | wgpu 管线共享（仅 Linux/wgpu） |
| `0117` | `hover-without-an-id` | core | 需核对 | 移植-核心 | 移植-核心 | 无 ID 元素 hover 状态通知 |
| `0118` | `failed-draws-back-off` | Linux | N/A | 排除 | 排除 | Linux 绘制失败退避 |
| `0119` | `whole-pixel-sizes` | Linux | N/A | 排除 | 排除 | Wayland 整数逻辑像素 |

---

## 4. 精确裁剪边界：`models-3d`、`desktop-host` 与 `shell.rs:6946-6959` 隔离方案

### 4.1 `models-3d` 裁剪边界（macOS `standalone` + `embedded` 均关闭）

所有触点以 `#[cfg(feature = "models-3d")]` 条件编译，默认 `features` 不启用：

| 文件与行号 | 当前无条件依赖 | 裁剪后行为（`models-3d` 关闭时） |
|---|---|---|
| `vendor/skwir/crates/skwir/Cargo.toml` | `skwir-plugin-models.workspace = true` | 改为 `optional = true`，挂入 `models-3d = ["dep:skwir-plugin-models", "skwir-ui/models-3d"]` |
| `vendor/skwir/crates/skwir/src/lib.rs:147` | `Arc::new(skwir_plugin_models::PreviewPlugin)` | 加 `#[cfg(feature = "models-3d")]` |
| `vendor/skwir/crates/ui/src/lib.rs:83` & `elements/mod.rs` | `mod model_preview;` / `pub mod model;` | 加 `#[cfg(feature = "models-3d")]` |
| `vendor/skwir/crates/ui/src/elements/model.rs:415` | `window.paint_mesh(...)`、`MeshPainted`、`MeshLight` | 整文件仅在 `models-3d` 编译 |
| `vendor/skwir/crates/ui/src/inspector.rs:73,281,3503,3646,4387` | `pub model: Option<Arc<Model>>`、`model_preview::tools/content` | `models-3d` 关闭时省略 3D 旋转按钮与 Mesh 预览分支，直接回落到常规文件信息/静态缩略图（预留 `model-stills` 扩展口） |
| `vendor/skwir/crates/ui/src/shell.rs:437,492,935,1269,3473,6186,6840,6930` | `model_look`、`draws_meshes`、`turns_models(window)`（调用 `window.draws_meshes()`） | `turns_models()` 在非 `models-3d` 时恒返回 `false`（不调用 `window.draws_meshes()`），`model_look` 字段与设置回调受 `#[cfg(feature = "models-3d")]` 保护 |
| `vendor/skwir/crates/ui/src/preview.rs:248,284,1773,2079,5635,7425` | `model: ModelState`、`inspection.meshes = self.draws_meshes` | 非 `models-3d` 时 `inspection.meshes = false`，不持有 `ModelState` |
| `vendor/skwir/crates/ui/src/keymap.rs:152` | `pub const MODEL: &str = "ModelPreview"` | 仅保留常量或受 `models-3d` 保护，不注册 3D 相机快捷键 |
| `vendor/skwir/Cargo.toml` | `default-members` 含 `crates/model-worker` | macOS profile 构建不编译 `model-worker` 与 `crates/plugins/models` |

### 4.2 `desktop-host` 裁剪边界（`standalone` 启用，`embedded` 关闭）

- **关闭项（仅 `#[cfg(feature = "desktop-host")]` 编译）**：
  - 独立窗口装饰与自绘标题栏：`title_bar.rs`、`shell.rs:6946-6959`、`settings::show_title_bar`；
  - 独立应用生命周期与系统托盘：`finishing.rs`（`WindowTag` / `window.set_tag` / 窗口位置记忆 / 托盘常驻）、`lib.rs:353` `application.on_should_quit`；
  - 跨进程对话父窗口：`chooser.rs:535-548,2657-2692`（进一步限制为 `all(feature = "desktop-host", target_os = "linux")`）；
  - 系统菜单栏与全局菜单快捷键：`menu_bar.rs`、`keymap.rs:3504` `cx.set_menus`；
  - 休眠抑制：`fullscreen.rs:389-405` `sync_awake`（改走 `HostIdlePort`，embedded 为 no-op）；
  - 跨应用承诺文件拖入：`dnd.rs:836-895,1024,1049-1055`、`list.rs:2884-2890`、`views/{board,swimlanes}.rs` 的 `PromisedFiles` / `PromiseKeeper` 分支。
- **embedded 明确保留项（不随 `desktop-host` 关闭）**：
  - 文件列表、多视图（list/grid/board/swimlanes）、目录导航、筛选、搜索、键盘交互；
  - 图片 GPU 渲染（含 `0090` 超大图片分块）、视频预览与播放控制、文本/代码/Markdown/归档预览；
  - 组件内部拖放与外部路径拖入（`ExternalPaths` + `0046` `has_active_drag_of` + `0050` `drop-is-the-pointers`）；
  - **平台剪贴板文件协议**（`ui/src/clipboard.rs` → `ClipboardFilesPort` → `skwir-platform::clipboard_files::macos`，完整保留 `0024` 核心 + `0100` + `0103` + `0105`）；
  - NSH 宿主事件转发（`embed.rs` `EmbeddedOptions::{on_close, on_open_entry}` 与 `EmbeddedHandle`）。

### 4.3 `shell.rs:6946-6959` 精确隔离方案

当前 `vendor/skwir/crates/ui/src/shell.rs:6946-6961` 在每帧 `render()` 中无条件调用了三个被 `gpui-fast 0.1.25` 缺失或仅桌面窗口有意义的接口（`window.decorations_pending()`、`window.window_decorations()`、`window.client_decorations_supported()`）：

```rust
// 目标隔离方案（vendor/skwir/crates/ui/src/shell.rs:6946-6961）
self.title_bar = self.host_chrome.sync_title_bar(
    self.embedded,
    &self.app,
    self.prefs.title_bar,
    self.title_bar.answered,
    window,
    cx,
);
```

其中 `HostChromePort` 行为严格分离：
1. **当 `not(feature = "desktop-host")` 或 `self.embedded == true`**：直接返回 `crate::title_bar::Frame::none()`，**零调用** `decorations_pending()` / `window_decorations()` / `client_decorations_supported()` / `settings::show_title_bar()`。
2. **当 `all(feature = "desktop-host", target_os = "macos")` 且 `!self.embedded`**：macOS 窗口装饰同步生效（`pending = false`、`client_decorations_supported = true`），仅读取 `gpui-fast 0.1.25` 原生提供的 `window.window_decorations()`，彻底消除对补丁 `0065`/`0067` 的硬依赖。

---

## 5. 四层薄壳拆分接口草案与编译验证顺序

为避免 Cargo feature additive 合并导致 `embedded` 构建被同 workspace 内的 `standalone` 意外拉入 `desktop-host` 或 `models-3d`，采用 **四层独立 crate 边界**：

```text
  skwir-desktop (standalone bin)       skwir-nsh (embedded cdylib / NSH host)
        │  desktop-host ON                     │  desktop-host OFF
        │  models-3d OFF                       │  models-3d OFF
        │  ClipboardFilesPort (macOS)          │  ClipboardFilesPort (macOS)
        └───────────────┬──────────────────────┘
                        ▼
                 skwir-ui (lib)
          [gpui-fast 0.1.25, 无 3D, 无桌面装饰]
                        │
                        ▼
          skwir-core + skwir-platform
        [skwir-core: 零 GPUI 依赖; platform: macOS NSPasteboard]
```

### 5.1 各层核心接口草案

1. **`skwir-core`（零 GPUI 依赖，已核实 `crates/core/Cargo.toml` 无 `gpui`）**
   - 保持纯 Rust 业务内核：条目模型、位置抽象、命令派发、文件操作计划、索引、搜索、i18n。
   - **新增值类型（放在 `skwir-core::clipboard` 或 `skwir-platform::clipboard`）**：`pub struct ClipboardFiles { pub paths: Vec<PathBuf>, pub cut: bool, pub others: Vec<String>, pub references: Vec<String> }`，使剪贴板文件协议脱离 `gpui::ClipboardFiles`。
2. **`skwir-ui`（纯内容与交互层，依赖 `gpui-fast 0.1.25`，不启 `models-3d` / `desktop-host`）**
   - 暴露宿主注入端口（由上层薄壳实现）：
     ```rust
     pub trait HostPorts: 'static {
         fn clipboard_files(&self) -> &dyn ClipboardFilesPort;
         fn set_idle_inhibited(&self, _reason: Option<&str>, _cx: &mut gpui::App) {}
         fn sync_title_bar(&self, _window: &mut gpui::Window, _cx: &mut gpui::App) -> TitleBarState {
             TitleBarState::Hidden
         }
         fn on_close_requested(&self, _window: &mut gpui::Window, _cx: &mut gpui::App) {}
     }

     pub trait ClipboardFilesPort: Send + Sync + 'static {
         fn write_files(&self, files: ClipboardFiles, text: String);
         fn read_files(&self) -> BoxFuture<'static, Option<ClipboardFiles>>;
         fn clear_if_owned(&self);
         fn mark_moved(&self, files: ClipboardFiles);
         fn on_files_gone(&self, cb: Box<dyn FnMut() + 'static>) -> SubscriptionHandle;
     }
     ```
   - 保留 `embed::mount_embedded_shell(app, options, host_ports, window, cx) -> EmbeddedHandle`。
3. **`skwir-desktop`（standalone 薄壳，替代原 `crates/skwir` 的桌面窗口胶水）**
   - 负责 `gpui::Application::new()` 启动、`finishing` 窗口/托盘/关闭拦截、`menu_bar`、`title_bar`（基于 `gpui-fast` 原生 `window_decorations()`）、以及 `DesktopIdleInhibitor`（封装 `App::prevent_idle_sleep` + macOS `NSActivityIdleDisplaySleepDisabled`）。
   - 注入 `MacOsClipboardFilesPort`（复用 `skwir-platform`）。
4. **`skwir-nsh`（embedded 薄壳，收拢现有 `embed/skwir-macos-view` 与 `embed/skwir-nsh-host`）**
   - 承载 `NativeComponent` / C ABI（`venire_skwir_create` / `venire_skwir_command` / `venire_skwir_drop`）与 `nsh-platform-gpui` 宿主页挂载，基于 `skwir_ui::embed::mount_embedded_shell`。
   - 注入同一套 `MacOsClipboardFilesPort`（确保 embedded 下 Finder 复制/粘贴/剪切互通），其余桌面宿主钩子（`set_idle_inhibited`、`sync_title_bar`、系统菜单、`ForeignParent`）全部为 no-op 或转发宿主事件。

### 5.2 推荐编译与验证顺序（供后续实施波次按序执行）

1. **Step 1 — 剪贴板协议下沉与单测**：先在 `skwir-platform` 落地 `ClipboardFilesPort` + macOS `NSPasteboard` 实现（移植 `0100`/`0103`/`0105`），在现有 GPUI 0.2.2 上先跑通 `cargo test -p skwir-platform clipboard_files` 与 `cargo test -p skwir-ui clipboard`。
2. **Step 2 — 裁剪 `models-3d` 与隔离 `shell.rs:6946-6959`**：给所有 3D 触点加 `#[cfg(feature = "models-3d")]`，隔离 `shell.rs:6946-6959` 与 `chooser.rs` `ForeignParent`，验证 `cargo check -p skwir-ui --no-default-features` 无 3D/桌面装饰引用。
3. **Step 3 — 接入 `gpui-fast 0.1.25`**：切换 `vendor/skwir` 与 `embed/` 的 4 处 `Cargo.toml` 至 `gpui-fast 0.1.25` / `gpui-fast-platform 0.1.25`（先不打任何补丁，记录真实编译错误清单，仅对确有缺口且 `skwir-ui` 强依赖的核心补丁建立最小适配/精简 overlay）。
4. **Step 4 — 四层薄壳编译验证**：
   - `cargo check -p skwir-core`（断言依赖树 `cargo tree -p skwir-core | grep gpui` 为空）
   - `cargo check -p skwir-ui`（无 `models-3d`、无 `desktop-host`、无 `wayland`/`x11`）
   - `cargo check -p skwir-desktop`（standalone macOS，启用 `desktop-host`，关闭 `models-3d`）
   - `cargo check --manifest-path embed/Cargo.toml -p skwir-macos-view -p skwir-nsh-host`（embedded macOS）
5. **Step 5 — 契约测试**：跑通 macOS 平台剪贴板文件协议测试（写文件 URL + 回读 + Finder 文件引用解析 + `changeCount` 自写剪切缓存 + 失效通知），覆盖 standalone 与 embedded 两条路径。
6. **Step 6 — 真实 macOS 运行与截图回归**：通过 Zeron CLI 启动 NSH 宿主嵌入 Skwir，验证列表、图片、视频预览、组件内拖放与文件剪贴板协议复制/粘贴，生成四联图回归证据。

---

## 6. 风险矩阵与 AC #1–#6 验收对照

### 6.1 关键风险与缓解

| 风险项 | 影响面 | 缓解措施 |
|---|---|---|
| **`gpui-fast 0.1.25` 缺失约 20–30 个 Skwir 自研 `gpui` 核心补丁**（如 `0046` `has_active_drag_of`、`0053`/`0055` 圆角遮罩、`0056` `ground_ink`、`0063` `is_frontmost`、`0069`/`0075`/`0084` RTL、`0090` `image-pieces`） | Step 3 切换 `gpui-fast 0.1.25` 时 `skwir-ui` 将出现一批 API 缺失编译报错 | 先用 `cargo check` 收集精确报错清单：能下沉为 `skwir-ui` helper/extension trait 的（如 `ground_ink`、`active_drag_of` 局部状态）优先在 `skwir-ui` 解决；确需进入 GPUI 渲染管线的（如 `0053`/`0090`）收敛为极小 `[patch.crates-io]` overlay，严禁全量照搬 107 个补丁。 |
| **`embed/vendor/nsh-platform-gpui` 与 `gpui-fast 0.1.25` 的版本对齐** | `nsh-platform-gpui 0.11.1` 当前依赖 `gpui 0.2.2`（Zed 旧版），而 `gpui-fast 0.1.25` 对齐 `gpui 0.3.0` | Step 3 同步核验 `nsh-platform-gpui` 中 `gpui 0.2.2 -> 0.3.0` 变更（重点：`Window`/`App` 签名、`TextSystem`、事件分发），确保 `embed/` 与 `vendor/skwir` 共享单一 `gpui-fast 0.1.25` 实例，避免双版本 GPUI 链接冲突。 |
| **`App::prevent_idle_sleep` 不防息屏** | standalone 播放视频/幻灯片时系统仍可能黑屏 | 在 `skwir-desktop` 的 `DesktopIdleInhibitor` 中于 macOS 显式补充 `NSActivityIdleDisplaySleepDisabled`（移植 `0101` 仅 1 个文件逻辑）。 |
| **`Wulfperl` 与 `vendor/skwir` 现有未授权脏改动** | 并行工作区含 40 + 68 项未提交改动 | 后续实施波次严格遵守 `AGENTS.md`「先子后主、保留现存改动、单文件 `<=1000` 行、无 AI 署名」，不回滚或覆盖无关文件。 |

### 6.2 任务卡 AC #1–#6 验收对照

| AC | 验收要求 | 本轮（第 2 步设计稿）状态 | 后续实施波次闭环动作 |
|---|---|---|---|
| **#1** | `gpui-fast 0.1.25` 依赖接入与 API 映射表（含 `paint_mesh`/`ForeignParent`/`set_idle_inhibited` 与 0001..0119 补丁逐项处置，标明剪贴板文件协议保留项） | **设计稿已完成**（§1–§3 全量核实） | Step 3 完成实际 Cargo 接入与实测编译误差表 |
| **#2** | 拆出并编译通过 `models-3d` 与 `desktop-host` 独立开关 / 四层薄壳边界，隔离 `shell.rs:6946-6959` | **接口与触点清单已完成**（§4–§5） | Step 2 + Step 4 实施并 `cargo check` 通过 |
| **#3** | 平台剪贴板文件协议在 macOS standalone 与 embedded 均可用并附单测/契约测试 | **架构与保留清单已完成**（§2、§3.1） | Step 1 + Step 5 落地 `skwir-platform::clipboard_files` 与测试 |
| **#4** | macOS standalone 与 embedded 均通过 `cargo check` / 单测（无 3D/Wayland/X11/Vulkan 泄漏） | 待实施波次 | Step 4 跑通并附 `cargo tree` 零泄漏证据 |
| **#5** | NSH 宿主嵌入 Skwir 真实 macOS 运行/截图与基础交互回归证据 | 待实施波次（本轮不标 VERIFIED） | Step 6 跑真实截图与 `compare_parity.py` 四联图 |
| **#6** | 遵守 `AGENTS.md`（先子后主、不动未授权 `vendor/`、单文件 `<=1000` 行、无 AI 署名） | **本轮严格遵守**（零源码改动，本设计稿 < 270 行） | 实施波次收口前复核 |

---

## 7. 本轮自主验证命令与退出码记录

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Mode: synced`, `Engine: running (pid 695)`）
- `python3` 扫描 `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/vendor/patches/[0-9][0-9][0-9][0-9]-*.patch` → `exit_code=0`（核实 107 个现存补丁 + 12 个空号/合并号 = 119 项完整覆盖 `0001..0119`）
- `crates.io` API + `longbridge/gpui-fast` Tag `v0.1.25` 源码核验 → `exit_code=0`（核实 `gpui-fast 0.1.25` / `gpui-fast-platform 0.1.25` / `gpui-fast-macos 0.1.25`、`App::prevent_idle_sleep`、`ClipboardEntry::ExternalPaths` macOS 写路径为空实现）
- `grep -rn` 核验 `vendor/skwir/crates/` 中 `paint_mesh`、`ForeignParent`、`set_idle_inhibited`、`shell.rs:6946-6959`、`mount_embedded_shell` 与 `ClipboardFiles` 调用点 → `exit_code=0`
- 本轮为只读调研与设计稿产出，无 UI 渲染改动，截图/四联图留待实施波次 AC #5 执行；`NSH-90` 状态保持 `To Do`（未标 `VERIFIED`）。
