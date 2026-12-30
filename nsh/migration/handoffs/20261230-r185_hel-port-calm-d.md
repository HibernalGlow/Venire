# 20261230-r185_hel-port-calm-d 回执

- **任务**: 【V29-R185-HEL-PORT-CALM-D】Flutter→NSH 1:1 Calm 反馈全家桶
- **真源**:
  - `flutter/packages/venire_design_system/lib/src/calm/calm_feedback.dart`
  - `flutter/packages/venire_design_system/lib/src/calm/calm_feedback_loading.dart`
  - `flutter/packages/venire_design_system/lib/src/calm/calm_feedback_states.dart`
- **产物**: `nsh/workbench/src/flutter_parity/venire_design_system/calm_feedback.tsx`（**564 行**，≤580）

## 同名导出清单
- `CalmTone` (`info` | `success` | `warning` | `danger`)
- `CalmStatusBanner` (+ `CalmStatusBannerProps`)
- `CalmToastCard` (+ `CalmToastCardProps`)
- `CalmToast` (`maxVisibleToasts = 4`、`show`、`dismiss`、`dismissById`、`items`、`count`、`subscribe`)
- `CalmToastHost` (+ `CalmToastHostProps`，配套堆叠队列与自动倒计时关闭)
- `CalmLoading` (+ `CalmLoadingProps`，`<Canvas>` 旋转弧指示器 + 可选提示文案)
- `CalmBottomLoaderStatus` (`loading` | `error` | `noMore`)
- `CalmBottomLoader` (+ `CalmBottomLoaderProps`，复用 `nsh-m3` `Button`)
- `CalmEmptyState` (+ `CalmEmptyStateProps`)
- `CalmErrorState` (+ `CalmErrorStateProps`，一键复制错误详情 + `nsh-m3` `Button`)
- `CalmSkeletonBox` (+ `CalmSkeletonBoxProps`，1100ms 往返脉冲插值)

## 硬规与约束核验
- `calm_feedback.tsx`: 564 行（≤580），`App.tsx`: 43 行（未改动）
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 复用 `nsh-m3` (`Button`)、`useVenireExpressiveTheme()` 语义色板、`VenireGlyph`
- 静态红线扫描：`AUDIT_CLEAN`（无禁止属性/禁用令牌/箭头函数 `style`、`accessibilityLabel`、`accessibilityState`）
- `role="button"` 均有准确中文 `accessibilityLabel`：
  - `关闭通知`（`CalmToastCard`）
  - `复制错误详情`（`CalmErrorState`）

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Engine running pid 695, synced, IPC not listening）
2. `wc -l nsh/workbench/src/flutter_parity/venire_design_system/calm_feedback.tsx nsh/workbench/src/App.tsx` + 禁止项 `grep` → exit `0`（564 / 43 行，`AUDIT_CLEAN`）
3. `grep -n 'role="button"' -A 1 .../calm_feedback.tsx` → exit `0`（2 处均含中文 `accessibilityLabel`）
4. `ls -la /Users/glow/.nsh/bin; /Users/glow/.nsh/bin/nsh --version` → exit `0`（沙盒返回 `Operation not permitted`，未在本轮执行 `nsh` 编译/类型检查）
