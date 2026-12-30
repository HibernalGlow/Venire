# V29-R173-HEL-SET-DIAG-RTY 回执：诊断与媒体设置闭环包

- 日期：2026-12-30
- 范围：`nsh/packages/venire-ui/src/components/settings/` 下 5 个文件
- 验证：零编译，测试/构建/提交由宿主机 AGY 兜底

## 改动摘要

1. `ptilo_diagnostics_center_pane.tsx`
   - 新增 `statusText` 独立状态徽标（`secondaryContainer` / `onSecondaryContainer`），不再被 `subtitle` 覆盖。
   - 操作按钮补齐 `accessibilityState={{ disabled: false }}`。
   - 标题区与按钮组补齐 `flexWrap: "wrap"`、`flexShrink: 1`、`minWidth: 0` 防窄宽裁切。

2. `ptilo_fushi_media_player_pane.tsx`
   - 支持可选 `title`、`isPlaying` props，并将 `title` 透传至标题锚点。
   - `全屏` 按钮在无回调时置为 `disabled` 并同步 `accessibilityState`；`载入` / `播放` 按钮补齐 `accessibilityState` 与播放态文案切换。
   - 渲染面补齐 `outlineVariant` 边框与内边距；各卡片头部、控制条与文本补齐 `flexWrap: "wrap"` / `flexShrink: 1`。

3. `ptilo_fushi_video_diagnostic_panel.tsx`
   - 新增中文映射函数：`formatSessionStateLabel`、`formatEngineLabel`、`formatFitModeLabel`，消除 `contain` 等英文枚举泄漏。
   - 会话徽标接入动态语义色（异常：`error`/`onError`；播放中：`primaryContainer`/`onPrimaryContainer`；缓冲或加载：`tertiaryContainer`/`onTertiaryContainer`；其余：`secondaryContainer`/`onSecondaryContainer`）。
   - 指标卡片增加 `flexGrow: 1`、`flexShrink: 1`、`outlineVariant` 边框，丢帧大于 0 时以 `error` 高亮。

4. `ptilo_fushi_video_diagnostic_probes_part.tsx`
   - 新增 `formatProbeStatusLabel` 与 `resolveProbeStatusColor`，统一中文化探针/矩阵状态并按 `primary` / `error` / `tertiary` / `onSurfaceVariant` 着色。
   - 探针列表补齐底部分隔线与窄宽换行；MPV 能力矩阵改用中文全角冒号及 `outlineVariant` 边框。
   - `清空` 日志按钮在空日志时 `disabled` 并同步 `accessibilityState`；日志行补齐 `flexShrink: 1`。

5. `ptilo_performance_settings.tsx`
   - 刷新率按钮补齐完整 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - `硬件加速解码` / `减少动态效果` 开关补齐 `accessibilityState={{ checked }}` 与中文说明文案。
   - 行间增加 `Divider`，全部行与按钮组补齐 `flexWrap: "wrap"`、`flexShrink: 1`、`minWidth: 0`。

## 硬规与约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`；仅使用 `view_file` / `write_to_file`。
- 无函数式 `style` / `accessibilityLabel` / `accessibilityState`，无 `numberOfLines` / `accessibilityRole`。
- 仅使用 `VenireResolvedColors` 已定义语义色 token，无硬编码 Hex、固定黑白、橄榄绿或青色。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
