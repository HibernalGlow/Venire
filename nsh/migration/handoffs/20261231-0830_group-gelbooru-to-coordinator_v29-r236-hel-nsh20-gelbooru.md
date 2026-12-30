# Handoff: V29-R236-HEL-NSH-20 (`NSH-20` Gelbooru 实机测试与 R236 隔离四联图验收)

- **时间**: 2026-12-31 08:30 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-20`
- **方向**: worker (`@group-gelbooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`（`ordinal: 20000`，依赖 `NSH-13` / `NSH-14`，原状态 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（已在 `glow-air` 通过 Zeron MCP `run_command` 真实跑通 `nsh test --target macos --offline` 2/2 通过，并产出 7 张新鲜桌面/移动截图与 2 张诊断四联图；因 `nsh/migration/screenshots/flutter_latest/gelbooru/` 真实 Gelbooru Flutter 基准截图仍缺失，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与文件

参照已完成的 `NSH-21` AIBooru R230 隔离模板（`group_aibooru_r230/`），本轮产物全部落在独立目录 `nsh/migration/screenshots/group_gelbooru_r236/`（未修改原 `group_gelbooru/`、未触碰任何共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_gelbooru_r236/nsh.json`
   - 使用零依赖 `resolve.alias` shim（`"nsh-m3": "./nsh-m3.shim.tsx"`），规避 `nsh-m3@0.3.3` 在 `.nsh` 缓存下的 `File exists (os error 17)` 锁冲突。
2. `nsh/migration/screenshots/group_gelbooru_r236/nsh-m3.shim.tsx`
   - 补齐 Gelbooru 页面所需的 `ThemeProvider`、`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`SearchBar`、`Divider`、`NavigationRail`、`NavigationRailItem`、`NavigationBar`、`NavigationBarItem` 与 `M3` 导出，内置由 Dart 真源 `0xFF0E7490`（`#0E7490`）派生的 `DARK_SCHEME` / `LIGHT_SCHEME`。
   - 修正 `SearchBar` shim 使用 `Text`（因 NSH 0.11 无 `TextInput` 导出）；移除 `ThemeProvider` 渲染期 `signal.set` 副作用。
3. `nsh/migration/screenshots/group_gelbooru_r236/GelbooruRealParity.tsx`
   - 将 `ThemeProvider` `render={(scheme) => ...}` 改为直接响应式 `children` 并连接 `isDark()` 到 `DARK_SCHEME` / `LIGHT_SCHEME`。
   - 移动端网格计算宽度对齐 `293pt`（`586px @2x`，贴合 Flutter `585×1209`）。
   - 将隐藏状态切换条从 `top: 0, right: 0` 移至 `bottom: 66, left: 4`，避免遮挡顶栏 `site-action-layout`（瀑布流/信息流切换）点击热区。
4. `nsh/migration/screenshots/group_gelbooru_r236/GelbooruRealParity.test.tsx`
   - 将移动端测试视口从 `390×806` 调整为 `293×604`（`@2x` = **`586×1208`**，对齐 Flutter `585×1209`）；桌面端保持 `960×604`（`@2x` = **`1920×1208`**）。
5. `nsh/migration/screenshots/group_gelbooru_r236/nsh/`（7 张 `Dec 31 07:29` 新鲜截图）：
   - `gelbooru_desktop_dark_latest.png` (`1920×1208`, 306,999 B)
   - `gelbooru_desktop_dark_empty.png` (`1920×1208`, 155,128 B)
   - `gelbooru_desktop_dark_score.png` (`1920×1208`, 277,387 B)
   - `gelbooru_desktop_dark_random.png` (`1920×1208`, 271,864 B)
   - `gelbooru_desktop_light_latest.png` (`1920×1208`, 264,278 B)
   - `gelbooru_mobile_dark_latest.png` (`586×1208`, 120,994 B)
   - `gelbooru_mobile_light_latest.png` (`586×1208`, 119,978 B)
6. `nsh/migration/screenshots/group_gelbooru_r236/compare/`（2 张诊断四联图，**仅同原型 Safebooru 参考，非真实 Gelbooru 基线**）：
   - `gelbooru_vs_safebooru_ref_desktop_4panel.png`
   - `gelbooru_vs_safebooru_ref_mobile_4panel.png`

## 2. 执行命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status`（带本地网络访问）→ `exit_code: 0`（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
- **Zeron MCP `run_command`（`glow-air`）**：
  `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_gelbooru_r236 && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.local/bin/nsh test --target macos --offline GelbooruRealParity.test.tsx`
  - 首轮（缺 `TextInput` 导出）→ `exitCode: 1`
  - 次轮（缺 `M3` 导出）→ `exitCode: 1`
  - 三轮（隐藏 `toggle-theme` 条位于 `top: 0, right: 0` 遮挡 `site-action-layout`）→ `exitCode: 1`
  - **终轮 → `exitCode: 0`（`✓ 2 tests: 2 passed, 0 failed (6.5s)`，总耗时 `6762ms`）**
- **诊断四联图对比**：
  - 注：当前 shell `PATH` 下无 `uv`（`exit_code: 127`），已改用本地托管 `python3`（内置 Pillow）运行 `nsh/migration/tools/compare_parity.py` → **`exit_code: 0`**：
    - Desktop（`safebooru_dark_latest.png` vs `gelbooru_desktop_dark_latest.png`）：**`MAE=55.38, Match(<=12)=22.0%`**
    - Mobile（`safebooru_dark_latest.png` vs `gelbooru_mobile_dark_latest.png`）：**`MAE=55.00, Match(<=12)=20.8%`**

## 3. 目检差异与问题记录

1. **真实基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/gelbooru/` 目录仍不存在。同原型 Safebooru 参考图为「空结果搜索页（`0 results / No posts`）」，而 NSH 预览为「有内容的 Gelbooru Booru 首页 + 顶部 `NavigationRail`/评级筛选条」，因此诊断 `MAE / Match` 不可作为真实 Gelbooru 还原度验收依据。
2. **移动端 `586×1208` 实测目检通过**：5 项底部 `NavigationBar`（`首页 / 搜索 / 收藏 / 下载 / 我的`）无裁切；双列卡片贴合 `293pt` 宽度且无右侧大面积留白；`G` / `S` 评级角标清晰；评级筛选 Chip 横滑正常。
3. **浅色模式 shim 局限（待真实 `nsh-m3@0.3.3` 验证）**：`gelbooru_desktop_light_latest.png` 中外层 `surface` 与主文字已切到浅色，但 shim 内部组件因未通过 Context 订阅 `currentDark`，`NavigationRail` / `Card` / `SearchBar` / `Chip` 仍保留深色底色；合入或实跑真实 `nsh-m3@0.3.3` 时需复核暗亮色切换。
4. **R27 原 `group_gelbooru/GelbooruRealParity.tsx` 隐藏条遮挡发现**：原文件隐藏切换条在 `top: 0, right: 0` 叠加于 `site-action-layout` 之上，建议 `coordinator` 合入时一并移出顶栏热区，并补传 `appearance` 给 `ThemeProvider`。

## 4. 禁改边界核查

- 仅写入独立目录 `nsh/migration/screenshots/group_gelbooru_r236/` 及本只追加交接文件。
- 未修改 `group_gelbooru/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。
