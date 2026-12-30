# V29-R182-HEL-PORT-BUBBLES-A 回执

- 产物：`nsh/workbench/src/flutter_parity/venire_workspace_bubbles/models_and_policy.ts`
- 真源：`bubble_models.dart`、`bubble_controller.dart`、`bubble_controller_fallback.dart`、`mobile_bubble_placement_policy.dart`、`workspace_retention_policy.dart`

## 已复刻的 Flutter 同名符号
- `WorkspaceBubbleKind` (enum)
- `BubbleBarVisualState` (enum)
- `WorkspaceWindowMode` (enum)
- `FloatingStageStyle` (enum)
- `SpecialPanelKind` (enum) + `SPECIAL_PANEL_META`
- `WorkspaceBubbleItem` (class: `activeLocalDetailId`, `hasOpenLocalDetail`, `isSquare`, `subtitle`, `toJson`, `fromJson`, `copyWith`)
- `bubbleEnumByName`
- `workspaceInstanceOrdinal`
- `MobileBubblePlacement` (enum) + `mobileBubblePlacementFromSetting`
- `MobileBubblePlacementDecision` (class: `activeHostCount`)
- `resolveMobileBubblePlacement`
- `defaultWorkspaceBaseBytes` / `defaultMaxRetainedCacheBytes` / `defaultHighMemoryRatio` / `defaultHighMemoryLiveCount` / `defaultCriticalMemoryRatio` / `defaultCriticalMemoryLiveCount`
- `WorkspaceMemorySnapshot` (class: `usageRatio`, `toJson`)
- `WorkspaceResourceUsage` (class)
- `WorkspaceRetentionConfig` (class: `toJson`)
- `estimateArtistWorkspaceBytes` / `estimateNovelWorkspaceBytes` / `estimateSpecialPanelBytes`
- `computeDormantWorkspaceIds`
- `WorkspaceBubbleController` (class: 完整同构内存状态机、LRU 休眠、焦点回退栈、本地详情栈、批量关闭、内存压力裁剪、`toJson`/`restoreFromJson`、监听订阅与防抖落盘接口)

## 约束核验
- 纯 TypeScript，无 React/DOM-only 依赖，无未定义 token，无箭头函数 style/accessibility 违规
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 编译/测试/构建/提交由宿主机 AGY 执行
