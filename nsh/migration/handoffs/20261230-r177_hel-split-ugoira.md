# V29-R177-HEL-SPLIT-UGOIRA Handoff

- **日期**: 2026-12-30
- **任务**: 【P1 瘦身·661行→<420行】拆分 `ptilo_detail_ugoira_player.tsx` 控制栏与帧状态辅助函数
- **执行模式**: 仅 `connect_folders` / `view_file` / `write_to_file`（零编译、零 `run_command` / `grep_search` / `list_dir`）

## 变更文件

1. 新增 `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player_parts.tsx`（约 326 行）
   - 常量：`UGOIRA_SPEED_OPTIONS`、`UGOIRA_DEFAULT_FRAME_DELAY_MS`、`UGOIRA_TIMETABLE_FALLBACK_DELAY_MS`、`UGOIRA_MIN_DELAY_MS`、`UGOIRA_MAX_DELAY_MS`
   - 类型：`UgoiraFrameMeta`、`UgoiraTimetableEntry`、`UgoiraTimetable`、`UgoiraResolvedGif`、`UgoiraRetryState`、`UgoiraControlsBarProps`
   - 辅助函数：`clampUgoiraFrame`、`stepUgoiraFrame`、`nextUgoiraLoopFrame`、`computeUgoiraFrameDelayMs`、`cycleUgoiraSpeed`、`buildUgoiraTimetable`、`resolveUgoiraPlaybackTick`、`createUgoiraRetryState`
   - 独立组件：`UgoiraControlsBar`
2. 更新 `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`（约 361 行，满足 `<420` 目标）
   - 引入并完整再导出上述全部既有常量、类型与辅助函数
   - 原地保留 `PtiloDetailUgoiraPlayerProps`、`PtiloDetailUgoiraPlayerLayout`、`Tree_ptiloDetailPreview`、`Tree__PtiloDetailUgoiraPlayerState_build`、`Tree__PtiloDetailUgoiraPlayerState__layout`
   - 原 `controls` JSX 改为调用 `<UgoiraControlsBar ... />`

## 约束核对

- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` 或 `NSH-88` Telegram 业务码
- 未新增 `numberOfLines`、`accessibilityRole`、`errorContainer`、`outline` 或 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数（已有动态样式与错误态容器保持原样以确保既有行为与响应式不变）
- 未写入 `done_queue.jsonl`

## 后续验证（宿主机 AGY 兜底）

- 执行类型检查 / 构建 / 单元测试确认零回归
- 核对 `git diff --stat` 与文件精确行数后提交
