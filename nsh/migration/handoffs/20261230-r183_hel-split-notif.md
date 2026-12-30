# R183-HEL-SPLIT-NOTIF 回执

- **任务**: 【P0 合规拆分·1054行→<=550行】`venire_notifications_core.ts`
- **状态**: ✅ 完成（零行为改动、零删导出）
- **时间**: 2026-12-30

## 改动文件与行数
| 文件 | 变更 | 行数 | 上限 |
| --- | --- | ---: | ---: |
| `nsh/workbench/src/flutter_parity/venire_notifications_types.ts` | 新增（纯类型/枚举/常量/数据模型/纯辅助） | 500 | <=550 (硬上限580) |
| `nsh/workbench/src/flutter_parity/venire_notifications_core.ts` | 精简拆分（原1054行，`import` + `export * from './venire_notifications_types'` 完整再导出） | 549 | <=550 (硬上限580) |

## 拆分明细
- 移至 `venire_notifications_types.ts`：`VenireTone`、`VoidCallback`、`VenireNotifyPolicy`、`VenireNotifyTopicInit`、`VenireNotifyTopic`、`VenireNotifySettings`、`VenireToastAlignment`、`VenireToastPosition`、`VENIRE_TOAST_ALIGNMENTS`、`venireToastPositionFromStorage`、`VenireToastStyleLimits`、`VenireToastStyleConfig`、`VenireToastOverlaySpec`、`clamp`（内部）、`resolveVenireToastOverlaySpec`、`VenireNotificationChannels`、`VenireTopNotificationPosition`、`venireTopNotificationPositionFromStorage`、`VenireAppNotification`、`VenireActiveToast`、`VenireNotifyEvent`、`VenireNotifyRenderer`、`VenireNotifyAllows`、`VenireToastStyleResolver`。
- 保留于 `venire_notifications_core.ts`：`export * from './venire_notifications_types'`、`setEquals`（内部）、`VenireNotificationCenter`、`VenireClaimNotificationChannel`、`VenireToastOverlayController`、`VenireNotifyGateway`、`venireNotifyAmbient`、`showActionToast`（内部）、`venireShowInfoToast`、`venireShowSuccessToast`、`venireShowWarningToast`、`venireShowErrorToast`。
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`App.tsx`。

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine running pid 695; IPC not listening on 127.0.0.1:27654，未重复拉起）
2. `wc -l nsh/workbench/src/flutter_parity/venire_notifications_types.ts nsh/workbench/src/flutter_parity/venire_notifications_core.ts` → `exit 1`（`ls nsh/workbench/package.json` 不存在所致；`wc -l` 输出为 `500` / `549`）
3. Python 导出符号核验（32/32 全保留，missing=[], extra=[]，含 `export *`）→ `exit 0`
4. 禁用 token 扫描（`numberOfLines|accessibilityRole|errorContainer|\boutline\b`）→ `exit 0`（CLEAN）
5. `bun build --target=browser --no-bundle` 转译两个文件 → `exit 0`（6ms / 3ms）
6. `bun -e` 运行时导入与冒烟测试（25 个 runtime value 导出、`opacity=1 active=1 standalone=0 shown=true`）→ `exit 0`
