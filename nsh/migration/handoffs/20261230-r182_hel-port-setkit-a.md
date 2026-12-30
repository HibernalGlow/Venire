# 20261230-r182_hel-port-setkit-a

- 任务：`【V29-R182-HEL-PORT-SETKIT-A】venire_settings_kit 存储桥与设置项模型`
- 产出：`nsh/packages/venire-ui/src/components/settings/settings_kit_models_parity.ts`（纯 TS，无 JSX，无未定义 token）
- 真源（已逐个 `view_file` 精读）：
  - `flutter/packages/venire_settings_kit/lib/src/freya_platform_storage_bridge.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_setting_entry.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_action_stage.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_section.dart`

## 已复刻 Flutter 同名导出符号（14/14）

1. `FreyaSafTreeSelection`（含 `fromMap`）
2. `FreyaMediaStorePublishResult`（含 `fromMap`）
3. `FreyaSafPublishResult`（含 `fromMap`）
4. `FreyaPlatformStorageBridge`（`channelName`、`defaultChannel`、`pickSafTree`、`checkSafPermission`、`ensureMediaStoreDirectory`、`prepareMediaStoreDirectory`、`publishToMediaStore`、`publishToSafTree`、`rescanMediaPaths`）
5. `VenireSettingChoiceOption`
6. `VenireSettingChoiceSpec`
7. `VenireSettingSliderSpec`（含 `formattedValue`）
8. `VenireSettingEntry`（含 `widgetId`、`isSettingWidgetId`、`entryIdFromWidgetId`、`isActivityWidgetId`、`toLivePreviewItem`）
9. `VenireSettingsActionNode`（含 `triggerOpen`、`buildViewModel`，无 JSX，带 `role: 'button'` 与中文 `accessibilityLabel`）
10. `VenireStageStep`
11. `VenireSettingsFlow`（含 `isVertical`、`resolveLayout`，连线颜色角色使用 `onSurfaceVariant`）
12. `VenireSettingSectionSpec`（含 `matchesQuery`、`matchedKeyword`、`copyWith`、`equals`）
13. `VenireSettingDetailBridge`（含 `activeSectionNotifier`、`sectionsNotifier`、`updateActiveSection`、`updateSections`、`dispose`）
14. `VenireSettingDetailScope`（含 `isEmbedded`、`maybeOf`、`withScope`、`updateShouldNotify`）

## 约束自检
- 仅使用 `connect_folders` / `view_file` / `write_to_file`，未调用 `run_command`/`grep_search`/`list_dir`。
- 未改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未运行编译/测试/提交（由宿主机 AGY 兜底）。
