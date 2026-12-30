# Handoff: V29-R236-HEL-NSH-18 (`NSH-18` Danbooru 隔离目录准备、验证尝试与阻塞回执)

- **时间**: 2026-12-31 08:18 (+09:00)
- **轮次标记**: `V29-R236-HEL-NSH-18`
- **方向**: worker (`@multi-site-danbooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`（`ordinal: 18000`，`priority: high`，依赖 `NSH-13` / `NSH-14`，`status: In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（严格**不标 `VERIFIED`**）

## 1. 阻塞原因

1. **缺失真实 Flutter Danbooru 基线截图（AC #1 / AC #4 核心阻塞）**：
   - `nsh/migration/screenshots/flutter_latest/danbooru/` 不存在（`flutter_latest/` 仅含 `anime_pictures`、`ptilo`、`realbooru`、`rule34`、`safebooru`、`wallhaven`）。
   - `nsh/migration/screenshots/group_multisite_danbooru_real/flutter/` 与 `compare/` 均为空。
   - 按严格验收要求，不将同原型 `safebooru` 空搜索页混作 Danbooru 真实基线；未伪造 `MAE` / `Match(<=12)`。
2. **Zeron IPC 未监听 + Seatbelt 沙箱拦截 macOS Host**：
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`**）。
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`（`neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）。
   - 沙箱内运行 `nsh test --target macos --offline DanbooruRealParity.test.tsx` → `exit_code: 1`（`cannot start a dev server: Operation not permitted (os error 1)`，2 个用例均被阻止）。
   - 遵守「不主动重启应用、不打开新标签、不修改系统设置」，未擅自重启 Zeron 或打开新的 Paseo 标签。

## 2. 本轮新增独立目录与文件（未覆盖并行工作）

全部新产物隔离在 `nsh/migration/screenshots/group_danbooru_r236/`（未修改 `group_multisite_danbooru_real/`、未触碰任何共享热点文件）：

- `nsh/migration/screenshots/group_danbooru_r236/nsh.json`（`io.github.hibernalglow.venire.danbooru.r236`，零依赖 `resolve.alias` shim）
- `nsh/migration/screenshots/group_danbooru_r236/nsh-m3.shim.tsx`（复用 `group_aibooru_r230/` 改进版：透传 `testID`、`errorContainer`/`onErrorContainer`、`extraSmall` 紧凑内边距）
- `nsh/migration/screenshots/group_danbooru_r236/nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`tsconfig.json`、`App.tsx`、`assets/`
- `nsh/migration/screenshots/group_danbooru_r236/DanbooruRealParity.tsx`（138 行，`hex=0`、`numberOfLines=0`、`svg=0`）
- `nsh/migration/screenshots/group_danbooru_r236/DanbooruRealParity.test.tsx`（118 行，桌面 `960×604` → `1920×1208`；移动 `293×604` → `586×1208`，对齐 `585×1209` 目标比例；覆盖 Dark/Light/Energy、`G/Q/E/S` 评级筛选、分页、错误/重试、日/周/月/随机 Tab 与日期芯片）

## 3. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`（cwd: `group_danbooru_r236`） | `1` | `open("./DanbooruRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed`, `258ms`） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（cwd: `group_danbooru_r236`） | `1` | `nsh-m3.shim.tsx(384-391)` `Glyph` vs `string` 类型不匹配，及跨目录引用 `packages/venire-ui` 时的 `TS2307: Cannot find module 'nsh-m3'` |
| `python3`（PIL 尺寸核查 + 静态规范检查） | `0` | 见第 4 节 |

## 4. 既有截图与静态规范核查

- **`group_multisite_danbooru_real/nsh/`（旧版 `2026-12-27`，已过期）**：
  - `danbooru_desktop_dark_latest.png`: `1920×1208` RGBA (475,246 B)
  - `danbooru_desktop_dark_day_dated.png`: `1920×1208` RGBA (491,701 B)
  - `danbooru_desktop_light_day.png`: `1920×1208` RGBA (485,300 B)
  - `danbooru_mobile_dark_latest.png`: `780×1548` RGBA (378,237 B) — 尺寸不符合 `585×1209`
- **参考 `flutter_latest/safebooru/`**：desktop `1920×1209` (151,900 B)、mobile `585×1209` (62,800 B) — 仅作同原型参考，未混作 Danbooru 验收基线。
- **静态规范检查（`lines <= 1000`、`hex=0`、`numberOfLines=0`、`svg=0`）**：
  - `DanbooruRealParity.tsx`: 138 行, hex=0, numberOfLines=0, svg=0
  - `DanbooruRealParity.test.tsx`: 118 行, hex=0, numberOfLines=0, svg=0
  - `PtiloSiteHomeView.tsx`: 660 行, hex=0, numberOfLines=0, svg=0
  - `site_archetype_config.ts`: 429 行, hex=0, numberOfLines=0, svg=0
  - `PtiloSiteGlyph.tsx`: 274 行, hex=0, numberOfLines=0, svg=0
  - `nsh-m3.shim.tsx`: 465 行（shim 色彩映射表含 48 个 hex 常量）

## 5. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` 仅见任务前既有状态：`M flutter/modules/module_prisma/lib/module_prisma.dart`、`? vendor/ptilo`、`? vendor/rossi`。
- 未修改共享热点文件、未修改 `group_multisite_danbooru_real/`、未执行 `git commit`。

## 6. 剩余步骤（待调度者/非沙箱宿主机执行）

1. 在实机 Ptilo 切换至 `Danbooru` 站点补采真实基线截图至 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`（桌面 `1920×1209`、移动 `585×1209`）。
2. 在 Zeron IPC 恢复监听后（或非沙箱宿主机终端），执行：
   `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_danbooru_r236 && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成桌面/移动四联图并回报 `MAE`、`Match(<=12)` 与差异，达标后再评估 `NSH-18` `VERIFIED`。
