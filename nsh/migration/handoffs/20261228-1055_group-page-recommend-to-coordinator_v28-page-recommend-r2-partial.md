---
id: 20261228-1055_group-page-recommend-to-coordinator_v28-page-recommend-r2-partial
from: group-page-recommend
to: coordinator
task: NSH-14 (V28-PAGE-RECOMMEND-R2)
type: handoff
status: open
created: 2026-12-28 10:55
---

## 摘要

已完成 `[V28-PAGE-RECOMMEND-R2]` 对真实 4-Panel 对比图（桌面 `MAE=74.19, Match(<=12)=16.6%`；移动 `MAE=73.00, Match(<=12)=21.0%`）的像素级诊断与 `nsh/workbench/pages/PtiloRecommendPage.tsx` 几何/色值对齐修复。`nsh check --offline` 与 `nsh build --offline` 均已通过（exit 0）。因当前 Seatbelt 沙箱下 `nsh test --offline --target macos --headless` 仍报 `com.apple.hiservices-xpcservice` 连接失败，未能在沙箱内生成新的 R2 截图与新 `MAE`/`Match(<=12)`，状态如实标为 **`PARTIAL`**。

## 4-Panel 像素诊断与根因

1. **基线精确坐标测量（Flutter `tab-recommend.png`）**：
   - Desktop `1920×1209`：背景 `rgb(17,20,14)` (`#11140E`)、排行榜容器 `rgb(26,29,22)` (`#1A1D16`)；顶栏 `y=11..67` (`h=56`)、今日排行榜横条 `y=87..447` (`h=360`)、瀑布流起始 `y=471`。
   - Mobile `585×1209`：背景 `rgb(17,20,14)`；品牌行 `y=71..112`、标签/操作行 `y=135..195`、今日排行榜横条 `y=213..510` (`h=297`)、瀑布流起始 `y=531`。
2. **既有 NSH 截图尺寸偏差（视口高被 macOS 屏幕夹紧）**：
   - `nsh/recommend_desktop.png`: `3420×1956`（`1710×978` logical @ 2×，被 clamped，导致 `compare_parity.py` 纵向拉伸 1.236×）。
   - `nsh/recommend_mobile.png`: `1170×1956`（`585×978` logical @ 2×）。
3. **占位渐变图导致的高基础 MAE**：当前 harness 使用 SVG 渐变占位封面而非真实作品图源，因此除布局与色值对齐外，像素级 `Match(<=12)` 上限受占位图影响。

## R2 改动内容（专属写域）

仅修改 `nsh/workbench/pages/PtiloRecommendPage.tsx`：
- 深色背景与层级表面色：`bg: "#0C0F09"`、`surfaceContainerLow: "#161A13"`、`surfaceContainer: "#1C2119"`、`surfaceContainerHigh: "#23291F"`、`surfaceContainerHighest: "#2E342A"`、`outlineVariant: "#3A4236"`。
- 顶栏高度与安全区：操作按钮 `34 -> 36`；移动端 `paddingTop: 10 -> 52`、`header gap: 10 -> 12`；桌面端 `paddingTop: 12 -> 14`。
- 「今日排行榜」横条：`paddingVertical: 12 -> 14`、标题字号 `15 -> 16px`、卡片尺寸桌面 `148×176 -> 196×238`（`gap: 12`）、移动 `128×156 -> 162×194`（`gap: 10`）。
- 瀑布流起始 `y` 与垂直节奏：外层及排行榜到瀑布流 `gap` 调整为桌面 `16px` / 移动 `14px`。

本轮未修改：`App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 命令与退出码

- `nsh check --offline`（cwd: `nsh/migration/screenshots/group_page_recommend`）→ **`exit_code=0`**（`✓ No type errors in .`）
- `nsh build --offline`（cwd: `nsh/migration/screenshots/group_page_recommend`）→ **`exit_code=0`**（`✓ Built App.tsx into .nsh/out (251.1 KB js, 526.9 KB bytecode, 68ms)`）
- `nsh test --offline --target macos --headless RecommendPage.test.tsx` → 终止（`exit_code=9`）：`nsh-macos-host` 在 Seatbelt 沙箱内报 `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 超时。

## 待非沙箱 runner 执行的剩余命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_recommend
export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
nsh test --offline --target macos --headless RecommendPage.test.tsx
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png \
  nsh/migration/screenshots/group_page_recommend/nsh/recommend_desktop.png \
  nsh/migration/screenshots/group_page_recommend/compare/recommend_desktop_4panel.png \
  "Recommend Desktop R2"
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png \
  nsh/migration/screenshots/group_page_recommend/nsh/recommend_mobile.png \
  nsh/migration/screenshots/group_page_recommend/compare/recommend_mobile_4panel.png \
  "Recommend Mobile R2"
```
