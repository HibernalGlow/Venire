---
id: 20261229-r80_hel-nsh51-settings-spec
from: hel-r80
to: coordinator
task: NSH-51
type: handoff
status: open
created: 2026-12-29 07:10
---

## 摘要

承接 `20261229-r73_hel-nsh51-settings.md`（并对照前序草案 `20261228-r49_nsh51-settings-schema-draft.md`、`20261228-r56_nsh51-setting-schema.md` 及 `docs/adr/0029-composable-settings-widgets-and-activity.md`），完成 `NSH-51` 剩余缺口复核。**结论：自 r73 以来 `core/` 下仍无任何 `SettingDefinition` / `venire_undo` / `WidgetBoard` / `settings_activity` 实现，`NSH-44` 与 `NSH-51` 均仍为 `To Do`；本文拆出 3 个边界清晰、可直接派发的最小切片（Slice A/B 可立即独立推进，Slice C 待 Slice B + `NSH-44` 闭环后执行）。** 本轮未改源码、未碰共享热点与 `vendor/`、未 `git commit`、未写 `done_queue.jsonl`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`backlog/tasks/nsh-51*.md`、`backlog/tasks/nsh-44*.md`、`docs/adr/0029-composable-settings-widgets-and-activity.md` 及前序 handoff `r49` / `r56` / `r73`。
- 4-Panel Parity：N/A（本轮为只读缺口核对与切片规约，无 UI 改动）。
- Motion Keyframe Filmstrip：N/A。
- 约束核查：
  - `nsh/workbench/App.tsx` = **437 行**（满足 `<= 600` 行）。
  - 未修改源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - 额度与模型策略：当前 5h Neon 额度 0%（00:57 重置），本任务使用 Helium（`--neon-limited`）。
- 命令、退出码与关键输出：
  - `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Auth: signed in`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`；本任务仅做只读审计与文档写入，未触发宿主 `~/.nsh` 运行门禁，后续切片执行前需宿主确认 IPC 端口与 `~/.nsh` 权限）。
  - `wc -l` → exit `0`：
    - `nsh/workbench/App.tsx`: **437**
    - `nsh/workbench/pages/PtiloSettingsPage.tsx`: **394**
    - `nsh/workbench/pages/ptilo_settings_page_shared.tsx`: **165**
    - `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`: **620**
    - `nsh/packages/venire-ui/src/components/settings/settings_dynamic_stage_contract.ts`: **433**
  - `grep -rnE "SettingDefinition|venire_undo|VenireSettingEntry|widget_board|WidgetBoard|settings_activity" core/` → **0 命中**（`NO_MATCHES_IN_CORE`）。
  - `grep -nE` 核对 `nsh/workbench/src/ptilo/catalog.gen.ts` → exit `0`：
    - `L270`: `quick_review.undo`
    - `L287`: `reactions.undo`
    - `L344-345`: `settings.activity.record` / `settings.activity.top`
    - `L346-349`: `settings.export` / `settings.get` / `settings.import` / `settings.set`
    - `L403-404`: `sync.widget_boards.export` / `sync.widget_boards.import`
    - `L501`: `workspace.resolve_widget_board`

## 一、剩余缺口核对表（自 r73 至 r80 无新增实现）

| 维度 | 现状（已核实） | 剩余缺口 | 是否被 `NSH-44` 阻塞 |
| :--- | :--- | :--- | :--- |
| **设置 Schema（`SettingDefinition`）** | 已有 `r49` Rust 草案 + `r56` 五域 JSON Schema（`cards` 85 / `appearance` 19 / `sync` 26+21 / `quickReview` 9+2 / `localRanking` 13），`core/` 为 0 | 未固化为独立 Rust crate，缺少 `serde` 往返、值钳制（`min`/`max`/`step`）与敏感键过滤单测；设置页 73 个唯一字面量 key（152 处调用）仍与 `settings_dynamic_stage_contract.ts` 双写 | 建 crate **不阻塞**；接入 NSH 同进程 Crux 运行时**阻塞** |
| **设置搜索索引** | `PtiloSettingsPage.tsx` 仍用 TSX `filter + toLowerCase()` 匹配分区元数据 | 未落地 Rust 侧多词分词 + 分级打分索引（精选 82–120 / 二级 76–108 / 一级 72–115 / 字段 48–88，上限 `max_field_hits=30`） | 建纯计算模块 **不阻塞** |
| **设置活动统计** | `vendor/ptilo` `ptilo-engine` 与 `catalog.gen.ts`（L344-345）已具备 `settings.activity.record/top` | NSH 设置页与 `freyaSharedStore*` 均 0 调用；未落地 `settings:recent` / `settings:frequent` 接入 | **不阻塞**（复用现有 RPC） |
| **撤销 / 重做（`venire_undo`）** | `core/` 为 0；`catalog.gen.ts` 仅有局部 `quick_review.undo` (L270) 与 `reactions.undo` (L287) | 缺少按 `workspace_id` 隔离的轻量 `UndoHistoryState`（容量 50，仅存逆操作元数据，禁存 Widget/瞬态 UI）及防污染 `ptilo_settings_activity` 标记 | **阻塞**（依赖 `NSH-44` 事件分发闭环） |
| **小组件看板模型** | `catalog.gen.ts` 已有 `sync.widget_boards.*` (L403-404) 与 `workspace.resolve_widget_board` (L501) | `core/` 缺少统一 `WidgetBoardsDocument` / `WidgetPlacement`（`presentation: widget \| native` + `extra` 无损透传）；设置页缺「固定到…」入口与子页面顶部看板编辑 | 建模型 **不阻塞**；跨端运行时接线**阻塞** |
| **Flutter 兼容映射** | 已有 `r49` 字段对照表 | 尚未在 `venire_settings_kit` 验证 `VenireSettingEntry.fromDefinition(...)` 兼容工厂（不破坏旧构造函数与 golden） | 依赖 Slice B 的 DTO 固化 |

## 二、可直接派发的 3 个最小切片

### Slice A：`NSH-51-A` — 设置页 Key 单源收敛 + 活动统计旁路接线（TS 层，零 Rust/Crux 依赖）

- **目标**：消除 `ptilo_settings_page_visuals.tsx` 与 `settings_dynamic_stage_contract.ts` 的双写，为后续切到 Rust `SettingDefinition` 降低 diff 面积，并接入既有 `settings.activity.record` RPC。
- **可改文件范围**（严格不碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）：
  - `nsh/packages/venire-ui/src/components/settings/settings_key_registry.ts`（新建，集中托管 73 个字面量键、默认值与数值钳制范围，保持单文件 `<= 500` 行）
  - `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`（仅将硬编码字面量 key 改为引用注册表常量）
  - `nsh/packages/venire-ui/src/components/settings/settings_key_registry.test.ts`（单测：键唯一性、数值钳制、敏感键 `__*`/`token`/`password`/`secret`/`cookie` 过滤）
- **验收标准**：
  1. `ptilo_settings_page_visuals.tsx` 不再新增/保留未注册的裸设置键字面量；
  2. 设置修改仅在值实际变更且非敏感键时可选触发 `settings.activity.record`（`settings.import` 不触发）；
  3. 测试通过且 `App.tsx` 行数仍为 437（`<= 600`）。
- **前置依赖**：无（可立即与 `NSH-44` 并行）。

### Slice B：`NSH-51-B` — `core/venire_settings_core` 纯 Rust 零 UI 最小原型（承接 `r49` + `r56`）

- **目标**：在 `core/` 下新建零 UI 依赖（零 TSX / Flutter Widget / FRB / NSH）的独立 Rust crate，一次性固化 `NSH-51` AC #1/#2 的核心数据契约与单测。
- **可改文件范围**：
  - `core/venire_settings_core/Cargo.toml`（仅依赖 `serde`、`serde_json`、`thiserror`）
  - `core/venire_settings_core/schemas/setting-definition.v1.json`（固化 `r56` Draft 2020-12 Schema）
  - `core/venire_settings_core/src/{lib.rs,schema.rs,search.rs,widget_board.rs}`
    - `schema.rs`：`SettingDefinition`、`SettingValueConstraints`、钳制校验与 `extra: BTreeMap<String, Value>` 透传；
    - `search.rs`：`SettingSearchEngine`（多词分词 + 分级打分 + `max_field_hits=30`）；
    - `widget_board.rs`：`WidgetBoardsDocument` / `WidgetPlacement`（`camelCase`、`presentation` 默认 `widget`、保留未知 `boardId` 与 `extra`）。
- **验收标准**：
  1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire_settings_core` 全部通过（含 serde 往返、`extra` 无损透传、数值钳制、敏感键跳过、搜索打分排序）；
  2. `grep` 确认 crate 内零 TSX / Widget / FRB / NSH 引用；
  3. 不改动 `core/venire_state_core`、`vendor/` 或任何共享热点文件。
- **前置依赖**：无（纯 Rust 独立 crate，不依赖 `NSH-44` 运行时接线）。
- **派发前小核对**：`r56` 已标注需二次核对 `ptiloCompleteBatchAdvancesKey` 的底层字符串字面量及部分 `choice` 枚举完整成员。

### Slice C：`NSH-51-C` — `venire_undo` 轻量命令历史原型 + Flutter 兼容工厂

- **目标**：为跨模块可持久化动作（`settings` 批次修改、`widget_board` 增删移）提供 Rust `UndoHistoryState` 最小原型，并补齐老版 Flutter `VenireSettingEntry.fromDefinition(...)` 兼容映射。
- **可改文件范围**：
  - `core/venire_settings_core/src/undo.rs`（`UndoHistoryState`，按 `workspace_id` 隔离，默认 `capacity = 50`，只存逆操作元数据与前后值快照；执行 Undo/Redo 必须带 `kind: "undo"` 标记以防污染 `ptilo_settings_activity`）
  - 独立提交（待 Slice B 合并后）：`flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart` 新增 `VenireSettingEntry.fromDefinition(...)` 工厂，**完整保留既有 `const VenireSettingEntry(...)` 构造函数与全部 golden**。
- **验收标准**：
  1. 明确排除未提交输入、拖拽预览、hover 等视觉瞬态（不进 Rust）；
  2. 单测覆盖容量上限淘汰、重做栈清空、按 `workspace_id` 隔离、`kind: "undo"` 防活动统计污染；
  3. Flutter 既有构造函数与 golden 无回归。
- **前置依赖**：`Slice B` + `NSH-44`（Crux 运行时事件分发闭环后再接线到 NSH 页面）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **优先派发 Slice A 与 Slice B**（两者互不冲突且均不被 `NSH-44` 阻塞，可在 Neon 恢复前继续用 Helium 并行推进）。
- [ ] **Slice C 保持门禁等待**，待 `NSH-44` 与 `Slice B` 闭环后再启动接线。
- [ ] 宿主环境备注：当前 `zeron status` 显示 `Engine: running (pid 695)` 但 `IPC: not listening on 127.0.0.1:27654`；后续切片若需跑 NSH 实机截图或 `~/.nsh` 门禁，请宿主先确认 IPC 监听状态与沙箱权限。
