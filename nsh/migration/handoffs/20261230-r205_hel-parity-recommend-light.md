# [V29-R205-HEL-PARITY-RECOMMEND-LIGHT] 推荐页低 Match 根因定位与 Light 4-Panel 回执

- **任务**: `V29-R205-HEL-PARITY-RECOMMEND-LIGHT`
- **状态**: `DONE_PENDING_HOST_RERUN`（沙盒内 `nsh test --target macos --offline` 启动 dev server 被阻断：`Operation not permitted (os error 1)`，不虚标复测 Match）
- **基线指标（改前）**:
  - Desktop Dark (`compare/recommend_desktop_dark_4panel.png`): MAE `56.10` / Match(`<=12px`) `27.1%`
  - Mobile Dark (`compare/recommend_mobile_dark_4panel.png`): MAE `66.10` / Match(`<=12px`) `27.2%`
- **新增 Light 4-Panel**:
  - `compare/recommend_desktop_light_4panel.png`: MAE `93.52` / Match(`<=12px`) `11.2%`（`flutter/` 仅含 Dark 基线 `desktop_content.png`，故背景色反相主导 MAE；另目视确认 Light 截图中顶栏按钮仍残留深色 token `#282C24` / `#275019`）

## 1. Top 5 像素差异根因（基于 4-Panel 目视诊断）
1. **文字/徽章重影与合成残影（高）**: `recommend_desktop_dark.png` 与 `recommend_desktop_light.png` 中 `#1~#7` 徽章、`1/3P`/`1/2P` 与排行卡底部标题均出现双层错位重影（疑似 NSH macOS `<Canvas>` + `<Text>` / `textOverflow` 合成层或 shim 渲染偏差）。
2. **瀑布流卡片尺寸、圆角与列序偏移（高）**: Flutter `desktop_content.png` 第 2 行第 2/3 列与 NSH 顺序互换；排行卡 NSH `196x238` 偏宽，导致 1440 宽屏仅显示 ~7.1 张（Flutter 完整 8 张）。
3. **顶栏高度与纵向留白偏移（高）**: 移动端 50/50 叠图中 NSH 顶栏第 2 行与 `今日排行榜` 整体下移约 28–58px，造成全屏大面积洋红 Diff。
4. **动态语义色与暗色遮罩过重（中）**: `ptilo_recommend_page_cards.tsx` R-18 Badge 残留禁用 `errorContainer`/`onErrorContainer`；底部 scrim 梯度（`0.90`）与带硬描边的标签/头像底色偏重，且 Light 切换时 `nsh-m3.shim.tsx` 按钮底色未随主题刷新。
5. **多图 peek 条与圆角属性覆盖（中）**: `HistoryBatchCard` 存在 `borderRadius: 4` 覆盖单角 `borderTopRightRadius`/`borderBottomRightRadius: 12`；多页卡片 peek 条宽度偏窄（`0.14`/`34px`、间距 `4px`）。

## 2. 本轮已落盘修复（仅改 2 个允许文件）
1. **`nsh/workbench/pages/ptilo_recommend_page_cards.tsx`（601 行，`brace_diff=0`，`paren_diff=0`，禁用 token `0`）**
   - 移除 `errorContainer`/`onErrorContainer`，改为 `surfaceContainerHighest`/`error`。
   - 修复 `HistoryBatchCard` 四角圆角覆盖问题，拆分为显式四角属性。
   - 对齐多图 peek 条（`Math.min(40, Math.round(width * 0.16))`，`columnGap: 6`）；柔化底部 scrim（`0.42→0, 0.76→0.48, 1.0→0.80`）；标签 pill 与头像底色改用动态 `toRgba(palette.*, ...)` 并移除硬描边，元数据内边距统一 `10px`。
2. **`nsh/workbench/pages/ptilo_recommend_page_sections.tsx`（577 行，`brace_diff=0`，`paren_diff=0`，禁用 token `0`）**
   - 引入 `controlSize = () => (isCompact() ? 34 : 36)` 统一顶栏控件高度。
   - 收紧移动顶栏双行间距（`10→6`）、图标尺寸（`30→28`）、桌面顶栏 `paddingVertical`（`2→0`）及面板外层 `gap`（`10/12→8/10`）。

## 3. 边界核对与宿主机复跑命令
- 未修改 `nsh.json`（保持零依赖 shim）、`PtiloRecommendPage.tsx`、`ptilo_recommend_page_sections_parts.tsx`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 宿主机复跑命令（重采截图 + 重算 Dark 4-Panel Match）：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_recommend_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RecommendShellRealParity.test.tsx
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/desktop_content.png nsh/recommend_desktop_dark.png compare/recommend_desktop_dark_4panel.png "PtiloRecommendPage Desktop Dark (1440x966)"
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/mobile_tab_recommend_960.png nsh/recommend_mobile_dark.png compare/recommend_mobile_dark_4panel.png "PtiloRecommendPage Mobile Dark (585x960)"
```
