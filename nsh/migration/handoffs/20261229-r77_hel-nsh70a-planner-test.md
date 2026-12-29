# Handoff: V29-R77-HEL-NSH70A-PLANNER-TEST — `RossiTileCropPlanner` 独立单测

- **Task**: `NSH-70` (Track A / Wave 2 Pure-Function Unit Test, Helium Tier `--neon-limited`)
- **Dispatch ID**: `V29-R77-HEL-NSH70A-PLANNER-TEST`
- **Date**: `2026-12-29`
- **Status**: `UNIT_TESTED_PENDING_HOST_CHECK`（新增独立单测 `nsh/workbench/RossiTileCropPlanner.test.ts`，通过 Bun 垫片 7/7、193 条断言全绿，且既有 `r75` 单测 18/18、256 条断言全绿；只读现有源码，未改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `App.tsx`；未执行 `git commit`；因沙箱拦截 `/Users/glow/.nsh/bin/nsh`，待宿主复跑 `nsh test` / `nsh check --offline`，故不标 `VERIFIED`）
- **Predecessor**: `nsh/migration/handoffs/20261229-r75_neon-nsh70a-planner.md`

---

## 1. `r75` 实际产出确认

- **主模块路径**：`nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts`（`749` 行，零 NSH/DOM/FRB 依赖；暂未从 `nsh/packages/reader-kit/src/rossi/index.ts` 重导出，因此单测直接从相对路径导入）
- **既有单测**：`nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts`（`588` 行，基于 `bun:test`）
- **导出函数清单**：
  - 预算与层级：`getPlatformTierBudget`、`computeFullResLong`、`computeViewLong`、`computePageLong`、`computeSharperNeed`、`shouldRequestSharper`、`shouldAcceptSharperArrival`
  - 几何与视口裁剪：`computeFitRect`、`computeBaseRect`、`computeZoomedPlacement`、`computeDrawnLongPx`、`isEnlargedForNearest`、`wantsDetailCrop`、`computeVisiblePart`、`isCrispUpscaleEligible`、`selectCrispAlgorithm`
  - 调度状态机：`createTileCropSchedulerState`、`beginPageGeneration`、`scheduleViewportCropUpdate`、`completeFullResLoad`、`completeDetailCrop`
  - 防串色与合成规划：`computeAntiBleedPad`、`computeAntiBleedFrameLayout`、`computeThumbnailOverscanScale`、`computeRoomyScaleFactor`、`planRossiTileComposite`
- **关键常量**：`ROSSI_TILE_WHOLE_MAX_{DESKTOP,MOBILE}`、`ROSSI_TILE_EARLY_LONG_{DESKTOP,MOBILE}`、`ROSSI_TILE_FULL_RES_MAX_PIXELS_{DESKTOP,MOBILE}`、`ROSSI_TILE_SHARPER_HYSTERESIS_DIVISOR`、`ROSSI_TILE_DETAIL_TRIGGER_RATIO`、`ROSSI_TILE_NEAREST_FROM`、`ROSSI_TILE_ROOM_ENOUGH`、`ROSSI_TILE_THUMB_OVERSCAN_PX`、`ROSSI_TILE_CRISP_FROM`、`ROSSI_TILE_MIN_VIEW_LONG`、`ROSSI_TILE_ZOOM_{MIN,MAX}`

---

## 2. 本轮新增产出

| 文件 | 行数 | 导入规范 | 覆盖面 |
|---|---|---|---|
| `nsh/workbench/RossiTileCropPlanner.test.ts` | `451` | `import { expect, test } from "nsh/test"`（对齐 `nsh/workbench/` 现有测试规范） | 7 个独立测试块、193 条 `expect()` 断言，覆盖：视口裁剪（`contain/cover/stretch/actual`、4×/40× 缩放、Retina 2×、`upscale=true` 最近邻、`wantsDetailCrop` 静图/1.05× 守卫）、层级选择（Desktop 8K/250MP 与 Mobile 4K/64MP 预算、GPU 上限钳制、>25% 迟滞、单调到达、`crisp`/`enlarged` 正交互斥、`artcnn_2x`/`lanczos3` 切换）、边界钳制（越界平移返回 `null`、部分重叠钳制至 `[0,1]`、`zoom` 钳制至 `[0.25, 16.0]`、`NaN`/`Infinity`/0 尺寸容错、`beginPageGeneration` 严格递增）、零纹理串色 key 与三道防线（`computeAntiBleedPad` / DPR 2.75 对齐 / 缩略图 +2px 过扫描 / 小图整倍预放大、跨代际 `detail` 拒绝防串页、各层 URI 唯一且 `base` 启用 `overflowHidden`+`pad` 而 `detail`/`clipping_mask` 不叠加 `pad`、`usesCanvasForMainImage === false`）、以及单槽合并调度（`fullResLoading` 与 `detailBusy` 突发 10+30 次视口变更仅保留最终视口、错代际请求 `noop`、退出细节模式 `clear`/`noop`） |

---

## 3. 自主验证与命令证据（Commands, Exit Codes & Results）

> 已遵守 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`，主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。

| # | 命令 | 退出码 | 结果 / 证据 |
|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`, `Edge: https://edge.zeron.sh`, `Mode: synced`, `Auth: signed in`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `/opt/homebrew/bin/bun --version` | `0` | `1.4.5` |
| 3 | `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0`（子命令被拒） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh`，待宿主复跑） |
| 4 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts` | `0` | `18 pass, 0 fail, 256 expect() calls` |
| 5 | `/opt/homebrew/bin/bun test --preload /tmp/nsh_test_shim.ts nsh/workbench/RossiTileCropPlanner.test.ts`（临时垫片将 `nsh/test` 映射至 `bun:test`，跑完即删） | `0` | `7 pass, 0 fail, 193 expect() calls` |
| 6 | `wc -l nsh/workbench/RossiTileCropPlanner.test.ts nsh/workbench/App.tsx nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts && git status --short -- nsh/packages/reader-kit/src/rossi/ vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx nsh/workbench/RossiTileCropPlanner.test.ts` | `0` | `RossiTileCropPlanner.test.ts = 451`, `App.tsx = 437`（`<= 600`）, `rossi_tile_crop_planner.ts = 749`（`<= 1000`）；仅新增 `?? nsh/workbench/RossiTileCropPlanner.test.ts`，未改动任何已有源码或共享热点文件（`vendor/ptilo`、`vendor/rossi` 为预存工作区状态） |

---

## 4. 待宿主复跑项

1. 在宿主环境执行 `nsh test nsh/workbench/RossiTileCropPlanner.test.ts` 与 `nsh check --offline` 确认 `nsh/test` 原生运行通过后再行推进 `ledger` 状态至 `VERIFIED`。
