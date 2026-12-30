# Handoff: V29-R236-HEL-NSH-24 (`NSH-24` Safebooru 隔离验证与 R236 四联图复核)

- **时间**: 2026-12-31 08:20 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-24`
- **方向**: worker (`@group-safebooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`（`ordinal: 24000`，依赖 `NSH-13` / `NSH-14`，原状态 `To Do`）
- **状态**: **`PARTIAL` / `BLOCKED`**（本轮已在独立目录 `group_safebooru_r236/` 完成零依赖 `nsh-m3` shim 适配、静态合规审计、`nsh test` 契约单测 1/1 通过，并产出双端 R236 四联图；因 `zeron` IPC 未监听且沙箱拦截 `nsh-macos-host`，未完成本轮新鲜 NSH 实机截图，且现有四联图 `Match(<=12)` 均低于 `95%`，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与产物

全部产物隔离于 `nsh/migration/screenshots/group_safebooru_r236/`（未修改原 `group_safebooru/`、未触碰共享热点文件、未执行 `git commit`）：

1. `nsh/migration/screenshots/group_safebooru_r236/nsh.json`
   - 改用零依赖 `resolve.alias`（`"nsh-m3": "./nsh-m3.shim.tsx"`），避免 `nsh-m3@0.3.3` 在 `.nsh` 缓存/锁下的 `os error 17`。
2. `nsh/migration/screenshots/group_safebooru_r236/App.tsx`
   - 补齐 `export { default } from "./SafebooruRealParity";` 入口。
3. `nsh/migration/screenshots/group_safebooru_r236/nsh-m3.shim.tsx`（560 行）
   - 完整实现 `SafebooruRealParity` 与 `SafebooruComponents` 依赖的 `ThemeProvider`（支持 `dark`/`light`/`energy`）、`NavigationRail`/`NavigationRailItem`、`NavigationBar`/`NavigationBarItem`、`SearchBar`、`Badge`、`Button`、`ButtonGroup`/`ButtonGroupItem`、`Card`、`Chip`、`Divider` 及 `M3` 导出。
4. `nsh/migration/screenshots/group_safebooru_r236/SafebooruRealParity.tsx`（508 行）
   - 仅向 `<ThemeProvider>` 补传 `appearance={themeConfig().isDark ? "dark" : "light"}`，确保 `dark`/`light`/`energy` 三态可区分。
5. `nsh/migration/screenshots/group_safebooru_r236/SafebooruRealParity.test.tsx`（183 行）
   - 追加 `293×605` 逻辑分辨率（`@2x = 586×1210`，对齐 Flutter `585×1209` 移动基准）的 `latest` 与 `empty` 双态截图用例。
6. **R236 四联图输出**（`nsh/migration/screenshots/group_safebooru_r236/compare/`）：
   - `r236_safebooru_desktop_4panel.png`（`7740×1265`）
   - `r236_safebooru_mobile_4panel.png`（`2400×1265`）

## 2. 执行命令、退出码与实测结果

| 命令 | 目录 / 环境 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | Venire root | **`0`** | `Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`**（未主动重启 Zeron） |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `group_safebooru_r236` | **`0`** | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh check --offline` | `group_safebooru_r236` | **`1`** | `tsconfig.json` 未映射 `nsh-m3` 类型路径导致 TS2307 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline SafebooruRealParity.test.tsx`（补 `M3` 后，无网） | `group_safebooru_r236` | **`1`** | 契约单测 **1/1 passed (0ms)**；UI 用例因沙箱禁止监听 dev server 报错 `Operation not permitted (os error 1)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline SafebooruRealParity.test.tsx`（允许回环） | `group_safebooru_r236` | **`1`** | 契约单测 **1/1 passed (3ms)**；`nsh-macos-host` 被 Seatbelt 拦截（`IORegisterForSystemPower failed` / `com.apple.hiservices-xpcservice: Connection invalid`），60s 超时 |
| `python3 nsh/migration/tools/compare_parity.py ...`（注：`uv` 在当前 PATH 未找到，`command not found` 退出 `127`，改用预装 Pillow 的 `python3`） | Venire root | **`0`** | Desktop: **`MAE=8.59, Match(<=12)=72.5%`**；Mobile: **`MAE=9.62, Match(<=12)=79.8%`** |
| `group_safebooru_r236/` 静态合规审计 | Python 3 | **`0`** | `SafebooruComponents.tsx`(390行) / `SafebooruRealParity.tsx`(508行) / `SafebooruRealParity.test.tsx`(183行)：`hex=0, nol=0, svg=0, bal=(0,0,0)`；`safebooru_contract.ts`(210行) 仅含种子色配置 |

## 3. 原图、四联图路径与目检差异

- **真实 Flutter 基线（已存在）**：
  - Desktop: `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png`（`1920×1209`）
  - Mobile: `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png`（`585×1209`）
- **本轮对照 NSH 现存探针截图**（`nsh-macos-host` 沙箱拦截前最新）：
  - Desktop: `nsh/migration/screenshots/safebooru_24r3_probe/round2/nsh/desktop.png`（`1920×1210`）
  - Mobile: `nsh/migration/screenshots/safebooru_24r3_probe/round2/nsh/mobile.png`（`586×1210`）
- **四联图输出**：
  - `nsh/migration/screenshots/group_safebooru_r236/compare/r236_safebooru_desktop_4panel.png` → **`MAE=8.59, Match(<=12)=72.5%`**
  - `nsh/migration/screenshots/group_safebooru_r236/compare/r236_safebooru_mobile_4panel.png` → **`MAE=9.62, Match(<=12)=79.8%`**
- **目检核心差异**：
  1. **桌面端**：Flutter 基线为带完整侧栏（站点头、工作区气泡、底栏快捷条）与搜索框/筛选胶囊行（`Safebooru / Latest / General / Filter`）的 `0 results / No posts` 空态页；NSH `round2` 探针仅呈现精简 `NavigationRail` + `最新 / 最高分` 顶栏，主体为空白。
  2. **移动端**：Flutter 基线含顶部操作图标组、搜索框、筛选胶囊行、悬浮气泡徽标（`2`）与胶囊形底部 Dock；NSH `round2` 探针缺搜索框与筛选行，且底部 Dock 在 `586×1210` 下左右裁切（「首页」裁为「页」，「我的」裁为「我」）。

## 4. 阻塞项与后续步骤

1. **宿主 IPC 未就绪**：当前 `zeron` 引擎运行中但未监听 `127.0.0.1:27654`（按约束未主动重启应用）。待宿主恢复 Zeron IPC 后，在 `nsh/migration/screenshots/group_safebooru_r236/` 直接执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SafebooruRealParity.test.tsx
   ```
   即可产出 `group_safebooru_r236/nsh/` 下全套新鲜截图（含 `293×605` 等比移动端与 `empty` 同态图），再重跑 `compare_parity.py`。
2. **像素对齐差距**：需将 `PtiloSiteHomeView` / `SafebooruRealParity` 对齐 Flutter 真实搜索页结构（搜索栏 + 筛选胶囊行 + 工作区侧栏/胶囊 Dock 防裁切），并将双端 `Match(<=12)` 推进至 `>= 95%`。

## 5. 边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/ nsh/migration/screenshots/group_safebooru/` → 仅见既有状态（`M flutter/modules/module_prisma/lib/module_prisma.dart`、`? vendor/ptilo`、`? vendor/rossi`），本轮未修改任何共享热点文件、未改动原 `group_safebooru/`、未改系统设置、未重启应用、未打开新标签、未执行 `git commit`。
