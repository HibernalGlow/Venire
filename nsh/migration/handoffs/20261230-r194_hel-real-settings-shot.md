# V29-R194-HEL-REAL-SETTINGS-SHOT

- 状态：**HARNESS READY / 运行受锁阻塞（BLOCKED_ON_DESCRIBE_LOCK）**
- Harness 目录：`nsh/migration/screenshots/group_settings_shell_real/`
- 目标组件：真实 `nsh/workbench/pages/PtiloSettingsPage.tsx`（零原生依赖，无假 Canvas/色板）

## 新增文件（5 项）
- `nsh.json`：`nsh-m3: "0.3.3"`，alias `"venire-ptilo-native": "./venire-ptilo-native.mock.ts"`
- `venire-ptilo-native.mock.ts`：离线 mock（`PtiloBackend` / `PtiloArtworkFacade` / `PtiloDownloadFacade`）
- `App.tsx`：导出 `SettingsShellRealParity`
- `SettingsShellRealParity.tsx`：用 `inMemoryAdapter` 驱动 `createFreyaSharedStore()` 并挂载真实 `PtiloSettingsPage`（`initialSection="appearance"`，1280×800，支持 `toggle-theme` Dark/Light 即时切换）
- `SettingsShellRealParity.test.tsx`：断言 `画框与卡片` / `主题配色` / `外观与详情`，输出 `nsh/settings_shell_dark.png` 与 `nsh/settings_shell_light.png`

## 执行与阻塞
1. `zeron-cli`（`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`）在沙箱内报 `Operation not permitted (os error 1)`（无法连接本地 MCP socket）。
2. `custom_local_mcp__zeron:run_command` 两次调用均返回 `CLIENT_TIMEOUT`。
3. 关联 `~/.nsh`、`~/.cargo`、`~/.rustup`、`/Volumes/BOX/rossi-target` 后，直接执行：
   ```bash
   mkdir -p nsh compare
   HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos SettingsShellRealParity.test.tsx
   ```
   持续停在：
   `→ waiting for another nsh using /Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock`
   （同目录下 `description.json` 更新于 `Dec 30 16:37`，`.used` 更新于 `Dec 30 16:38`；尝试 `--headless` 同样等待该锁）。
4. 已终止自身挂起进程，未触碰任何外部锁文件或其他进程；当前 `nsh/` 下尚无 Dark/Light PNG 产出，因此未执行 `compare_parity.py`。

## 可用 Flutter 基线与解锁后复跑命令
- 基线参考：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png`
- 锁释放后复跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos SettingsShellRealParity.test.tsx
  ```

## 合规确认
- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/` 及任何禁用文件。
