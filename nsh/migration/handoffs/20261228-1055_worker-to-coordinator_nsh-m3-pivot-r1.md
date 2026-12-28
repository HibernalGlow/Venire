---
id: 20261228-1055_worker-to-coordinator_nsh-m3-pivot-r1
from: worker
to: coordinator
task: NSH-m3-pivot
type: handoff
status: open
created: 2026-12-28 10:55
---

## 摘要

按用户明确授权，已完成 NSH UI 架构向 **`nsh-m3`**（Vanilla Material 3 Expressive 设计系统）的方向切换文档落盘，并向 EgoLite space `4` / `p1` 中 **3 个空闲会话**真实送达改向通知（`markerInDom=true`, `running=true`, `guard.py confirm`）；其余 **5 个在途运行中会话**按规程未强停、未丢改动，已登记为 `pending_pivot_in_flight`，将在 300s 自动唤醒巡检时补发。未修改 `vendor/`、`flutter/`、生成文件或提交。

## `nsh-m3` 版本与兼容性实测证据

- 本仓 NSH 运行时：`nsh 0.11.1 (9b9260c)`。
- **`crates.io` API + `docs.rs` 实测（2026-12-28T02:54Z）**：
  - `https://crates.io/api/v1/crates/nsh-m3` 返回 `max_version: "0.3.3"`，`repository: "https://github.com/H2Sxxa/nsh-m3"`：
    - `0.3.3`（`2026-12-28T02:21:02.930348Z`，`yanked: false`，`https://docs.rs/crate/nsh-m3/0.3.3` 返回 **`HTTP/2 200`**）：依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`（与本仓 `0.11.1` 精确匹配）。
    - `0.3.2`（`2026-12-27T14:55:12.911512Z`）、`0.3.1`（`2026-12-27T01:33:45.4Z`）亦存在。
    - `0.3.0`（`2026-12-24T00:54:43.699021Z`，`yanked: false`）：依赖 `nsh-core ^0.11`、`nsh-base ^0.11`、`material-colors ^0.5`、`md-icons ^0.4`。
  - **结论**：`0.3.3` 在 `crates.io` 与 `docs.rs` 上均真实存在且未撤回（同时 `0.3.0` 亦可作为回退对比基线）；本轮未私自写入 `nsh.json`/`Cargo.toml`，正式合入前须由集成步运行 `nsh add nsh-m3` 并验证锁文件与 API 兼容。
- `nsh-m3` README 确认能力：`#[native_module("nsh-m3")]`（支持 TSX + Rust）、Dynamic Color / `ThemeProvider` / `M3` / `ThemeReveal`、30 级 M3E Typography、6 组 Spatial/Effects Spring Motion（遵循 `reduceMotion`）、35 Morphing Shapes + `<LoadingIndicator>`、原生手势物理与 Material Symbols（`outlined`/`rounded`/`sharp`）。

## Gemini 网页会话通知状态（`Venire NSH 双会话调度` / `id=4` / `p1`）

| 会话 | Gemini 网页 ID | Marker | 投递状态 |
| --- | --- | --- | --- |
| **NSH-33** Connected Group | `0928f34f06a0c1cd` | `V28-NSHM3-PIVOT-R1` | **已送达**（`markerInDom=true`, `running=true`, `confirm`） |
| **NSH-34** 顶部自定义区域 | `e26035e398e5406b` | `V28-NSHM3-PIVOT-R1-NSH34` | **已送达**（`markerInDom=true`, `running=true`, `confirm`） |
| **Discover** 发现页 | `b27740ab56252ce3` | `V28-NSHM3-PIVOT-R1-DISCOVER` | **已送达**（`markerInDom=true`, `running=true`, `confirm`） |
| **Settings** R3 | `79937a9098c35341` | 待补发 | `pending_pivot_in_flight`（原回合 `running=true`，未强停） |
| **Me** R2 | `990140fcf881f759` | 待补发 | `pending_pivot_in_flight`（原回合 `running=true`，未强停） |
| **Library** R2 | `cfeb93533861581a` | 待补发 | `pending_pivot_in_flight`（原回合 `running=true`，未强停） |
| **Following** R2 | `781a7f2d5b9ac7c3` | 待补发 | `pending_pivot_in_flight`（原回合 `running=true`，未强停） |
| **Recommend** R2 | `8ffa874f0535e1b4` | 待补发 | `pending_pivot_in_flight`（原回合 `running=true`，未强停） |

> 说明：`guard.py` 强制全局 marker 唯一，故第 1 条使用 `V28-NSHM3-PIVOT-R1`，第 2/3 条分别追加 `-NSH34` / `-DISCOVER` 后缀；`events.jsonl` 当前 **88 条（44 reserve / 44 confirm，0 pending）**。

## 已更新指引与 canonical 任务卡

- `AGENTS.md`（新增 **NSH UI 设计系统基线（`nsh-m3`）** 规则）
- `nsh/README.md`（更新第 3–5 条设计系统与版本基线，去除旧 `nsh-ui 0.2.x` 与旧 `openspec/` 指针）
- 6 张 canonical backlog 卡（均只追加 `## nsh-m3 设计系统改向约束（2026-12-28）`，保留原owner/内容）：
  - `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`
  - `backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`
  - `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`
  - `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
  - `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`
  - `backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`

## 未完成项

- [ ] 待 5 个 `pending_pivot_in_flight` 会话（`SETTINGS-R3` / `ME-R2` / `LIBRARY-R2` / `FOLLOWING-R2` / `RECOMMEND-R2`）空闲后，在自动巡检回合中逐个补发 `nsh-m3` 改向消息（使用唯一 marker）。
- [ ] 由集成步骤执行 `nsh add nsh-m3` 并锁定兼容版本（实测 `0.3.3` 或 `0.3.0`）、验证编译与 `ThemeProvider` 双主题映射。
- [ ] 后续各会话回报 `nsh-m3` 可替换/包裹/保留矩阵及精确 API 差异。
