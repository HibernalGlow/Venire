# NSH-71B R79 — Quick Review Dial Alignment Audit & Contract Test

- **Task**: `V29-R79-HEL-NSH71B-QR-TEST`
- **Predecessors**:
  - `nsh/migration/handoffs/20261229-r78_hel-nsh54-qr-dial.md`
  - `nsh/migration/handoffs/20261229-r74_neon-nsh71b-qr-impl.md`
- **Date**: `2026-12-29`
- **Mode**: Helium (`--neon-limited`)，严守 `AGENTS.md`（未改动 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`PtiloQuickReviewPageAdapter.tsx`，未执行 `git commit`）
- **Status**: `PARTIAL / PENDING_HOST_NSH_RUN`（只读核对与独立契约单测已新增并通过静态校验；因沙箱拦截 `/Users/glow/.nsh/bin/nsh` 返回 `exit 126 Operation not permitted`，且 Zeron IPC 未监听 `127.0.0.1:27654`，**未实跑 `nsh test` / `nsh check --offline`，待宿主机复跑通过后方可标 `VERIFIED`**）

## 1. 只读核对结论（`PtiloQuickReviewControlDialAdapter` vs `ptilo_quick_review_control_dial.tsx`）

| 核对维度 | `PtiloQuickReviewControlDialAdapter`（`PtiloQuickReviewChromeAdapter.tsx`） | `Tree_PtiloQuickReviewControlDial_build`（`ptilo_quick_review_control_dial.tsx`） | 结论 |
| --- | --- | --- | --- |
| 单一事实源 | `resolveQuickReviewDialLayout(cfg(), props.isPhone())` | `resolveQuickReviewDialLayout(config, isPhone)` | **一致**，共用 `ptilo_quick_review_models.ts` |
| `radialActions`（1..8） | 消费 `layout().slots`，不再写死 5 槽 | 消费 `layout.slots`，动态渲染 1..8 扇叶 | **一致** |
| 右锚点反转 | `isDial && isRight` 时反转扇叶且 `tap` 保持首项、`originalIndex` 不变 | 同上 | **一致** |
| `"none"` 过滤 | 过滤 `tapAction === "none"` 与扇叶 `action === "none"` | 同上 | **一致** |
| `config` 透传 | `config?: () => PtiloQuickReviewControlConfig \| undefined`，默认 `DEFAULT_QUICK_REVIEW_CONTROL_CONFIG` | `config?: PtiloQuickReviewControlConfig`，默认 `DEFAULT_QUICK_REVIEW_CONTROL_CONFIG` | **适配器层已就绪；上游缺口见 §2** |
| `justifyContent` / `showIconOnly` | 消费 `layout().justifyContent`；仅 `!isDial && barDisplayMode === "iconOnly"` 时缩短单字 | 消费 `layout.justifyContent`；同上 | **一致** |
| `testID` 映射 | `originalIndex < 0` → `qr-dial-tap`；`0..3` → `horizontal`/`diagonal`/`up`/`extra`（兼容 `lanes/G`）；`4..7` → `qr-dial-radial-{i}` | `qr-dial-slot-${s.slot}`（`tap` / `radial-{i}`） | **预期差异（兼容历史测试）** |

## 2. 上游遗留缺口（只读记录，本轮未改动）

1. **`PtiloQuickReviewPageAdapter.tsx`（L307-315）**：`PtiloQuickReviewPageAdapterProps` 尚未声明 `config` prop，调用 `<PtiloQuickReviewControlDialAdapter ... />` 时未透传 `config`，当前页面级调用仍回落到 `DEFAULT_QUICK_REVIEW_CONTROL_CONFIG`。
2. **`barDisplayMode === "selectedLabel"`**：两套实现目前均仅统一了 `iconOnly` 分支，`selectedLabel` 的选中展开 UI 留待后续视觉精修。

## 3. 新增独立契约单测

- **文件**：`nsh/workbench/QuickReviewDialAlignment.test.ts`（`278` 行，纯 TypeScript，`import { expect, test } from "nsh/test"`，零 `node:fs` 依赖，兼容 QuickJS/NSH 运行时）
- **覆盖用例（5 项）**：
  1. `radialActions 1..8 dynamic slots are preserved and bounded in layout resolution`：验证最小 1 槽、最大 8 槽扩展、左锚点顺序与 `originalIndex` → legacy/radial `testID` 映射。
  2. `right-anchored dial reverses radialActions while keeping tap first and originalIndex intact`：验证 `dial_bottom_right` 扇叶反转、`tap` 保持首项（`originalIndex: -1`）与 `originalIndex` 精确映射（`[5, 4, 3, 2, 1, 0]`）。
  3. `'none' filtering removes hidden radial petals and center tap without corrupting originalIndex`：验证中心 `tap === "none"`、多扇叶 `"none"`、`toggleDialSlotVisibility` 切换隐藏以及全 `"none"` 空槽边界。
  4. `config passthrough preserves placement, justifyContent, and barDisplayMode iconOnly semantics`：验证 `serialize` → `JSON.stringify` → `parse` → `resolveQuickReviewDialLayout` 全链路透传（覆盖 `auto` 手机/桌面、`bar_bottom_left/right`、`dial_bottom_right`、`expanded`/`selectedLabel` 非缩短语义）。
  5. `availability gating aligns for resolved dial slots across batch states`：验证无活跃批次、有活跃批次但无上一批历史、有上一批历史三态下的动作可用性门控一致。

## 4. 命令执行与约束核对

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未放行 `~/.nsh/bin`） |
| `/Users/glow/.nsh/bin/nsh test QuickReviewDialAlignment.test.ts QuickReviewDial.test.tsx` | `126` | 同上（**待宿主复跑**） |
| `/Users/glow/.nsh/bin/nsh check --offline` | `126` | 同上（**待宿主复跑**） |
| `python3` 静态校验（括号平衡 + 用例计数 + 导出符号存在性） | `0` | `braces_diff=0`、`parens_diff=0`、`brackets_diff=0`、`test_count=5`、`imported_symbols=13 missing=[]`、`STATIC_CHECK_OK` |
| `wc -l` 行数核对 | `0` | `App.tsx`: **437**（`<= 600`）；`QuickReviewDialAlignment.test.ts`: `278`；`PtiloQuickReviewChromeAdapter.tsx`: `509`；`ptilo_quick_review_control_dial.tsx`: `725`；`ptilo_quick_review_models.ts`: `690` |
| `git status --short`（受控文件核查） | `0` | 仅新增 `?? nsh/workbench/QuickReviewDialAlignment.test.ts`；未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`PtiloQuickReviewPageAdapter.tsx` |

## 5. 待宿主机复跑命令

```bash
cd nsh/workbench
nsh check --offline
nsh test QuickReviewDialAlignment.test.ts QuickReviewDial.test.tsx
```

> 说明：按任务要求无需写 `done_queue.jsonl`，未执行 `git commit`。
