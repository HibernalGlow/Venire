# V29-R207-HEL-BACKLOG-AC-AUDIT 回执

- **日期**: 2026-12-30 | **性质**: 纯只读 AC 与实测证据核对（未改 Backlog、未改源码、未提交、未碰 `vendor/`、`done_queue.jsonl`、热点文件）
- **核对范围**: `nsh-2`, `nsh-8`, `nsh-11`, `nsh-40`, `nsh-66`, `nsh-67`, `nsh-68` × `nsh/migration/handoffs/20261230-r2*.md`（含 `r103`）× `compare/*_4panel.png`

## 逐项核对表

| ID | 当前状态 | AC | 判定 | 最新实证与精确缺口 |
| --- | --- | --- | --- | --- |
| `nsh-2` | In Progress | 2/3 `[x]` | **仍缺实证 / 需豁免** | `rail_dark` 97.53% / `sage_dark` 96.32% / `left_rail` 97.05% / `light_iso` 95.37% 达标；但 `dark_iso` **94.32%**（差 0.68pp，旧基线双描边未重采，r205）。`RealBubblesPopover.tsx` 已清 `id=` 改 `testID=`，但 XPC 阻断未产出 `real_bubbles_popover_light.png` 与 4-Panel。缺口：重采 `de9ee5c9` 后 Flutter 基线并复跑 4-Panel，或 coordinator 豁免 0.68pp。 |
| `nsh-8` | Done | 历史已过 | **仍缺实证（新 shim）** | 原 `Done` 依赖 2026-12-27 历史基线 `ptilo_real_topbar_recommend_4panel.png`；但最新 `r205_hel-shim-topbar-nsh8.md` 的零依赖 `RealTopBarShim.test.tsx` 为 `CODE_READY / XPC_BLOCKED`，未产出 `real_topbar_shim_{dark,light}.png` 与 3 组新 4-Panel。缺口：宿主机复跑出图并刷新 4-Panel。 |
| `nsh-11` | Done | 3/3 `[x]` | **可晋级 VERIFIED**（已 Done） | `de9ee5c9` 已拆 `clipShape`（单层 `0.35` 边框 RGB 差归零），热区 `24×24` / `pb-[6px]` 已对齐，4-Panel 已刷新（`isolated_light` 95.55%、`isolated_dark` 94.45%、主轨 96.3%–97.5%）。备注：`VenireSurfaceCard` 双描边需另开卡；R29 单测受宿主 `os error 17` 阻塞待复跑。 |
| `nsh-40` | In Progress | 3/3 `[x]` | **可晋级 VERIFIED**（附豁免备注） | R1→R14→R20 覆盖 518 文件，内联 `<svg>` 57→0、JSX `numberOfLines` 8→0、手写 `style.numberOfLines` 106→0、`#6B8E42` 0，R20 `nsh check --offline` `exit 0`。豁免备注：3 个 `.gen.tsx` 生成文件仍含 `style.numberOfLines`，归后续 codegen。 |
| `nsh-66` | In Progress | 2/3 `[x]` | **仍缺实证 / 需豁免** | 23/23 字段对账与 `~/.freya/` 读写已通，`nsh check --offline` `exit 0`。但 `nsh test --offline` 受 `/Volumes/BOX` `._*` 竞态阻塞；`r207_hel-parity-p0-masonry.md` 实测 `masonry_desktop_4panel.png` MAE 85.73 / Match **10.9%**、`masonry_mobile_4panel.png` MAE 80.06 / Match **14.0%**（非同构基线）。缺口：复跑 `FreyaWaterfallDefaults.test.tsx`，采集同构双端 4-Panel 或豁免口径。 |
| `nsh-67` | To Do | 0/3 `[x]` | **仍缺实证**（状态滞后） | `r205_hel-parity-detail-light.md` 实测 `detail_docked_light_4panel.png` MAE 27.50 / Match **61.2%**、`detail_center_light_4panel.png` MAE 49.89 / Match **51.2%**；`r207_hel-detail-center-mae.md` 已修 `scrim` 与双层阴影但沙箱阻断重截。缺口：先推进 `In Progress`；宿主机重跑 `DetailShellRealParity.test.tsx` 刷新 4-Panel 并核验互动闭环。 |
| `nsh-68` | To Do | 2/3 `[x]` | **仍缺实证** | AC #1/#2 静态对齐与单测代码就绪（含 `r103` `PtiloTagArticleMotion.ts` 与 `Nsh68MotionTokensGuard.test.ts`），但 AC #3 `nsh check --offline`、单测复跑及 keyframe filmstrip 均受沙箱/IPC/磁盘阻断。缺口：先推进 `In Progress`；宿主机跑通 check/unit 并采集 filmstrip。 |

## 汇总统计
- **可晋级 VERIFIED**: 2 项（`nsh-11` 已 `Done`、`nsh-40` 可直接晋级并附 `.gen.tsx` 豁免备注）
- **仍缺实证 / 需豁免**: 5 项（`nsh-2`、`nsh-8` 新 shim、`nsh-66`、`nsh-67`、`nsh-68`）
- **合规核验**: 未执行 `cargo`、未改 `nsh/workbench/target` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl` / Backlog / 源码。
