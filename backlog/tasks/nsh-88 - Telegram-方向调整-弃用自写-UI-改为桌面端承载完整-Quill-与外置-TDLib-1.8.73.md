---
id: NSH-88
title: '[Telegram 方向调整] 弃用自写 UI，桌面端承载完整 Quill 并外置共享 TDLib 1.8.73（移动端完全不编译）'
status: To Do
assignee: []
created_date: '2026-12-30T02:36:00Z'
labels:
  - nsh
  - telegram
  - quill
  - tdlib
  - desktop-only
  - architecture
  - p1
milestone: m-2
dependencies: []
supersedes:
  - NSH-28
references:
  - https://github.com/shinycake/quill
  - nsh/workbench/nsh.json
  - nsh/workbench/ext/venire-skwir-native/src/lib.rs
  - nsh/packages/venire-ui/src/components/telegram/
priority: high
ordinal: 88000
workflow_history:
  - at: '2026-12-30T02:36:00Z'
    status: To Do
    note: 用户明确调整 Telegram 方向：弃用自写 UI，仅桌面端承载完整 Quill（保留其 GPUI 前端与 Rust 后端），外置 TDLib 1.8.73（QUILL_TDJSON_PATH），移动端完全不编译以释放空间。
  - at: '2026-12-30T11:16:00Z'
    status: To Do
    note: 用户拍板两项决策：(1) 因需与 Venire Reader/详情页联动，fork shinycake/quill 为独立仓库 HibernalGlow/quill（venire 分支），不放入 Venire/vendor/ 或 vendor/ptilo/vendor/；(2) TDLib 1.8.73 存放于 ~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib，不打入安装包，由宿主显式注入 QUILL_TDJSON_PATH。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户明确拍板调整 Venire NSH 的 Telegram 集成方向，**取代 `NSH-28` 的自写 Telegram UI 路线**：

- **保留完整 Quill**：不拆 `quill-ui` / `telegram-core`，不重写业务逻辑，原样保留 [shinycake/quill](https://github.com/shinycake/quill) 的 **GPUI 前端**与 **Rust 后端**。
- **外置复用 TDLib（锁定 `1.8.73`）**：直接利用 Quill 已有环境变量 **`QUILL_TDJSON_PATH=/path/to/libtdjson.dylib`** 加载外部动态库，不重复打包 TDLib（注意 Quill 不会自动搜索 Homebrew 目录，须由 NSH/Venire 宿主显式传入路径）。
  - **方案 A（独立安装 / 最省体积）**：`Shared Runtime/libtdjson.dylib`，NSH.app 内不带 TDLib。
  - **方案 B（随 NSH 分发一次 / 正式发布）**：`NSH.app/Contents/Frameworks/libtdjson.dylib`，用户无需另装，仍只打包一份。
- **仅桌面端启用，移动端零编译**：Telegram 仅桌面端使用，参照 `venire-skwir-native` 的条件链接 / `targets` / Cargo features 隔离方式，在 Android / iOS 构建中**完全排除** Quill 与 TDLib，彻底释放空间与编译开销。
- **独立数据与自有凭据**：Telegram 数据目录独立隔离；使用 Venire/NSH 自己注册的 Telegram **API ID / Hash**，**禁止复用 Quill 官方发行版凭据**（见 Quill `docs/credentials.md`）。
- **媒体联动 Venire Reader 与图片详情页（2026-12-30 新增硬需求）**：保留 Quill 完整聊天 UI 的前提下，通过**最小出站事件桥**（Mode 2 用轻量本地 IPC / Unix socket / JSON-RPC 或 URI scheme；Mode 1 用宿主回调）与 Venire/NSH 联动：
  1. **点击媒体进入 Venire Reader**：Quill 内点击图片/图集消息时发出 `open_in_reader` 载荷（`sourceKind: "telegram"`, `chatId`, `messageId`, `albumId?`, `initialIndex`, 已下载本地路径或按需拉取标识），直接复用 `Rossi`/NSH Reader（参考 `NSH-62`/`NSH-63`/`NSH-86` 的统一入口契约）。
  2. **消息打开为图片详情页（对齐原版 Ptilo）**：后续支持将 Telegram 消息/媒体组以 `open_image_detail` 载荷映射为 Venire 详情页模型（发送者/频道、文案/正文、标签/实体、图集页数、时间、保存/收藏/下载动作），在 NSH 详情页打开，无需重写聊天前端。
  3. **选型影响**：Mode 2（独立进程 + 轻量出站 IPC）仍可实现且改动最小（唤起 Venire Reader / 详情页窗口）；若后续要求**单窗口内无缝切换**，在核实 `shinycake/quill` 的 GPUI 版本后重新评估 Mode 1。

### 承载模式待调研定型
1. **模式 1（进程内/窗口内嵌入）**：仅拆分 Quill 应用启动入口（`main` / GPUI `App` / `Window` / 焦点 / 菜单 / 托盘 / 快捷键）与聊天界面入口，使其既可独立运行、也可作为 NSH 桌面端页面承载。
2. **模式 2（独立进程拉起 / 最小侵入备选）**：NSH 直接拉起完整 Quill 进程并透传 `QUILL_TDJSON_PATH` 与独立数据目录，保留独立窗口，零侵入同步上游。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 完成现有自写 Telegram UI 资产盘点与退役清单（`nsh/packages/venire-ui/src/components/telegram/`、`TelegramShowcase*` 及工作台引用），标记冻结，不再投入新增自写 UI 开发。
- [ ] #2 完成 Quill（`shinycake/quill`）调研评估：确认 GPUI 版本兼容、入口拆分 vs 独立进程拉起工作量、上游同步成本与 `QUILL_TDJSON_PATH` / TDLib `1.8.73` ABI 边界。
- [ ] #3 输出桌面端独占条件链接方案（参考 `venire-skwir-native`），确保 Android / iOS 目标**零编译、零链接、零打包** Quill 与 TDLib。
- [ ] #4 明确 TDLib `1.8.73` 分发决策（方案 A 外部共享运行时 vs 方案 B `Frameworks/libtdjson.dylib` 内置一份），并验证宿主显式传入 `QUILL_TDJSON_PATH`（不依赖 Homebrew 自动搜索）。
- [ ] #5 明确独立 Telegram 数据目录路径与 Venire/NSH 自有 API ID / Hash 注入机制，确认未复用 Quill 官方发行版凭据。
- [ ] #6 待调研定型后，再拆分后续实施子卡并执行真实桌面端构建、启动与移动端排除验证（未验证前保持 `To Do` / `PARTIAL`）。
- [ ] #7 定义并验证 Quill → Venire 的最小出站联动契约（`open_in_reader` 直进 NSH/Rossi Reader，`open_image_detail` 映射为原版 Ptilo 风格图片详情页；涵盖本地文件路径/按需拉取、图集索引、`chatId`/`messageId`/文案/发送者元信息及 Mode 2 IPC 方案 vs Mode 1 回调方案），保证 Quill 上游补丁最小化。
<!-- AC:END -->

## Constraints

- 严格遵守 `AGENTS.md`：`App.tsx <= 600` 行，不把 Quill/Telegram 业务状态写入 `App.tsx` 或 TSX；纯 `core/*` 保持零 NSH、零 FRB 依赖。
- 不得把 Telegram/Quill/TDLib 引入移动端构建图；不得删除现有 `NSH-28` 历史证据文件，先冻结再按退役清单分步清理。
- 涉及上游 Quill 改造时优先采用最小入口适配/独立 fork 分支，便于持续同步上游。
