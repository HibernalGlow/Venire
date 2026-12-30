# Handoff: R162 HEL-UI-PG-SET-VIS

- **Task**: `V29-R162-HEL-UI-PG-SET-VIS`
- **Target**: `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`
- **Status**: completed (awaiting host AGY build/test/commit)

## Changes
1. **无障碍标签与状态 (`accessibilityLabel` / `accessibilityState`)**
   - 新增文件内辅助 `renderA11yPill` / `renderA11yChip`，在不改动 `SettingsSectionRenderCtx` 与 `PtiloSettingsPage.tsx` 契约前提下，为外观、卡片、网络、下载、媒体、导航设置区的全部 Chip/Pill 提供分组中文 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 为 `Switch`（`toggle-danmaku-filter`、`net-doh`）补齐中文 `accessibilityLabel` 与 `accessibilityState={{ checked }}`。
   - 为 `TextField`（流媒体地址输入）与 `Button`（加载并播放、打开顶栏定制面板）补齐中文 `accessibilityLabel`。
   - 为 `appearance-lang-preview` 文本补齐可读 `accessibilityLabel`。
2. **消除硬编码静态色值**
   - `BentoCardVisual` (`cards`/`navigation`)、`renderAppearanceSection`、`renderFushiMediaSection`、`renderNavigationSection` 中的全部静态 `rgba(255,255,255,...)` 与 `rgba(0,0,0,...)` 已替换为 `withAlpha(...)` 动态主题语义色。
3. **消除英文状态泄漏**
   - `reader` 预览徽章：`分页 · LTR` → `分页 · 左至右`。
   - `appearance-lang-preview`：`motionTier` 映射为中文（关闭/精简/标准/丰富）。
   - `network` 汇总卡片与代理徽章：`hostMode` 映射为中文（自动择优/官方源/镜像加速），`proxyType` 与代理选项映射中文（直连/系统代理/HTTP/SOCKS5），保留原有 `testID` 与 store 写入值。

## Constraints Check
- 保留全部 props / exports 契约不变，无新增未核实导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 未调用 `run_command`、`grep_search`、`list_dir`。
