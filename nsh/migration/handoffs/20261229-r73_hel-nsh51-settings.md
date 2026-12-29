---
id: 20261229-r73_hel-nsh51-settings
from: hel-r73
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2026-12-29 03:54
---

## 摘要

以只读方式完成 `backlog/tasks/nsh-51 - 通用设置-Schema-索引-撤销重做与小组件看板-Rust-化.md` 与拆分后 `PtiloSettingsPage.tsx`（394 行）及 `ptilo_settings_page_*.tsx`（共 1,179 行）的逐项对比审计。**结论：NSH-51 前置依赖 `NSH-44` 仍为 `To Do`，核心 Rust 抽象（`SettingDefinition`、`venire_undo`、统一设置搜索索引）在 `core/` 与当前设置页均未落地；仅存在外围契约桩（`catalog.gen.ts` RPC、`settings_dynamic_stage_contract.ts` 纯 TS 注册表）与可复用 UI 壳。** 本任务为只读审计，未修改源码、未 `git commit`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`docs/adr/0029-composable-settings-widgets-and-activity.md`、`backlog/tasks/nsh-51` 与前置依赖 `backlog/tasks/nsh-44`（均 `To Do`）。
- 4-Panel Parity：N/A（本轮为只读架构审计，无 UI 改动）。
- Motion Keyframe Filmstrip：N/A。
- 约束核查：
  - `nsh/workbench/App.tsx` = **437 行**（满足 `<= 600` 行）。
  - 未触碰 `vendor/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 命令、退出码与结果：
  - `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）。
  - `wc -l nsh/workbench/pages/PtiloSettingsPage.tsx nsh/workbench/pages/ptilo_settings_page_*.tsx` → exit `0`：
    - `PtiloSettingsPage.tsx`: **394**
    - `ptilo_settings_page_shared.tsx`: **165**
    - `ptilo_settings_page_visuals.tsx`: **620**
    - 合计: **1179**
  - `git status --short && wc -l nsh/workbench/App.tsx` → exit `0`（`App.tsx`: **437**）。
  - `grep` 符号/键名统计（均 exit `0`）：
    - `core/` 下 `SettingDefinition|venire_undo|VenireSettingEntry|widget_board|WidgetBoard|settings_activity` → **0 命中**。
    - 3 个设置页文件中 `store.(string|bool|number)Value|writeSetting|toggleBool|stepNumber|setSettingValue|setLanguagePreference` → **152 处**。
    - 3 个设置页文件中直接字面量 store key → **73 个唯一键**（`appearance`: 8，`cards`: 22，`download`: 18，`media`: 7，`navigation`: 10，`network`: 6，`performance`: 1，`settings`: 1；另通过常量引用 `settings.layoutViewMode`）。
    - 3 个设置页文件与 `freyaSharedStore*.ts` 中 `undo|redo|widgetBoard|widget_board|pinTo|recent|frequent|activity` → **0 命中**。
    - `nsh/workbench/src/ptilo/catalog.gen.ts` 已存在 RPC 契约桩：`settings.activity.record` (L344)、`settings.activity.top` (L345)、`settings.export/get/import/set` (L346-349)、`sync.widget_boards.export/import` (L403-404)、`workspace.resolve_widget_board` (L501)、以及仅限局部域的 `quick_review.undo` (L270) 与 `reactions.undo` (L287)。

## 一、已完成项（仅 UI 拆分 / 外围契约桩）

1. **页面结构拆分（已完成，未越线）**：
   - `PtiloSettingsPage.tsx`（394 行）：仅保留外壳状态（`viewportWidth`/`selectedSection`/`searchQuery`/`mediaUrlInput`/`lastWriteError`）、`nsh-m3` 控件薄包装（`Pill`/`Chip`/`Stepper`/`Card`/`TwoColStage`）、Bento 首页 / 折叠 `NavigationRail` / 详情栏布局与 20 分区路由分发（7 个内联渲染 + 13 个委托 `PtiloSettingsDynamicStages{,Part2,Part3}.tsx`）。
   - `ptilo_settings_page_shared.tsx`（165 行）：集中存放 `PTILO_SETTINGS_SECTIONS`（20 个分区元数据）、`SECTION_BY_ID`、纯样式解析函数与 `SettingsSectionRenderCtx`。
   - `ptilo_settings_page_visuals.tsx`（620 行）：承载 `BentoCardVisual` 与 7 个内联分区渲染（`appearance`/`cards`/`network`/`download`/`fushiMedia`/`navigation`/`permissions`）。
2. **纯 TS 注册表与外围 RPC 契约（已存在，未接入统一 Rust Schema）**：
   - `nsh/packages/venire-ui/src/components/settings/settings_dynamic_stage_contract.ts` 已实现 20 分区动态舞台注册表与 `SETTINGS_STAGE_SHELL_STORE_KEYS` 默认值映射（纯 TS，零 UI 依赖）。
   - `nsh/packages/venire-ui/src/components/settings/ptilo_composable_setting_widgets.tsx` 已存在 `Tree__PtiloPageTopWidgetBoardState_build`（L221）。
   - `nsh/packages/venire-ui/src/components/settings/ptilo_settings_schema_model.tsx` 已从 Dart 迁入 UI 行组件外壳。
   - `nsh/workbench/src/ptilo/catalog.gen.ts` 已生成 `settings.activity.{record,top}`、`settings.{get,set,export,import}`、`sync.widget_boards.{export,import}`、`workspace.resolve_widget_board` 桩签名。

## 二、待 Rust 化清单（对照 NSH-51 AC #1 / #2）

| 模块 | 当前状态（实测） | 待办与缺口 | 建议落点 |
| --- | --- | --- | --- |
| 前置依赖 `NSH-44` | `backlog/tasks/nsh-44` 状态为 `To Do` | 嵌入式同进程 Crux `venire_state_core` 运行时尚未接入 NSH 设置页 | 先闭环 `NSH-44` 再推进 `NSH-51` |
| 设置定义与注册（`SettingDefinition`） | `core/` 0 命中；73 个唯一 key（含 `cards` 22、`download` 18、`navigation` 10 等）散落在 `ptilo_settings_page_visuals.tsx` 的硬编码调用中（152 处），与 `settings_dynamic_stage_contract.ts` 双写 | 抽离框架无关 `SettingDefinition { id, keys, default_value, constraints }`（不含 TSX/Widget 类型），保留旧 Flutter `VenireSettingEntry` 兼容映射；收敛 `clampInt` 等约束（如圆角 `0..28`、超时 `5..120`、并发 `1..8`） | `core/` 独立 crate 或 `venire_settings_core` + `venire-state-nshm` |
| 设置活动统计（`settings.activity.*`） | `catalog.gen.ts` 已有 `record`/`top` 契约，但 `PtiloSettingsPage*` 与 `freyaSharedStore*.ts` 均 0 调用 | 接入真实修改计数（排除 `__*`/敏感键、排除 `settings.import`/同步回放）与 `settings:recent`/`settings:frequent` 数据源 | 复用 `ptilo-engine` 既有表与 RPC，经 `freyaSharedStore` 写入旁路触发 |
| 设置搜索索引 | `PtiloSettingsPage.tsx:119-125` 在 TSX 中用 `filter` + `toLowerCase()` 匹配 `title`/`subtitle`/`id`/`keywords` | 统一为 Rust 侧多语言/关键词/拼音或条目级搜索索引（支持从设置项直达分区或钉到看板） | `core/` 设置索引模块，TSX 仅传 query |
| 跨模块撤销/重做（`venire_undo`） | `core/` 与设置页 0 命中；`catalog.gen.ts` 仅有局部 `quick_review.undo` 与 `reactions.undo` | 评估并产出 `venire_undo` 命令历史 Rust 原型与边界定义（哪些设置变更可撤销/合并防抖） | `core/venire_undo`（草案 + 最小原型） |
| 小组件看板模型 | 设置页无「固定到…」入口或看板编辑；`catalog.gen.ts` 已有 `sync.widget_boards.*`、`workspace.resolve_widget_board` | 统一 Rust 侧布局/位置/持久化与 `presentation` 扩展字段模型，NSH 仅保留渲染与拖拽 | 复用 `workspace.resolve_widget_board` 与 `core/` 模型 |
| 跨模块任务调度与内容身份 | 本审计范围内（设置页拆分文件）无相关实现 | 在 NSH-51 独立草案中明确统一任务注册/取消/恢复与 ID/来源关系接口 | 独立设计草案，与设置 UI 解耦 |

## 需要对方处理的事项 / 共享文件变更单

- [ ] **不建议在 `NSH-44` 完工前于当前保护窗口启动 NSH-51 代码改造**；待 `NSH-44` 闭环后，可按上表拆分为独立提交（AC #1 Rust 草案与最小原型 → AC #2 校验零 TSX/Widget 引用与 Flutter `VenireSettingEntry` 兼容映射）。
- [ ] **低风险衔接建议**：在后续清理 `ptilo_settings_page_visuals.tsx` 时，可优先将 73 个硬编码字面量 key 收敛至 `settings_dynamic_stage_contract.ts`（单源化），减少未来迁移至 Rust `SettingDefinition` 的机械 diff。
- [ ] 备注：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`（`Engine: running`），不影响本次只读文件审计；若后续需跑 NSH 实机/截图门禁，需宿主确认 IPC 端口监听状态。
