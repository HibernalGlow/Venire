# [V29-R207-HEL-REC-TEXT-GHOST] 推荐页文字/徽章重影根因定位回执

- **任务**: `V29-R207-HEL-REC-TEXT-GHOST`
- **状态**: `ROOT_CAUSE_CONFIRMED_FIXTURE_ASSETS`（代码层零重影 bug，未改动 `ptilo_recommend_page_cards.tsx` 与 `RecommendShellRealParity.tsx`）

## 1. 根因结论（已目视核验原图证实）
**`20261230-r205` 所报告的 `#1~#7` 徽章、`1/3P`/`1/2P` 与排行卡/瀑布流标题双层错位重影，并非 NSH 渲染引擎、`Canvas` 合成、scrim、`textOverflow` 或重复 `<Text>` 所致，而是测试夹具底图本身已烤入 Flutter UI 覆盖层。**

`nsh/migration/screenshots/group_recommend_shell_real/assets/` 下的 PNG 是直接从 `flutter/desktop_content.png` 裁切而来，保留了原截图中的徽章、标题与标签：
- `assets/rank_1.png`：原图左上已含 `#1` 绿标，底部已含 `【創作】合コンに…`。
- `assets/rank_4.png`：原图左上已含 `#4` 深色 pill。
- `assets/work_2.png`：原图左上已含 `1/3P`，底部已含 `空崎ヒナ` 与绿色 `#空崎阳奈（蔚蓝档案）` pill（因此多图 peek 条右侧也复现了同一段绿标）。
- `assets/work_3.png`：原图底部已含 `What if: Married to Dra`。
- `assets/work_4.png`：原图底部已含 `千夏サービス？`。
- `assets/work_1.png`：裁切不含标题，故 `recommend_desktop_{dark,light}.png` 中 `メイドケイちゃん` 卡片**完全无重影**，构成对照证据。

## 2. 源码审计结果（零修复 diff）
1. **`nsh/workbench/pages/ptilo_recommend_page_cards.tsx`**：
   - `ExpressiveRankBadge` 每个名次仅渲染 1 个 `<Text>`（`#1~#3` 在 `<Shape>` 内，`#4+` 经 `<Badge label=...>`）。
   - `RecommendArtworkCard` 仅渲染 1 层 `<Canvas>` 渐变 scrim（`0.42→0 / 0.76→0.48 / 1.0→0.8`，`pointerEvents: "none"`），`1/nP`、`AI`、`R-18` 徽章与标题/标签/作者各仅 1 次。
2. **`nsh/migration/screenshots/group_recommend_shell_real/RecommendShellRealParity.tsx`**：
   - 仅挂载 1 个 `<PtiloRecommendPage>`（及 `opacity: 0.001` 的 `toggle-theme` 触发器），无重复挂载或重叠文本。

## 3. 正确修复建议与边界核对
- **修复路径（超出本轮允许文件范围，交由夹具维护波次执行）**：将 `group_recommend_shell_real/assets/{rank_*,work_*}.png` 替换为不含 Flutter 徽章/标题/标签的纯净原始封面图（或裁切/遮罩掉烤入的 UI 区域）。
- **边界核对**：未改动 `nsh-m3.shim.tsx`、`ptilo_recommend_page_sections.tsx`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及任何代码文件。

## 4. 宿主机复跑命令（替换纯净夹具底图后执行）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_recommend_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RecommendShellRealParity.test.tsx
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py flutter/desktop_content.png nsh/recommend_desktop_dark.png compare/recommend_desktop_dark_4panel.png "PtiloRecommendPage Desktop Dark (1440x966)"
```
