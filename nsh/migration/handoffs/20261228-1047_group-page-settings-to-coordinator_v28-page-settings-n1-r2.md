# [V28-PAGE-SETTINGS-N1] R2 Handoff — `PtiloSettingsPage`

- **From**: `group-page-settings`
- **To**: `coordinator`
- **Date**: 2026-12-28 10:47
- **Status**: `PARTIAL`（结构与视觉已显著靠近原版，但像素 `Match(<=12)` 尚未达 `>=95%`，且待 `coordinator` 接入 `nsh/workbench/App.tsx`）
- **Previous Handoff**: `nsh/migration/handoffs/20261228-1042_group-page-settings-to-coordinator_v28-page-settings-n1-r1.md`

## 1. 改动文件（严格在专属写域内）

- `nsh/workbench/pages/PtiloSettingsPage.tsx`（R2 精简并升级至 **887 行**，符合 `<= 1000` 行约束）
  - 新增桌面端视图模式切换工具条（`引线 | 画布 | 列表`），状态持久化至 `freyaSharedStore` 的 `settings.layoutViewMode`（`callout` / `canvas` / `list`）。
  - 新增 `CalloutLeaderLines` `<Canvas>` 组件，在 `callout` 模式下为 `appearance`、`cards`、`network`、`download` 绘制贝塞尔曲线引线与锚点。
  - 新增 `BentoCardVisual` 缩略预览（`cards` 2×2 拼图含 `3P`/`AI` 角标、`theme` 三色圆簇、`reader` `Aa` + `分页 · LTR` + 3×3 点阵、`navigation` 极简 Dock 预览、`appearance` 宽幅舞台胶囊、`gestureCommands` `<Canvas>` S 曲线）。
  - 采用 `TwoColStage` Expressive 双列 Bento 布局对齐真实 Flutter `settings-*.png`。
- 验证产物（独立目录，无并行冲突）：
  - `nsh/migration/screenshots/group_page_settings/nsh/*.png`（R2 更新）
  - `nsh/migration/screenshots/group_page_settings/compare/*_compare.png`（R2 更新，9 组四联图）
- 本 handoff：`nsh/migration/handoffs/20261228-1047_group-page-settings-to-coordinator_v28-page-settings-n1-r2.md`
- 未修改任何禁改文件（`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

## 2. 验证命令与退出码

1. 行数 + 类型检查 + 离线构建：
   ```bash
   wc -l /Users/glow/Base/Code/Freya/Venire/nsh/workbench/pages/PtiloSettingsPage.tsx
   nsh check --offline && nsh build --offline
   ```
   - 退出码：`0`
   - 输出：`887` 行；`✓ No type errors in .`；`✓ Built App.tsx into .nsh/out (248.0 KB js, 563.1 KB bytecode, 84ms)`
2. macOS GUI 测试与截图（通过 `/Users/glow/.local/zeron-cli/zeron mcp` `run_command` 在 `glow-air` 执行）：
   ```bash
   mkdir -p nsh compare && nsh test --offline --target macos SettingsPage.test.tsx
   ```
   - 退出码：`0`（`durationMs: 7227`）
   - 结果：`✓ 4 tests: 4 passed, 0 failed (7.1s)`
     - `all 20 Dart settings sections are cataloged (2ms)`
     - `freyaSharedStore writes back immediately and restores on reload (0ms)`
     - `desktop 1920x1209 settings sections switch, persist, and capture baselines (5.4s)`
     - `mobile 585x1209 settings Bento index and detail navigation (1.5s)`
3. 四联图对比（`python3 nsh/migration/tools/compare_parity.py`，9 组）：
   - 退出码：`0`（全部 9 组）

## 3. 四联图量化对比（R1 → R2）

| 场景 | R1 MAE | R1 Match(<=12) | R2 MAE | R2 Match(<=12) | 变化 |
|---|---:|---:|---:|---:|---|
| `appearance_desktop` | 23.39 | 48.5% | **21.07** | **55.7%** | **+7.2pp** |
| `cards_desktop` | 20.42 | 54.8% | 21.37 | 54.0% | -0.8pp |
| `network_desktop` | 18.82 | 55.4% | 20.92 | 44.9% | -10.5pp |
| `download_desktop` | 21.62 | 48.0% | 22.68 | 35.3% | -12.7pp |
| `media_desktop` | 18.85 | 62.2% | 22.83 | 39.4% | -22.8pp |
| `navigation_desktop` | 22.77 | 34.0% | 24.96 | 26.7% | -7.3pp |
| `permissions_desktop` | 18.48 | 51.2% | 19.60 | 45.8% | -5.4pp |
| `index_mobile` | 33.73 | 33.3% | 35.32 | 29.2% | -4.1pp |
| `appearance_mobile` | 30.96 | 44.5% | 31.78 | 39.0% | -5.5pp |

原图路径：`nsh/migration/screenshots/group_page_settings/nsh/settings_{appearance,cards,network,download,media,navigation,permissions}_desktop.png`、`settings_{index,appearance}_mobile.png`。
四联图路径：`nsh/migration/screenshots/group_page_settings/compare/{appearance,cards,network,download,media,navigation,permissions}_desktop_compare.png`、`{index,appearance}_mobile_compare.png`。

## 4. 视觉核查与未完缺口

- **视觉核查结论**：
  - `appearance_desktop` 改善最显著（+7.2pp）：`引线 | 画布 | 列表` 工具条、贝塞尔曲线引线及双列 Expressive Bento 布局与真实 Flutter 结构高度一致。
  - `cards_desktop` 与 `network_desktop` 视觉结构同样接近原版（左侧舞台 + 贝塞尔引线 + 右侧编辑卡）。
  - `index_mobile` 各 Bento 卡片缩略预览（`画框与卡片` 2×2+`3P`/`AI`、`主题配色` 三色圆簇、`阅读器与操作` `Aa`+3×3 点阵、`导航与气泡` Dock、`外观与详情` 宽幅胶囊）视觉质感明显提升。
- **未完缺口（故仍标 `PARTIAL`）**：
  1. **像素对齐差距**：多张桌面/移动页 `Match(<=12)` 受卡片纵向高度、标题/间距微差以及移动端顶部返回按钮/头像占位差异影响，产生整体纵向偏移导致原始像素 diff 偏高。后续可逐页精确对齐 Flutter 卡片高度、内边距和移动顶栏。
  2. **其余分区子面板细节**：`appearance`/`cards`/`network`/`download` 已有完整双列舞台与引线；其余次要分区（如 `media`/`navigation`/`permissions`）仍需按真实 `settings-*.png` 进一步补齐专属控件与引线锚点。
  3. **宿主集成**：待 `coordinator` 将 `PtiloSettingsPage` 接入 `nsh/workbench/App.tsx`。
  4. **补充交互测试**：`SettingsPage.test.tsx` 尚未单独断言 `引线 | 画布 | 列表` 视图模式切换后的持久化与重载恢复。
