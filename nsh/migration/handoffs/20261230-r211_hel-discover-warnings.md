# R211B-HEL Discover 实图告警与主题色落地回执

- **任务卡**: `V29-R211B-HEL-DISCOVER-WARNINGS`
- **日期**: 2026-12-30
- **状态**: **FIXED / PENDING_HOST_RERUN**（代码与 Harness 修复已落地；因当前沙箱及本地 Runner IPC 阻塞，未标为 `VERIFIED`）

## 1. 告警真实来源定位

两条告警：
- `warn invalid value for style backgroundColor: Str("tertiaryContainer")`
- `warn invalid value for style color: Str("onTertiaryContainer")`

真实来源（两层叠加）：
1. **Harness Shim 缺口** — `nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx`
   - `DARK_COLORS` 与 `LIGHT_COLORS` 缺少 `secondaryContainer`、`onSecondaryContainer`、`tertiaryContainer`、`onTertiaryContainer`、`errorContainer`、`onErrorContainer`。
   - `resolveRole(role, fallback)` 为 `return map[role] ?? role;`，当组件传入 `"tertiaryContainer"` / `"onTertiaryContainer"` 时，直接把裸 token 字符串透传给 `backgroundColor` 与 `color` 样式，触发 NSH 告警。
2. **Discover 活页面与卡片组件裸 token 传参**
   - `nsh/workbench/pages/ptilo_discover_page_shelves.tsx`（`DiscoverPixivisionShelf`，约 220–225 行）：非主推专题卡片 `<Badge>` 直接传入 `"tertiaryContainer"` / `"onTertiaryContainer"`（主推卡片为 `"primaryContainer"` / `"onPrimaryContainer"`）。
   - `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`（约 107–108 行）：`<Badge>` 直接传入 `"tertiaryContainer"` / `"onTertiaryContainer"`。
   - （备注：`nsh/workbench/pages/ptilo_discover_page_bento.tsx` 与 `nsh/migration/screenshots/group_discover_shell_real/DiscoverShellRealParity.tsx` 中无 `tertiaryContainer` 裸传参。）

## 2. 改动清单（严格遵守认领边界）

仅修改以下 3 个必要文件，未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`，未跑 `cargo`，未提交：

1. `nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx`
   - 在 `DARK_COLORS` 与 `LIGHT_COLORS` 补齐 `secondaryContainer`、`onSecondaryContainer`、`tertiaryContainer`、`onTertiaryContainer`、`errorContainer`、`onErrorContainer`（与 `VENIRE_EXPRESSIVE_SURFACES` / `expressive_theme.tsx` 保持一致：`tertiaryContainer` 暗色 `#1E4E4F` / 亮色 `#BCEBEC`；`onTertiaryContainer` 暗色 `#BCEBEC` / 亮色 `#002021`）。
2. `nsh/workbench/pages/ptilo_discover_page_shelves.tsx`
   - `DiscoverPixivisionShelf` 中 `<Badge>` 改为传入活跃主题解析后的真实色值：`containerColor={isHero ? theme().colors.primaryContainer : theme().colors.tertiaryContainer}`、`contentColor={isHero ? theme().colors.onPrimaryContainer : theme().colors.onTertiaryContainer}`。
3. `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`
   - `<Badge>` 改为 `containerColor={theme().colors.tertiaryContainer}`、`contentColor={theme().colors.onTertiaryContainer}`。

## 3. 命令与退出码记录

1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
   - 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`
   - 错误：`could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`
3. 无网络沙箱执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellRealParity.test.tsx`（cwd: `nsh/migration/screenshots/group_discover_shell_real`）→ `exit_code: 1`
   - 错误：`open("./DiscoverShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
4. 开启本地端口权限后在工具沙箱执行同一命令 → `exit_code: 1`（60s 超时）
   - 错误：`nsh-macos-host` 报 `IORegisterForSystemPower failed` 与 `Connection Invalid error for service com.apple.hiservices-xpcservice.`（工具沙箱拦截 macOS WindowServer/XPC）。
5. Fallback `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace create ...` → `exit_code: 1`
   - 错误：`DAEMON_NOT_RUNNING: Cannot connect to daemon at 127.0.0.1:6767`

## 4. 现有实图色板采样（修改前基线）

对现有 `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_dark.png` 与 `discover_shell_light.png`（1280×800）执行 1/4 缩放主色板采样：
- `discover_shell_dark.png`：主色 `#12140F` (20.4%)、`#252B1A` (4.4%)、`#444A38` (2.5%)、`#364C4E` (2.3%)、`#34362F` (1.8%) — **无 `#221E67` 深紫回退**。
- `discover_shell_light.png`：主色 `#F9FAF0` (20.8%)、`#EAF2D9` (4.8%)、`#E1E9CD` (2.7%)、`#CFE8EB` (2.4%)、`#E1E3D9` (2.0%) — **无 `#221E67` 深紫回退**。

## 5. 剩余验证步骤（供调度者/本地终端补跑）

在可连接 macOS WindowServer 的本地终端执行：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellRealParity.test.tsx
```
确认：
1. `1 passed, 0 failed`
2. 两条 `invalid value for style ... Str("tertiaryContainer" / "onTertiaryContainer")` 告警消失
3. 重采 `nsh/discover_shell_dark.png` 与 `nsh/discover_shell_light.png` 主色板，确认无 `#221E67` 深紫回退后即可标记 `VERIFIED`。
