# 20261230-r181_hel-port-notif-core

- 任务：`V29-R181-HEL-PORT-NOTIF-CORE`（Flutter → NSH 1:1 Notifications 中心与模型）
- 产物：`nsh/workbench/src/flutter_parity/venire_notifications_core.ts`
- 真源：`flutter/packages/venire_notifications/lib/venire_notifications.dart` 及 `src/{notify_topic,notify_style,notification_center,toast_overlay,notify_gateway}.dart`

## 已复刻的 Flutter 同名符号
- `notify_topic.dart`：
  - `VenireNotifyPolicy`
  - `VenireNotifyTopic`（含 `VenireNotifyTopic.action`、`equals`）
  - `VenireNotifySettings`（`allowsTopic`、`topicEnabled`、`setTopicEnabled`、`copyWith`、`toJson`、`fromJson`）
- `notify_style.dart`：
  - `VenireToastPosition`（9 宫格）+ `VENIRE_TOAST_ALIGNMENTS` + `venireToastPositionFromStorage`（兼容旧 `TOP_BAR_OVERLAY` / `BELOW_TOP_BAR` / `TOP_END`）
  - `VenireToastStyleLimits`
  - `VenireToastStyleConfig`（含 `copyWith`）
  - `VenireToastOverlaySpec`（`permanent`、`showsCountdown`、`withDuration`）
  - `resolveVenireToastOverlaySpec`
- `notification_center.dart`：
  - `VenireNotificationChannels`（`resumeProgress`、`syncStatus`、`downloadProgress`）
  - `VenireTopNotificationPosition` + `venireTopNotificationPositionFromStorage`
  - `VenireAppNotification`
  - `VenireNotificationCenter`（发布去重、通道认领/释放、监听订阅、静音/总闸/禁用通道过滤、独立浮层视图过滤）
  - `VenireClaimNotificationChannel`（无头生命周期认领控制器：`update` / `sync` / `dispose`）
- `toast_overlay.dart`：
  - `VenireActiveToast`
  - `VenireToastOverlayController`（队列、`maxVisible` 淘汰、自动过期定时器、退场动画延迟移除、订阅通知、`dismiss` / `dismissAll` / `resetForTest`）
- `notify_gateway.dart`：
  - `VenireNotifyEvent`（`dedupKey`、`withMerged`）
  - `VenireNotifyRenderer` / `VenireNotifyAllows` / `VenireToastStyleResolver`
  - `VenireNotifyGateway`（门禁、窗口节流与合并计数、默认回落 `VenireToastOverlayController.instance`）
  - `venireNotifyAmbient`、`venireShowInfoToast`、`venireShowSuccessToast`、`venireShowWarningToast`、`venireShowErrorToast`

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`NSH-88`、`done_queue.jsonl`
- 零外部依赖纯 TypeScript；单文件 <= 1000 行；未执行编译/测试/提交（由宿主机 AGY 兜底）
