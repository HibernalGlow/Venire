# V29-R200-HEL-SHIM-DOWNLOADS

- 状态：**HARNESS_READY / SANDBOX_XPC_BLOCKED**（零依赖 shim 已就绪；零 `.describe.lock`；沙箱内 `nsh-macos-host` 因 `com.apple.hiservices-xpcservice` 连接失效超时 60s，未产出 PNG）
- 目录：`nsh/migration/screenshots/group_downloads_shell_real/`
- 目标组件：真实 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter.tsx`

## 新增文件（均 <= 600 行，零依赖 `nsh.json`）
- `nsh.json`：无 `dependencies`，仅配置 `resolve.alias`（`venire-ptilo-native`、`nsh-m3`、`nsh-m3/icons/rounded`）
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`：直接复用 `group_settings_shell_real/` 模板
- `App.tsx`：导出 `DownloadsShellRealParity`
- `DownloadsShellRealParity.tsx`：挂载真实 `PtiloDownloadsViewAdapter`（1280×800、`Scroll` + `ThemeProvider`）：
  - 队列任务 5 条：`downloading`（Pixiv 62%）、`queued`（Danbooru）、`paused`（Yande.re 38%）、`failed`（Gelbooru HTTP 429 + 重试按钮）、`completed`（Rossi 100%）
  - 历史记录 2 条（存在/缺失各 1）
  - 路径模板双态：默认 `{source}/{year}/{author}/{id}_{page}.{ext}`，通过 `downloads_toggle_template_btn` 展开/收起；通过 `toggle-theme` 切换 Dark/Light
- `DownloadsShellRealParity.test.tsx`：断言 `下载中心` / `全部重试` / `路径模板`，计划输出：
  - `nsh/downloads_shell_dark.png`
  - `nsh/downloads_shell_dark_template.png`
  - `nsh/downloads_shell_light_template.png`
  - `nsh/downloads_shell_light.png`

## 命令与退出码
1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.nsh/bin/nsh test --target macos [--offline] DownloadsShellRealParity.test.tsx` -> `exit 1`（`nsh-macos-host` 不在 `/Users/glow/.nsh/bin/`）
2. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` -> `exit 1`（`ZERON_RUN_FILE` 不存在）
3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos ./DownloadsShellRealParity.test.tsx` -> `exit 1`（60s 超时，`nsh-macos-host`: `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`）

## 宿主机复跑命令（预期 2–3s 出图，零锁）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos ./DownloadsShellRealParity.test.tsx
```

## 合规确认
- 未跑 `cargo`，未碰 `nsh/workbench/target`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。
- 严格遵守 NSH API 铁律（仅 `from "nsh"` 使用 `Scroll`/`View`/`Text`/`signal`/`mount`，无禁词）。
