# V29-R202-HEL-SHIM-DETAIL 回执

- **状态**: `PARTIAL_VERIFIED`（零依赖打包与 QuickJS 字节码编译 **通过**；macOS 沙箱 XPC 阻断 `nsh-macos-host` 启动，待宿主机无沙箱复跑出图）
- **目录**: `nsh/migration/screenshots/group_detail_shell_real/`
- **复用模板**: 自 `group_me_shell_real/` 复制 `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-reader.mock.tsx`、`venire-state-nshm.mock.ts`；`nsh.json` 仅用 `resolve.alias`，**零 `dependencies`**，未触发 `.describe.lock`

## 新增文件
- `nsh.json` — `VenireDetailShellParity`，零依赖 alias 配置
- `App.tsx` — 导出 `DetailShellRealParity`（1 行）
- `DetailShellRealParity.tsx` — 挂载真实 `DesktopDetailSidebarHost`（`VenireExpressiveThemeProvider preset="ptiloSage"` + `appearanceOverride`），支持 `dark`/`light` 与 `dockedLeft`/`floatingCenter` 双态切换（`testID`: `toggle-theme`、`toggle-mode`）
- `DetailShellRealParity.test.tsx` — 断言并截取 `nsh/detail_host_dark.png`（Dark + `dockedLeft`）、`nsh/detail_host_dark_floating.png`、`nsh/detail_host_light_floating.png`、`nsh/detail_host_light.png`（Light + `dockedLeft`）

## 验证证据
1. `nsh build ./DetailShellRealParity.tsx` → exit `0`
   - 输出：`✓ Built DetailShellRealParity.tsx into .nsh/out (658.4 KB js, 1.9 MB bytecode, 203ms)`
2. `nsh test --target macos DetailShellRealParity.test.tsx`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`）→ exit `1`
   - 阻塞原因：沙箱 XPC 阻断 `com.apple.hiservices-xpcservice`（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`），`nsh-macos-host` 在 60s 内无法连回 dev server。
3. 未尝试 `zeron` 绕过：`zeron status` 显示 `Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`，但 `zeron tool call run_command --stdin` 返回 `Error: could not read ZERON_RUN_FILE ... No such file or directory (os error 2)`。

## 宿主机复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_detail_shell_real
export PATH="/Users/glow/.nsh/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1
nsh test --target macos DetailShellRealParity.test.tsx
```

## 约束核对
- 未修改 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`
- 未运行 `cargo`，未碰 `nsh/workbench/target`
- `App.tsx` = 1 行，`DetailShellRealParity.tsx` ≈ 200 行，均满足 `AGENTS.md`
