# Handoff: V29-R238C-HEL-NSH-18 (`NSH-18` Danbooru 隔离目录准备、shim 类型修复、验证实测与阻塞回执)

- **时间**: 2026-12-31 09:52 (+09:00)
- **轮次标记**: `V29-R238C-HEL-NSH-18`
- **方向**: worker (`@multi-site-danbooru`) → `coordinator`
- **任务卡**: `backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`（`ordinal: 18000`，`priority: high`，依赖 `NSH-13` / `NSH-14`，`status: In Progress`）
- **状态**: **`PARTIAL` / `BLOCKED`**（严格**不标 `VERIFIED`**）

## 1. 阻塞原因

1. **缺失真实 Flutter Danbooru 基线截图（AC #1 / AC #4 核心阻塞）**：
   - `nsh/migration/screenshots/flutter_latest/danbooru/` 不存在（检索全目录 `nsh/migration/screenshots/` 均无任何 Danbooru Flutter 真实基线截图）。
   - `nsh/migration/screenshots/group_multisite_danbooru_real/flutter/` 与 `compare/` 均为空。
   - 按验收要求，未将同原型 `safebooru` 基线混作 Danbooru 真实基线；未运行 `compare_parity.py`，未伪造 `MAE` / `Match(<=12)`。
2. **Zeron IPC 未监听 + 沙箱拦截 macOS Host XPC**：
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`**）。
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）。
   - 沙箱默认模式运行 `nsh test --target macos --offline DanbooruRealParity.test.tsx` → `exit_code: 1`（`open("./DanbooruRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`，`0 passed, 2 failed`, `328ms`）。
   - 授权网络后（`RequiresNetworkAccess: true`）复跑同一命令，`nsh-macos-host` 可启动但受 macOS 沙箱 XPC 限制无法连接 dev server，桌面用例在 60s 超时后终止：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.` / `the host did not connect in 60 s`。
   - 遵守「不主动重启应用、不打开新标签、不修改系统设置」，未重启 Zeron 或开启新的 Paseo 会话。

## 2. 本轮独立隔离目录与改动（未覆盖并行工作）

全部产物隔离在 `nsh/migration/screenshots/group_danbooru_r238c/`（未改动 `group_multisite_danbooru_real/`、`group_danbooru_r236/` 或任何共享热点文件）：

- 复制并隔离 `nsh/migration/screenshots/group_danbooru_r238c/`（含 `App.tsx`、`DanbooruRealParity.tsx`、`DanbooruRealParity.test.tsx`、`assets/`、`nsh-m3-icons.shim.ts`、`nsh-m3.shim.tsx`、`tsconfig.json`、`venire-ptilo-native.mock.ts` 及空 `nsh/`、`compare/` 目录）。
- 更新 `nsh/migration/screenshots/group_danbooru_r238c/nsh.json`：`name` 设为 `VenireDanbooruParityR238C`，`id` 设为 `io.github.hibernalglow.venire.danbooru.r238c`。
- **修复类型错误** `nsh/migration/screenshots/group_danbooru_r238c/nsh-m3.shim.tsx`（第 384 行）：将 `glyphMap: Record<string, string>` 改为 `Record<string, typeof AppGlyphs.sparkle>`，消除上一轮 `r236` `nsh check` 报告的 `nsh-m3.shim.tsx` `Glyph` vs `string` 错误。

## 3. 执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（cwd: `group_danbooru_r238c`） | `1` | `nsh-m3.shim.tsx` 本身 **0 错误**；仅余跨目录引用 `packages/venire-ui/src/` 的 4 处 `TS2307: Cannot find module 'nsh-m3'` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`（沙箱默认，cwd: `group_danbooru_r238c`） | `1` | `cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed`, `328ms`） |
| 同上（`RequiresNetworkAccess: true`，cwd: `group_danbooru_r238c`） | 终止 (`9`) | `nsh-macos-host` 因沙箱拦截 `com.apple.hiservices-xpcservice` 与 `IORegisterForSystemPower` 在 60s 内无法连回 dev server，已主动终止 |
| `python3`（静态规范检查 + PIL 既有截图核查） | `0` | 见第 4 节 |

## 4. 静态规范检查与既有截图尺寸

- **静态规范检查**：
  - `group_danbooru_r238c/DanbooruRealParity.tsx`: `lines=138, hex=0, numberOfLines=0, svg=0`
  - `group_danbooru_r238c/DanbooruRealParity.test.tsx`: `lines=118, hex=0, numberOfLines=0, svg=0`
  - `group_danbooru_r238c/nsh-m3.shim.tsx`: `lines=465, hex=48, numberOfLines=0, svg=0`（shim 令牌色表）
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`: `lines=660, hex=0, numberOfLines=0, svg=0`
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`: `lines=429, hex=0, numberOfLines=0, svg=0`
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`: `lines=274, hex=0, numberOfLines=0, svg=0`
- **既有旧版截图（`group_multisite_danbooru_real/nsh/`）**：
  - `danbooru_desktop_dark_day_dated.png`: `1920x1208 RGBA (491701 B)`
  - `danbooru_desktop_dark_latest.png`: `1920x1208 RGBA (475246 B)`
  - `danbooru_desktop_light_day.png`: `1920x1208 RGBA (485300 B)`
  - `danbooru_mobile_dark_latest.png`: `780x1548 RGBA (378237 B)`（比例非 `585x1209`）
- **同原型参考（未混作 Danbooru 基线）**：
  - `flutter_latest/safebooru/desktop/safebooru_dark_latest.png`: `1920x1209 RGBA (151900 B)`
  - `flutter_latest/safebooru/mobile/safebooru_dark_latest.png`: `585x1209 RGBA (62800 B)`

## 5. 禁改边界核查

- `git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` 仅见原有未跟踪子模块 `? vendor/ptilo`、`? vendor/rossi`。
- 未修改任何共享热点文件，未执行 `git commit`。

## 6. 剩余步骤（需调度者/非沙箱宿主机完成）

1. 在实机 Ptilo 切换至 `Danbooru` 站点补采真实基线截图至 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`（桌面 `1920×1209`、移动 `585×1209`）。
2. 在 Zeron IPC 恢复监听或非沙箱宿主机终端执行：
   `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_danbooru_r238c && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`
3. 运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成桌面与移动四联图，回报 `MAE`、`Match(<=12)` 与差异，达标后再评估 `NSH-18` `VERIFIED`。
