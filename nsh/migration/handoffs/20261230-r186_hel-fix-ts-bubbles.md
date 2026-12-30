# R186 HEL-FIX-TS-BUBBLES 回执

- **日期**：2026-12-30
- **范围**：`nsh/workbench/src/flutter_parity/venire_workspace_bubbles/`（6 个文件，共 21 处报错）
- **结果**：`venire_workspace_bubbles/` TS 错误 **21 → 0**（保留全部既有 `export`，未碰共享热点、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`）。

## 修改明细

1. `bubble_widgets_avatar.tsx`（1 处，552 行）：移除 `<View>` 上非法 `key={item.id}`。
2. `bubble_widgets_bars.tsx`（4 处，329 行）：`ScrollView` → `Scroll`（导入与 JSX 标签）；移除 3 处 `<View>` 上非法 `key={ws.workspaceId}`。
3. `bubble_widgets_context_bar.tsx`（3 处，246 行）：`ScrollView` → `Scroll`（导入与 JSX 标签）；移除 2 处 `<View>` 上非法 `key`。
4. `bubble_widgets_overlay.tsx`（4 处，329 行）：移除 `<View>` 与 `<WorkspaceBubbleTile>` 上非法 `key`；2 处 `inset: 0` → `top: 0, right: 0, bottom: 0, left: 0`。
5. `bubble_widgets_topbar.tsx`（4 处，307 行）：`ScrollView` → `Scroll`（导入与 JSX 标签）；移除 `<View>` 与 `<WorkspaceBubbleTile>` 上 3 处非法 `key`。
6. `stage_and_island.tsx`（5 处，627 行，原文件已 >580 未新增行数）：`ScrollView` → `Scroll`；移除 3 处 `<View>` 上非法 `key`；`context<WorkspaceStageScopeValue | null>(() => null)` → `context<WorkspaceStageScopeValue | null>(null)`。

## 验证

- 静态核查：`ScrollView` / `key=` / `inset:` 在 `venire_workspace_bubbles/` 下均 0 残留。
- 实测命令：`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 ../../build/nsh/nsh-latest/bin/nsh check --offline --format json > /tmp/nsh_check_r186_bubbles.json 2>&1`
- 输出结果：`Total workspace errors: 1 | venire_workspace_bubbles errors: 0`（`venire_workspace_bubbles` 已完全清零）。
