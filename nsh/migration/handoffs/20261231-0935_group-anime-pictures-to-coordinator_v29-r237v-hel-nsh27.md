# Handoff: group-anime-pictures → coordinator (V29-R237V-HEL-NSH-27)

- **Task ID**: `NSH-27` (`[多站点适配] Anime-Pictures UI 适配与 Flutter 基准截图验收`, `ordinal: 27000`)
- **Timestamp**: `2026-12-31T09:35:00+09:00`
- **Status**: `PARTIAL` / `BLOCKED`（**缺真实 Anime-Pictures Flutter 基线与非沙盒测试宿主截图，未标记 `VERIFIED`**）
- **Modified / Added Files**:
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh.json`（改为零依赖 `resolve.alias` shim，移除 `"dependencies": { "nsh-m3": "0.3.3" }`）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh-m3.shim.tsx`（新增，对齐 `group_recommend_shell_real/nsh-m3.shim.tsx`，补齐 `NavigationRail`/`NavigationRailItem`/`NavigationBar`/`NavigationBarItem` 与 `Button` 禁用态等）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh-m3-icons.shim.ts`（新增，与 `group_recommend_shell_real` 一致）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_{desktop_latest,desktop_score,mobile_latest}_4panel.png`（本轮用 `uv run --no-project --with pillow python` 重跑复核，严格标注 `REF-ONLY`）
  - `nsh/migration/handoffs/20261231-0935_group-anime-pictures-to-coordinator_v29-r237v-hel-nsh27.md`（本文件，仅追加）
- **Forbidden Paths Untouched**: `App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`；未执行 `git commit`。

## 1. 本轮进展（解除 R26 `UNRESOLVED_IMPORT` 阻塞）

1. **基线与源码核对**：
   - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart` 确认 Anime-Pictures 为 QuickJS `booru` 原型站点（`sorts: ["date_desc","date_asc","score_desc"]`、`contentTypes: ["illustration"]`、`capabilities: ["getNavigation","search","getDetail","buildWebLinks"]`）。
   - `nsh/migration/screenshots/flutter_latest/anime_pictures/desktop/` 与 `mobile/` 当前均为空目录（**0 张 PNG**）。
   - 既有隔离 harness `nsh/migration/screenshots/group_multisite_anime_pictures_real/` 已在 R26 完成 `nsh-m3@0.3.3` 组件复用与硬编码清零，但因 `nsh.json` 声明了未离线安装的 `"dependencies": { "nsh-m3": "0.3.3" }` 报 `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`。
2. **零依赖离线 shim 修复**：
   - 参考 `nsh/migration/screenshots/group_recommend_shell_real/` 模板，将 `group_multisite_anime_pictures_real/nsh.json` 切换为本地 `resolve.alias` shim（`nsh-m3` → `./nsh-m3.shim.tsx`，`nsh-m3/icons/rounded` → `./nsh-m3-icons.shim.ts`）。
   - `nsh check --offline` 零错误通过，`nsh test --target macos --offline AnimePicturesRealParity.test.tsx` 中 **契约测试（Test 1）已通过**，彻底消除 `UNRESOLVED_IMPORT`。

## 2. 实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654` |
| `zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `0` | `✓ No type errors in .` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline AnimePicturesRealParity.test.tsx`（无回环权限） | `1` | Test 1 PASS (14ms)；Test 2/3 `open("./AnimePicturesRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 同上（允许本地回环监听，普通/headless 两种模式） | `1` | Test 1 PASS (2ms / 4ms)；Test 2/3 `nsh-macos-host` 在沙盒内报 `IORegisterForSystemPower failed` 与 `Connection Invalid error for service com.apple.hiservices-xpcservice.`，60s 未连回 |
| `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（3 张既有 NSH PNG vs Pixiv 参考基线） | `0` | 见下表（全部标记 `REF-ONLY`） |

## 3. 四联图复核结果（`REF-ONLY`，非真实 Anime-Pictures Flutter 基线）

| 视图 | Flutter 参考图（Pixiv） | NSH 截图（既有） | 四联图路径 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark Latest | `flutter_latest/ptilo/desktop/discover-latest.png` (`1920×1209`) | `group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_latest.png` (`1920×1208`) | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_latest_4panel.png` | `74.35` | `19.1%` |
| Desktop Dark Score | `flutter_latest/ptilo/desktop/discover-ranking.png` (`1920×1209`) | `group_multisite_anime_pictures_real/nsh/anime_pictures_desktop_dark_score.png` (`1920×1208`) | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_desktop_score_4panel.png` | `72.86` | `20.4%` |
| Mobile Dark Latest | `flutter_latest/ptilo/mobile/discover-latest.png` (`585×1209`) | `group_multisite_anime_pictures_real/nsh/anime_pictures_mobile_dark_latest.png` (`780×1548`) | `group_multisite_anime_pictures_real/compare/ref_pixiv_vs_anime_pictures_mobile_latest_4panel.png` | `61.98` | `19.8%` |

## 4. 遗留阻塞与下一步

1. **AC #1 / AC #4（缺真实基线）**：`nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 为空目录（0 PNG），无法产出真实 Anime-Pictures Flutter vs NSH 四联图并达标 `Match(<=12) >= 95%`。
2. **宿主 XPC 沙盒限制**：本会话 `client:run_command` 沙盒阻止 `nsh-macos-host` 访问 `com.apple.hiservices-xpcservice`，且 `zeron tool call run_command` 需在 Zeron 会话内提供 `ZERON_RUN_FILE`/`ZERON_MCP_URL`。建议在非沙盒 macOS 终端（Zeron 会话内）执行 `AnimePicturesRealParity.test.tsx` 以产出 7 张最新截图（含暗/亮/Energy 三主题与桌面/移动双尺寸）。
3. **AC #3 共享热点待合入**：`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`、`PtiloSiteGlyph.tsx`、`PtiloSiteHomeView.tsx` 仍需 `coordinator` 统一合入 `anime_pictures` 预设与猫耳图标。

Unique-Tag: `V29-R237V-HEL-NSH-27`
