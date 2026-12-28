---
id: 20261228-1630_group-yandere-to-coordinator_v28-big-nsh19-yandere-full-r26
from: group-yandere
to: coordinator
task: NSH-19 (V28-BIG-NSH19-YANDERE-FULL-R26)
type: handoff
status: open
created: 2026-12-28 16:30
---

## 摘要

`V28-BIG-NSH19-YANDERE-FULL-R26` 已在 `glow-air` 完成 `group_yandere/` 全量组件审计、升级至 **`nsh-m3@0.3.3`**、代码卫生清零及 Showcase 测试扩充。整体状态保持 **`PARTIAL` / `BLOCKED`**（`flutter_latest/yandere/` 仍无真实 Flutter 基线，不标记 `VERIFIED`）。

## 1. 改动文件（严格写域合规）

仅修改以下允许文件，未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/migration/screenshots/group_yandere/nsh.json`
   - 声明 `"dependencies": { "nsh-m3": "0.3.3" }`（直接使用本机 Cargo 缓存 `/Users/glow/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f/nsh-m3-0.3.3`）。
2. `nsh/migration/screenshots/group_yandere/yandere_preset.ts`
   - 新增 `YandereRating` / `YandereRatingFilter`、`YANDERE_RATING_FILTERS`（`全部 / S / Q / E`）、`ratingBadgeMeta()`（纯 `nsh-m3` `ColorRole`：`secondaryContainer` / `tertiaryContainer` / `errorContainer`）。
   - 新增 `clampAspectRatio()`（钳制 `[0.55, 1.85]`，非法/非正数回退 `0.75`）。
   - 仅保留站点模板规范 seed `accentColor: "#B83254"`（来源：`ptilo_site_archetype.dart:265`）。
3. `nsh/migration/screenshots/group_yandere/YandereRealParity.tsx`
   - **全部复用 `nsh-m3@0.3.3`**：`NavigationRail`/`NavigationRailItem`、`NavigationBar`/`NavigationBarItem`、`Toolbar`（`floating`）、`Divider`、`ButtonGroup`/`ButtonGroupItem`（Feed Tab + 评级筛选 `全部/S/Q/E`）、`Chip`（日期筛选、标签筛选与可关闭输入芯片）、`Badge`（原型、排名、评级 `S`/`Q`/`E`）、`Card`（画廊卡片、空态、错误态）、`IconButton`（布局/主题切换）、`Button`（空态重置、错误态重试）。
   - **主题安全**：`onErrorContainer` 不在 `VenireResolvedColors` 中，错误态改用 `containerColor="surfaceContainerLow"` + `theme().colors.error` / `theme().colors.onSurfaceVariant`。
   - **清零与无障碍**：`YandereGlyphPreview` 改为接收 `strokeColor()` / `dotColor()` 主题函数，清零全部组件硬编码 hex；零 `numberOfLines`、零内联 `<svg>`；补齐全部控件/画布/卡片/封面图/角标/芯片/空错态按钮的 `accessibilityLabel`；示例数据加入 `S`、`Q`、`E` 评级与极端比例（`0.25`、`2.4`）以实测 `clampAspectRatio`。
4. `nsh/migration/screenshots/group_yandere/YandereRealParity.test.tsx`
   - 扩充断言：桌面暗色（`1920×1208`）、评级筛选（`S` / `Q` / `E` / `ALL` 增减验证）、标签 Chip 过滤与清除、日榜日期 Chip 与 `#1` 排名角标、空态与重置按钮、错误态与重试按钮、瀑布↔网格切换、桌面亮色、移动暗色（`586×1208`）及移动端评级筛选、移动亮色。
5. `backlog/tasks/nsh-19 - 多站点适配-Yandere-UI-适配与基准截图验收.md`
   - 更新 R26 状态与 AC 阻塞项。

## 2. 静态卫生与构建命令结果（`glow-air`）

- 硬编码 hex 审计（`YandereRealParity.tsx`）：**`CLEAN: 0 hex`**
- `numberOfLines` 审计（`group_yandere/*.{ts,tsx}`）：**`CLEAN: 0 numberOfLines`**
- 内联 `<svg>` 审计（`group_yandere/*.{ts,tsx}`）：**`CLEAN: 0 <svg>`**
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline` → **`exit 0`**（`✓ Built the Rust crate nsh-m3 (763ms)` / `✓ No type errors in .`）
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build --offline` → **`exit 0`**（`53.5 KB js, 160.4 KB bytecode, 4 assets, 21ms`）
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline --target macos --headless` → **后台运行中**（`cmd-f5e3fe7b1d44`，已完成 `nsh-m3` 编译，正在编译 macOS dev host；因并行构建占用耗时超过单次同步等待窗口，未伪造测试通过结果，待 host 编译完毕后可复跑确认）。

## 3. 既有截图产物（`nsh/migration/screenshots/group_yandere/nsh/`）

- `yandere_desktop_dark_latest.png`（`1920×1208`，R1 采集，待 R26 host 编译完毕后由新版测试覆盖更新）
- `yandere_desktop_dark_day_dated.png`（`1920×1208`）
- `yandere_desktop_light_day.png`（`1920×1208`）
- `yandere_mobile_dark_latest.png`（`586×1208`）
- `flutter_latest/yandere/`：**缺失（BLOCKED）**，无四联对比图与 `MAE` / `Match(<=12)`。

## 4. 剩余步骤

- [ ] 等待 `glow-air` 上 `nsh-app-nsh-m3-macos-host` 编译完成后确认 `YandereRealParity.test.tsx` 通过并更新 R26 截图（含新增 `yandere_desktop_dark_empty.png`、`yandere_desktop_dark_error.png`、`yandere_mobile_light_latest.png`）。
- [ ] 在实机 `vendor/ptilo`（`venire` 分支）采集 `Yande.re` 桌面（`1920×1209`）与移动（`585×1209`）真实 Flutter 基线至 `nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/`，运行 `compare_parity.py` 达成 `Match(<=12) >= 95%`。
- [ ] 由 `coordinator` 合入共享 `PtiloSiteGlyph.tsx` / `site_archetype_config.ts` / `PtiloSiteHomeView.tsx` 的 Yande.re 字形、预设与 `nsh-m3@0.3.3` 改造。
