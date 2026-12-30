# V29-R200-HEL-SHIM-FOLLOWING

- 状态：**HARNESS_READY / SANDBOX_XPC_BLOCKED**（零依赖 shim 已就绪；无 `.describe.lock`，但沙箱内 `nsh-macos-host` 因 `com.apple.hiservices-xpcservice` 连接失效超时，未产出 PNG）
- 目录：`nsh/migration/screenshots/group_following_shell_real/`
- 目标组件：真实 `nsh/workbench/pages/PtiloFollowingPage.tsx`（无假页面 / 零 `nsh-m3` 依赖）

## 新增文件（7 项，均 <= 1000 行）
- `nsh.json`（13L）：零 `dependencies`，仅配置 `resolve.alias` 指向 `venire-ptilo-native.mock.ts`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`
- `nsh-m3-icons.shim.ts`（29L）：复用 `group_settings_shell_real/` 图标 shim
- `venire-ptilo-native.mock.ts`（41L）：复用离线 mock
- `nsh-m3.shim.tsx`（900L）：在模板基础上补齐 `PtiloFollowingPage` 及其子模块用到的 `BottomSheet`、`LoadingIndicator`、`Avatar`（首字母圆标/图片）、`Switch`（`{ checked }` 事件）、`Button`（`leadingIcon`/`size`/`variant`/`testID`）、`Dialog`/`IconButton`、`secondaryContainer`/`tertiaryContainer`/`errorContainer` 色阶
- `FollowingShellRealParity.tsx`（224L）：挂载真实 `PtiloFollowingPage`（1280×800、`inMemoryAdapter` 驱动 `createFreyaSharedStore`、预置 5 条作品 + 3 位推荐画师、支持 `toggle-theme` 切换 Dark/Light）
- `App.tsx`（1L）：导出 `FollowingShellRealParity`
- `FollowingShellRealParity.test.tsx`（24L）：断言 `关注动态` / `推荐画师` / `按画师分组` / `今天`，输出 `nsh/following_shell_dark.png` 与 `nsh/following_shell_light.png`

## 命令与退出码
1. `/Users/glow/.nsh/bin/nsh test --target macos ./FollowingShellRealParity.test.tsx` -> `exit 1`（`error nsh-macos-host for macos not found at /Users/glow/.nsh/bin/nsh-macos-host`）
2. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` -> `exit 1`（`ZERON_RUN_FILE` 不存在；`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`）
3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos ./FollowingShellRealParity.test.tsx`（默认无端口权限）-> `exit 1`（432ms，零 `.describe.lock`，`cannot start a dev server: Operation not permitted`）
4. 同上（开启本地端口权限，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`）-> `exit 1`（60s 超时，`nsh-macos-host`: `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`）
5. `nsh check --offline` -> `exit 1`（目录无 `tsconfig.json`，与 `group_settings_shell_real/` 模板一致）

## 宿主机复跑命令（预期 2–3s 出图，零锁）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos ./FollowingShellRealParity.test.tsx
```

## 合规确认
- 未修改 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `cargo` 或碰 `nsh/workbench/target`。
