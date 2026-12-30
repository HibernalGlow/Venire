# Handoff: V29-R230-HEL-NSH21 (`NSH-21` AIBooru 实机验证与 R230 隔离四联图对照)

- **时间**: 2026-12-31 04:03 (+09:00)
- **轮次标记**: `V29-R230-HEL-NSH21`
- **方向**: worker (`@group-aibooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`（`ordinal: 21000`，依赖 `NSH-13` / `NSH-14`，原状态 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（本轮已在 `glow-air` 通过 Zeron MCP 真实跑通 `nsh test --target macos --offline` 2/2 通过并产出 10 张新鲜截图与诊断四联图；因 `nsh/migration/screenshots/flutter_latest/aibooru/` 真实 AIBooru Flutter 基准截图仍缺失，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与文件

为遵守并行隔离与不覆盖原则，本轮产物全部落在独立目录 `nsh/migration/screenshots/group_aibooru_r230/`（未修改原 `group_aibooru/`、未触碰任何共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_aibooru_r230/nsh.json`
   - 改用零依赖 `resolve.alias` shim 架构（复用 `group_recommend_shell_real/` 模板），避开 `nsh-m3: 0.3.3` 在 `.nsh` 缓存/锁下的 `error File exists (os error 17)`。
2. `nsh/migration/screenshots/group_aibooru_r230/nsh-m3.shim.tsx`
   - 补齐 `Badge` / `Button` / `ButtonGroupItem` / `Chip` 的 `testID` 透传与 `errorContainer` / `onErrorContainer` 色彩角色；
   - 按 `size="extraSmall"` 与窄屏 `293pt` 视口收紧按钮与 `Chip` 内边距，使移动端 `toggle-compact` 与 `rating-filter-E` 全部在屏可点。
3. `nsh/migration/screenshots/group_aibooru_r230/AibooruRealParity.tsx`
   - 仅微调控制条移动端 `paddingHorizontal` 与 `gap`（其余 UI 逻辑与 `group_aibooru/` 保持一致）。
4. `nsh/migration/screenshots/group_aibooru_r230/nsh/`（10 张 `Dec 31 04:02` 新鲜截图）：
   - `aibooru_desktop_dark_latest.png` (546,112 B)
   - `aibooru_desktop_dark_day_dated.png` (498,310 B)
   - `aibooru_desktop_dark_random.png` (489,215 B)
   - `aibooru_desktop_dark_empty.png` (122,020 B)
   - `aibooru_desktop_dark_tag_limit.png` (528,144 B)
   - `aibooru_desktop_light_latest.png` (489,065 B)
   - `aibooru_desktop_energy_dark_latest.png` (488,808 B)
   - `aibooru_desktop_energy_light_latest.png` (489,324 B)
   - `aibooru_mobile_dark_latest.png` (194,761 B)
   - `aibooru_mobile_energy_light_latest.png` (195,441 B)
5. `nsh/migration/screenshots/group_aibooru_r230/compare/`（2 张诊断四联图，**仅同原型 Safebooru 参考，非真实 AIBooru 基线**）：
   - `aibooru_vs_safebooru_ref_desktop_4panel.png`
   - `aibooru_vs_safebooru_ref_mobile_4panel.png`

## 2. 执行命令与退出码

- `zeron status` → `exit_code: 0`（`Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`）
- 沙箱 `client:run_command` 跑 `group_aibooru` 原 `nsh.json`（含 `"nsh-m3": "0.3.3"`）→ `exit_code: 1`（`error File exists (os error 17)`）
- 沙箱 `client:run_command` 跑 `group_aibooru_r230`（zero-dep shim）→ `nsh-macos-host` 在 Seatbelt 沙箱被拦截（`IORegisterForSystemPower failed` / `com.apple.hiservices-xpcservice: Connection invalid`），已终止进程并改走 Zeron MCP。
- **Zeron MCP (`glow-air`) 跑 `nsh test --target macos --offline AibooruRealParity.test.tsx`**（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - 首轮（补 `testID` 前）→ `exitCode: 1`（`no pressable view matches id:site-home-tab-day` / `id:toggle-theme`）
  - 次轮（补 `testID` 后）→ `exitCode: 1`（1/2 通过，移动端 `id:toggle-compact` 溢出屏外）
  - 三轮（`extraSmall` 紧凑化后）→ `exitCode: 1`（1/2 通过，移动端 `id:rating-filter-E` 溢出屏外）
  - **终轮（收紧控制条 `padding/gap` 后）→ `exitCode: 0`（`✓ 2 tests: 2 passed, 0 failed (10.5s)`）**
- **诊断四联图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）→ `exitCode: 0`**：
  - Desktop（vs `flutter_latest/safebooru/desktop/safebooru_dark_latest.png`）：**`MAE=32.64, Match(<=12)=49.1%`**
  - Mobile（vs `flutter_latest/safebooru/mobile/safebooru_dark_latest.png`）：**`MAE=37.41, Match(<=12)=44.0%`**

## 3. 目检差异与共享层待修项（供 `coordinator` 合入）

1. **真实基线缺失（核心阻塞）**：`nsh/migration/screenshots/flutter_latest/aibooru/` 目录不存在；Safebooru 参考图为「空结果搜索页（`0 results / No posts`）」，而 NSH 预览为「有内容的 Booru 首页 + 顶部控制条」，因此诊断 `MAE / Match` 不代表真实 AIBooru 还原度。
2. **共享 `PtiloSiteHomeView.tsx` 移动端实测缺陷（四联图目检实证）**：
   - `293pt`（`585px @2x`）视口下，底部 Dock 左右溢出裁切（左侧「首页」裁成「页」，右侧「我的」裁成「我」）；
   - 卡片宽仍偏窄且单列靠左排布，右侧留白明显；
   - 分页条（`上一页 / 第 1 / 3 页 / 下一页`）与底部 Dock 存在轻微叠压。
3. **本轮 R230 隔离层已通过**：`_gSiteAibooru` 图标、5 项声明式 Tab（`最新/日榜/周榜/月榜/随机`）、`G/S/Q/E` 评级筛选、4 项 AI 模型标签筛选、空态与重置恢复、`HTTP 422 · tag_limit` 横幅与恢复、Indigo/Energy Dark/Light 切换及移动端双尺寸用例全部通过。

## 4. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → 仅见任务前既有的 `? vendor/ptilo` 与 `? vendor/rossi`，本轮未修改任何共享热点文件，未重启应用、未改系统设置、未执行 `git commit`。
