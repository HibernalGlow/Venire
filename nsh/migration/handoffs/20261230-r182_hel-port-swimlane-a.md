# 20261230-r182_hel-port-swimlane-a

- 任务：`V29-R182-HEL-PORT-SWIMLANE-A`（Flutter→NSH 1:1 `venire_swimlane` 核心布局与唤出区）
- 源真源（已 `view_file` 精读）：
  - `flutter/packages/venire_swimlane/lib/src/layout_config.dart`
  - `flutter/packages/venire_swimlane/lib/src/panel_bar.dart`
  - `flutter/packages/venire_swimlane/lib/src/reveal_zones.dart`
  - `flutter/packages/venire_swimlane/lib/src/strip_metrics.dart`
  - `flutter/packages/venire_swimlane/lib/src/workhole.dart`
- 产出：`nsh/workbench/src/flutter_parity/venire_swimlane/layout_and_zones.ts`（<=600 行，纯 TS，零外部依赖）

## 已 1:1 复刻导出符号

- `LaneId`（`left`、`reader`、`right`、`defaultOrder`）
- `LaneConfig`（`resolveWidth`、`copyWith`、`toJson`、`fromJson`）
- `WorkspaceLayoutConfig`（`collapsedLaneWidth`、`defaults`、`copyWith`、`reorderLane`、`moveLane`、`toJson`、`fromJson`）
- `PanelBarMode`（`pinned`、`floating`、`values`、`parse`、`wireName`）
- `PanelBarDock`（`left`、`right`、`top`、`bottom`、`values`、`isHorizontal`、`parse`、`defaultDock`）
- `PanelBarBounds`（`right`、`bottom`、`containsPoint`）
- `PanelBarLayout`（`copyWith`、`isTitleMounted`、`toJson`、`fromJson`、`equals`）
- `panelBarDockThreshold`、`panelBarDockCandidate`、`panelBarFloatingOffset`、`panelBarPercentFromOffset`
- `RevealEdge`（`left`、`right`、`top`、`bottom`、`values`、`tryParse`）
- `RevealCorner`（`nw`、`ne`、`sw`、`se`、`values`、`isNorth`、`isWest`）
- `RevealZoneLimits`、`clampRevealPercent`、`drawnRevealZone`、`resizedRevealZone`、`updateRevealZonesWithLink`
- `WorkspaceRevealZone`（`right`、`bottom`、`copyWith`、`clamped`、`contains`、`mirrored`、`toPixels`、`toJson`、`fromJson`、`equals`、`toString`）
- `WorkspaceRevealZones`（`defaults`、`get`、`isAuthored`、`withZone`、`copyWith`、`edgeAt`、`toJson`、`fromJson`、`equals`）
- `WorkspaceStripSlot`（`lane`、`resizer`、`isResizer`、`isEdgeResizer`、`toString`）
- `WorkspaceStripMetrics`（`defaultPadding`、`defaultResizerWidth`、`fitTolerance`、`maxLaneViewportFactor`、`resolve`）
- `WorkspaceWorkholeSize`（`peek`、`workbench`、`takeover`、`custom`、`values`、`fromJson`）

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 无空壳/占位 stub；编译与测试交由宿主机 AGY 兜底
