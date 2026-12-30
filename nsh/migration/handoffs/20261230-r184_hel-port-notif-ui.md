# V29-R184-HEL-PORT-NOTIF-UI 回执

- **任务**：`venire_notifications` UI + 系统通知收官 11/11（Flutter → NSH 1:1 同名真实现）
- **真源**：`flutter/packages/venire_notifications/lib/src/{notification_center,notification_settings_widgets,system_notifier,toast_card,toast_overlay}.dart`
- **产物**：`nsh/workbench/src/flutter_parity/venire_notifications_widgets.tsx`（**502 行**，<=580）
- **依赖**：复用 `./venire_notifications_core`（未改 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`）

## 已导出同名符号（11/11）

1. `VenireNotificationScope`（含 `.maybeOf()` / `.of()`）
2. `VenireFloatingNotificationHost`（监听 `standaloneOverlayNotifications`、位置偏移、3~30s 自动关闭、主操作/静音/关闭）
3. `VenireToastPositionPicker`（九宫格位置选择器 + `.defaultLabel()`）
4. `VenireNotifyTopicsSection`（`ambient` 过滤、总开关/会话静音提示、逐事项开关与重置）
5. `VenireSystemNotificationAction`
6. `VenireSystemNotificationTap`
7. `VenireSystemNotificationHandler`
8. `VenireSystemNotificationChannel`（含 `downloadProgress` / `downloadResult`）
9. `VenireSystemNotifier`（单例、幂等初始化、FNV-1a 31 位 `stableId`、`encodePayload`、前缀路由与 pending launch 回放、`showProgress` clamp / `showResult` / `cancel`）
10. `VenireToastCard`（强调色条、图标、标题/正文、倒计时进度条、操作/静音/关闭）
11. `VenireToastHostView`（按对齐分组堆叠、底部组倒序）

## 硬规与验证结果

- 行数：`wc -l` → **502 行**（<=580）；`App.tsx` 未改动（43 行）。
- 禁词扫描（`numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / 箭头函数 `style`/`accessibilityLabel`/`accessibilityState`）：**NONE**（exit 0）。
- `role="button"`：共 9 处，全部带准确中文 `accessibilityLabel`。
- 实际运行命令与退出码：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine pid 695 running，IPC 未监听 `127.0.0.1:27654`）
  - `npx --no-install tsc --noEmit -p nsh/workbench/tsconfig.json` → `TSC_PIPE_EXIT=127`（环境无 `tsc`；`ls /Users/glow/.nsh/bin` 返回 `Operation not permitted`）
  - `/opt/homebrew/bin/bun build --no-bundle --target=bun .../venire_notifications_widgets.tsx --outdir /tmp/notif_ui_check` → `exit 0`（58ms 转译通过，产物已清理）
  - `/opt/homebrew/bin/bun -e '...'`（mock `nsh` + JSX runtime 断言 FNV-1a `stableId`、`encodePayload`、pending launch 回放、`showProgress` clamp、`showResult`、`cancel`、`defaultLabel` 与 11 个导出类型）→ `exit 0`（`ALL_BEHAVIOR_CHECKS_PASSED`）
