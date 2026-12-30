---
id: NSH-90
title: '[Skwir/NSH] 迁移 Skwir 与 NSH 宿主至 gpui-fast 0.1.25（保留平台剪贴板文件协议、关闭 3D、隔离 desktop-host）'
status: To Do
assignee: []
created_date: '2026-12-30T09:58:00Z'
labels:
  - nsh
  - skwir
  - gpui-fast
  - macos
  - architecture
  - neon-only
  - p1
milestone: m-2
dependencies: []
references:
  - vendor/skwir/vendor/zed/crates/gpui/Cargo.toml
  - embed/skwir-macos-view/Cargo.toml
  - embed/vendor/nsh-platform-gpui/Cargo.toml
  - vendor/skwir/crates/skwir/src/lib.rs
  - vendor/skwir/crates/ui/src/elements/model.rs
  - vendor/skwir/crates/ui/src/model_preview.rs
  - vendor/skwir/crates/ui/src/inspector.rs
  - vendor/skwir/crates/ui/src/chooser.rs
  - vendor/skwir/crates/ui/src/fullscreen.rs
  - vendor/skwir/crates/ui/src/shell.rs
  - AGENTS.md
priority: high
ordinal: 90000
workflow_history:
  - at: '2026-12-30T09:58:00Z'
    status: To Do
    note: 根据用户 17:57 确认的静态调研结论与补充约束建卡：macOS standalone 与 embedded 均关闭 models-3d，embedded 隔离 desktop-host，并明确保留「平台剪贴板文件协议」；待 2026-12-30T20:57:11+08:00 Neon 5h 额度重置后派发给 Neon 执行（严禁降级给 Helium 或擅改 vendor/ 未授权改动）。
---

## Description

将 Skwir 与 NSH 宿主的 GPUI 底座从 fork 内 **Zed GPUI 0.2.2** 迁移至 **`gpui-fast 0.1.25`**。

> **派发约束**：本卡属于核心架构 + 跨子模块依赖迁移（**`neon-only`**）。当前 `current_5h=0/2,400`（重置时间 `2026-12-30T20:57:11+08:00`），**等待 `Neon` 恢复后再派发执行**；执行前不得在 `Helium` 下提前改写 `vendor/skwir` 或 `embed/`。
> **子模块规范**：遵守 `AGENTS.md`（修改 `vendor/skwir` 在 `venire` 分支遵循「先子后主」，保留现存未授权改动，仅在发布时同步 gitlink / `fork.lock` / `UPSTREAM_PROVENANCE.json`）。

### 已核实关键差异（静态调研真源）

当前以下三处仍指向 Zed GPUI 0.2.2，尚未接入 `gpui-fast 0.1.25`：
- `vendor/skwir/vendor/zed/crates/gpui/Cargo.toml`
- `embed/skwir-macos-view/Cargo.toml`
- `embed/vendor/nsh-platform-gpui/Cargo.toml`

`gpui-fast 0.1.25` 缺少现有代码直接依赖的 3 个同名接口：
- `Window::paint_mesh` → `vendor/skwir/crates/ui/src/elements/model.rs:415`
- `ForeignParent` → `vendor/skwir/crates/ui/src/chooser.rs`
- `Window::set_idle_inhibited` → `vendor/skwir/crates/ui/src/fullscreen.rs:382-404`（`gpui-fast` 对应 `App::prevent_idle_sleep`，standalone 如需播放防休眠做薄适配）

### 两个独立开关与裁剪边界

- **`models-3d`**（macOS `standalone` 与 `embedded` **均关闭**）：
  - 关闭 3D 模型绘制、Mesh / Vulkan / Wayland / X11 专属路径、Linux 字体与剪贴板补丁、依赖 `paint_mesh` 的模型预览、模型 Inspector 工具与 `turns_models` 相关路径。
  - 当前无条件注册点：`vendor/skwir/crates/skwir/src/lib.rs:147`、`vendor/skwir/crates/ui/src/elements/model.rs`、`vendor/skwir/crates/ui/src/model_preview.rs`、`vendor/skwir/crates/ui/src/inspector.rs`。
  - 未来若需模型文件静态封面，另拆 `model-stills` feature，不重新引入 Mesh 渲染。
- **`desktop-host`**（`standalone` 启用，`embedded` **关闭**）：
  - `embedded` 关闭：独立窗口管理、标题栏与窗口装饰（隔离 `vendor/skwir/crates/ui/src/shell.rs:6946-6959`）、窗口位置记忆、`foreign parent`、系统菜单与托盘、平台级拖出文件、`promised files`、全局窗口快捷键。
  - `embedded` **明确保留（用户 17:57 补充硬需求）**：**平台剪贴板文件协议**（不得随 `desktop-host` 关闭！）。
  - `embedded` 保留：文件列表与目录导航、图片 GPU 渲染、视频预览与播放控制、文本/缩略图/滚动/筛选/键盘交互、组件内部拖放（保留 `0046`/`0050` 语义）、**平台剪贴板文件协议**、NSH 宿主事件转发。

### 推荐四层结构（避免 Cargo feature additive 叠加）

- `skwir-core`：保持零 GPUI 依赖。
- `skwir-ui`：仅保留文件列表、图片、视频、文本、基础交互与**平台剪贴板文件协议**适配接口。
- `skwir-desktop`：薄壳，承载 `standalone` 的窗口、标题栏、菜单、休眠抑制（`App::prevent_idle_sleep`）等宿主能力。
- `skwir-nsh`：薄壳，承载 `NativeComponent`、宿主事件与 `embedded` 生命周期（基于现有 `mount_embedded_shell`）。

### 补丁分组清单

- **macOS standalone 可保留/移植（先做 API 对照，`gpui-fast` 已有等价能力时不照抄补丁文本）**：
  `0006 0008 0013 0017 0019 0020 0022 0035 0037 0040 0042 0048 0052 0053 0055 0056 0057 0058 0059 0060 0061 0062 0063 0064 0069 0071 0072 0073 0075 0077 0078 0079 0080 0081 0082 0084 0086 0087 0088 0090 0116 0117`
- **embedded 最小交互集合**：
  `0010 0011 0030 0031 0032 0038 0041 0046 0050 0063 0073 0075 0077 0080 0081 0082 0088 0108`
  （外加：**保留平台剪贴板文件协议**对应 macOS 补丁/适配）
- **macOS standalone 可选（embedded 不需要）**：
  `0023 0026 0044 0065 0066 0067 0068 0083 0089 0095 0100 0101 0103 0105 0106 0107`
  （`idle prevention` 对接 `App::prevent_idle_sleep`）
- **macOS profile 直接排除（Linux 专属，排除项中涉及平台剪贴板文件协议者须单列核查保留！）**：
  `0001 0024 0025 0029 0039 0051 0054 0076 0085 0091 0092 0094 0104 0109 0112 0113 0114 0115 0118 0119`
  *(执行时须逐个核对上述补丁中与 macOS 平台剪贴板文件协议相关的条目，按用户要求保留 macOS 文件剪贴板协议能力，仅排除 Wayland/X11/Linux 字体/Vulkan 专属路径。)*
- **3D 整组排除**：
  `0033`（连同模型插件、Mesh 预览、Inspector 工具与 `turns_models`）

## Acceptance Criteria

- [ ] #1 完成 `gpui-fast 0.1.25` 依赖接入与 API 映射表（覆盖 `paint_mesh`、`ForeignParent`、`set_idle_inhibited` → `App::prevent_idle_sleep` 及补丁逐项处置，特别标注**平台剪贴板文件协议**保留项）。
- [ ] #2 拆出并编译通过 `models-3d` 与 `desktop-host` 独立开关 / 薄壳边界（`skwir-core` 零 GPUI；`skwir-ui` 与 `skwir-nsh` 不启用 3D 与桌面窗口装饰/托盘/菜单/`foreign parent`；`shell.rs:6946-6959` 完成隔离）。
- [ ] #3 **平台剪贴板文件协议**在 macOS `standalone` 与 `embedded` 均可用，并附对应单测/契约测试。
- [ ] #4 macOS `standalone` 与 `embedded` 均通过 `cargo check` / 目标单测（无 `paint_mesh` 编译报错、无 3D/Wayland/X11/Vulkan 泄漏）。
- [ ] #5 提供 NSH 宿主嵌入 Skwir 的真实 macOS 运行/截图与基础交互回归证据（列表、图片、视频预览、组件内拖放、文件剪贴板协议复制/粘贴）。
- [ ] #6 所有改动遵守 `AGENTS.md`（先子后主、不改未授权 `vendor/` 内容、单文件 `<=1000` 行、无 AI 署名）。

## Execution Plan (待 Neon 恢复后派发)

1. 等 `2026-12-30T20:57:11+08:00` 5h 额度重置并经 `gemini-web-cli --compact quotas --scope quota` 核实 `current_5h >= 20% && weekly >= 10% && use_overage_ai_credits == false`。
2. 先派 1 路 **`Neon`**：核对 `0001..0119` 中与平台剪贴板文件协议相关的具体补丁及 `gpui-fast 0.1.25` 确切 crate 源/API，产出迁移设计稿（`nsh/migration/handoffs/`）。
3. 再分波派发 **`Neon`**：完成 `models-3d` 条件裁剪、`shell.rs:6946-6959` 隔离、四层薄壳拆分、平台剪贴板文件协议保留与 `gpui-fast 0.1.25` 编译打通。
4. 实测 macOS `standalone` + `embedded` 编译、单测与真实截图回归后按内聚类别提交。
