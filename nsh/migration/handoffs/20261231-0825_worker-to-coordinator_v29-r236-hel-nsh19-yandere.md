# Handoff: V29-R236-HEL-NSH-19 (`NSH-19` Yande.re 隔离适配、离线构建与诊断四联图)

- **时间**: 2026-12-31 08:25 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-19`
- **方向**: worker (`@group-yandere`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-19 - 多站点适配-Yandere-UI-适配与基准截图验收.md`（`ordinal: 19000`，依赖 `NSH-13` / `NSH-14`，状态保持 `In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（隔离目录零依赖 shim 已通过 `nsh check --offline` 与 `nsh build --offline`；因 (1) `flutter_latest/yandere/` 真实 Flutter 基线缺失，(2) Zeron IPC 未监听且 Paseo daemon 未运行导致无法在无沙箱环境跑 `nsh test --target macos --offline` 采集新鲜截图，严格**不标 `VERIFIED`**）

## 1. 本轮新增独立目录与文件

全部产物隔离落在 `nsh/migration/screenshots/group_yandere_r236/`，未修改 `group_yandere/`、未修改任何共享热点文件、未重启应用、未改系统设置、未执行 `git commit`：

1. `nsh/migration/screenshots/group_yandere_r236/nsh.json`
   - 改用零依赖 `resolve.alias` shim 架构（参照已完成的 `group_aibooru_r230/`），避开 `nsh-m3: 0.3.3` 在 `.nsh` 缓存/锁下的冲突。
2. `nsh/migration/screenshots/group_yandere_r236/nsh-m3.shim.tsx`
   - 参照 `group_aibooru_r230/nsh-m3.shim.tsx` 补齐 `ColorRole`、`NavigationRail`/`NavigationRailItem`、`NavigationBar`/`NavigationBarItem`、`secondaryContainer`/`onSecondaryContainer`/`tertiaryContainer`/`onTertiaryContainer`/`errorContainer`/`onErrorContainer` 及 `IconButton`/`Button`/`Chip` 属性。
3. 复用复制自 `group_yandere/` / `group_aibooru_r230/`：`App.tsx` (1 行)、`yandere_preset.ts`、`YandereRealParity.tsx`、`YandereRealParity.test.tsx`、`tsconfig.json`、`assets/`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`。
4. 诊断四联图（**仅同原型 Safebooru 参考，非真实 Yande.re 基线**）：
   - `nsh/migration/screenshots/group_yandere_r236/compare/yandere_vs_safebooru_ref_desktop_4panel.png`
   - `nsh/migration/screenshots/group_yandere_r236/compare/yandere_vs_safebooru_ref_mobile_4panel.png`

## 2. 执行命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`** |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command ...` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `nsh test --target macos --offline YandereRealParity.test.tsx`（沙箱无网络） | `1` | `open("./YandereRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| `nsh test --target macos --offline YandereRealParity.test.tsx`（`RequiresNetworkAccess: true`） | `1` | Seatbelt 沙箱拦截 macOS Host XPC：`IORegisterForSystemPower failed` / `com.apple.hiservices-xpcservice: Connection invalid`（60s 超时） |
| `paseo --host 127.0.0.1:6767 workspace create ...`（备用） | `1` | `DAEMON_NOT_RUNNING: Cannot connect to daemon at 127.0.0.1:6767` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target nsh check --offline && nsh build --offline`（`group_yandere_r236/`） | **`0`** | `✓ No type errors in .` / `✓ Built App.tsx into .nsh/out (318.7 KB js, 429.0 KB bytecode, 4 assets, 85ms)` |
| 静态卫生核查（`YandereRealParity.tsx` + `group_yandere_r236/*.{ts,tsx}`） | **`0`** | `CLEAN: 0 hex`、`CLEAN: 0 numberOfLines`、`CLEAN: 0 <svg>`、`nsh/workbench/App.tsx` = 555 行（`<= 600`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（桌面诊断） | **`0`** | **`MAE=45.10, Match(<=12)=28.6%`**（vs `flutter_latest/safebooru/desktop/safebooru_dark_latest.png`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（移动诊断） | **`0`** | **`MAE=39.25, Match(<=12)=42.8%`**（vs `flutter_latest/safebooru/mobile/safebooru_dark_latest.png`） |

## 3. 阻塞项与剩余步骤

1. **无沙箱 GUI 执行器未监听（阻塞本轮新鲜 NSH 截图）**：
   - Zeron engine 在跑但 IPC（`127.0.0.1:27654`）未监听；Paseo daemon（`127.0.0.1:6767`）未启动。按规则未擅自重启应用/守护进程。
   - 待 Zeron IPC 或 Paseo 恢复后，可直接复用已通过构建的 `nsh/migration/screenshots/group_yandere_r236/` 运行：
     `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline YandereRealParity.test.tsx`
2. **真实 Flutter 基线缺失（AC #1 / AC #4 核心阻塞）**：
   - `nsh/migration/screenshots/flutter_latest/yandere/` 目录仍不存在。上述诊断四联图用的是既有 `group_yandere/nsh/`（Dec 28）对比同原型 `flutter_latest/safebooru/`（空结果搜索页），不能作为真实 Yande.re `MAE/Match` 验收。
3. **共享热点文件待 `coordinator` 统一合入**：
   - `PtiloSiteGlyph.tsx` 补齐 `_gSiteYandere`、`site_archetype_config.ts` 补齐 Yande.re 预设、`PtiloSiteHomeView.tsx` 迁至 `nsh-m3@0.3.3` 并修复 `293pt` 移动端底栏溢出与分页条叠压。

## 4. 禁改边界核查

`git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` 仅见任务前既有的 `M flutter/modules/module_prisma/lib/module_prisma.dart`、`? vendor/ptilo`、`? vendor/rossi`。本轮未触碰任何共享热点文件。
