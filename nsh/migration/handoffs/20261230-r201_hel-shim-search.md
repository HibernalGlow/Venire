# R201 · `group_search_shell_real` 零依赖截图 Harness 回执

- **任务**：`V29-R201-HEL-SHIM-SEARCH`
- **状态**：`BLOCKED_ENV`（Harness 与断言已就绪；当前沙箱无法连接 WindowServer/XPC，Zeron IPC 未监听，Paseo daemon 未运行，未能产出真实 PNG）
- **目录**：`nsh/migration/screenshots/group_search_shell_real/`

## 变更文件

- `nsh.json`：零依赖配置（无 `dependencies` 字段，仅 `resolve.alias` 映射本地 shim 与 mock）
- `nsh-m3.shim.tsx`：基于 `group_settings_shell_real/` 复用并补齐 `Chip`/`Button`/`SearchBar`/`Dialog`/`CircularProgressIndicator` 语义角色与 `seed-smart-query` 测试触发点
- `nsh-m3-icons.shim.ts`：复用图标 shim
- `venire-ptilo-native.mock.ts`：导出 `PtiloBackend`、`PtiloSearchFacade`、`PtiloArtworkFacade`、`PtiloDownloadFacade`（预设与历史返回真实结构，搜索返回空结果以验证空态重置）
- `SearchShellRealParity.tsx`：挂载真实 `VenireExpressiveThemeProvider`（`ptiloSage` + `appearanceOverride`）与真实 `PtiloSearchBoardView`
- `App.tsx`：1 行导出（<=600 行）
- `SearchShellRealParity.test.tsx`：核验智能建议 Chip（`插画 #12345678` / `画师 #12345678` / `小说 #12345678`）、Dark/Light 切换、筛选计数（`筛选 · 按热度 · 1`）与空态重置按钮（`重置筛选`）

## 验证结果与环境阻塞

1. 沙箱直跑 `nsh test --target macos --offline`（无网络权限）：`exit 1`，`cannot start a dev server: Operation not permitted (os error 1)`
2. 沙箱直跑 `nsh test --target macos --offline`（允许回环）：`exit 1`，`nsh-macos-host` 启动但报 `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`，60s 超时
3. Zeron CLI：`zeron status` 显示 `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`；`zeron tool call run_command --stdin` 报 `could not read ZERON_RUN_FILE: No such file or directory`
4. Paseo CLI：`127.0.0.1:6767` 返回 `DAEMON_NOT_RUNNING`

## 合规核验

- 未写 `dependencies: { "nsh-m3": "0.3.3" }`；未跑 `cargo`；未碰 `nsh/workbench/target`
- 未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及其他禁碰文件
- 所有 PNG 输出尚未生成（`nsh/search_shell_dark.png`、`nsh/search_shell_light.png`、`nsh/search_shell_empty_reset_dark.png`）

## 待执行命令（非沙箱 macOS 终端）

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_search_shell_real && \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchShellRealParity.test.tsx
```
