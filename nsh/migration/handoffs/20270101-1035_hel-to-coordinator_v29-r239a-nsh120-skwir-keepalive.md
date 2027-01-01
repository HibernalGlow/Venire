# V29-R239A-HEL-NSH-120 · Skwir 侧栏切换保活与有界缓存策略交接

- **任务标记**：`V29-R239A-HEL-NSH-120`
- **任务卡**：`backlog/tasks/nsh-120 - Skwir-侧栏切换时保留搜索会话和结果.md`（ordinal: `119000`，依赖：无，状态保持 `In Progress`）
- **来源 → 目标**：`hel` → `coordinator`
- **时间**：`2027-01-01T10:35:00-08:00`
- **关联范围**：仅修改独立 Skwir 模块与新增纯逻辑模块/单测，未触碰任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未触碰 Telegram / Quill 会话。

## 1. 核对结果与代码改动

核对 `WulfperlSkwirTabView.tsx`、`AppWorkspacePages.tsx` 与任务卡发现：
- `AppWorkspacePages.tsx` 已通过 `createSkwirMount` 将 Skwir 挂载在首次访问创建的独立分支中。
- **发现的缺陷/缺口**：在备用浏览器模式（`nativeMode === false`）下，侧栏切走（`suspended === true` 且未打开阅读器）时，原 `effect` 无条件执行 `entries.set([])`、`tagIndex.set(null)` 和 `booted = false`，导致返回 Skwir 时清空已展示结果并重复调用 `fetchAvailableRoots()` / `listLocalDirectory()`。

最小改动补齐：
1. 新增 `nsh/workbench/src/skwirSessionCache.ts`（75 行，零 `nsh`/native 依赖）：定义 `SKWIR_MAX_PAUSED_FALLBACK_ENTRIES = 500` 及纯策略函数 `resolveSkwirPauseCacheAction`。
   - 原生模式（`nativeMode === true`）：清空备用浏览器 `entries`、`tagIndex`、`pendingDirectory` 并重置 `booted = false`，确保不保留重复副本。
   - 隐藏期间（`suspended === true` 且 `!nativeMode`）：若阅读器已打开或条目数 `<= 500`，完整保留 `entries`、`tagIndex`、`booted` 与 `pendingDirectory`，返回时零冗余根目录/目录重拉；若超过 500 条且无阅读器打开，则释放大列表与标签索引，同时保留 `booted = true` 与 `pendingDirectory = currentDir`，返回时仅按最小粒度重列当前目录。
2. 更新 `nsh/workbench/WulfperlSkwirTabView.tsx`（730 行，净增 +14/-7）：暂停/切换 `effect` 接入 `resolveSkwirPauseCacheAction`。
3. 新增 `nsh/workbench/src/wulfperlSessionKeepAlive.test.ts`（160 行）：覆盖预算内保留、原生模式清理、超预算驱逐、阅读器打开保留、中断目录 `pendingDirectory` 续传以及 100 次侧栏往返零额外根目录/目录请求。

## 2. 实测验证结果

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 69143), mode `synced`；IPC 未监听且非 Zeron agent 会话，无 `ZERON_RUN_FILE`/`ZERON_MCP_URL` |
| `/opt/homebrew/bin/bun test src/wulfperlSessionKeepAlive.test.ts src/wulfperlHistorySync.test.ts` | `0` | **11 pass, 0 fail, 120 expect() calls**（涵盖 `skwirSessionCache` 6 项 + `wulfperlHistorySync` 5 项） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | 同上（`nsh-latest` 为 0.11.1，`nsh-m3` 要求 `nsh 0.12.0`） |
| `CARGO_TARGET_DIR=... cargo test --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --offline` | `1` | 沙箱限制：`/Users/glow/.rustup` 与 `/Users/glow/.nsh/bin` 在 `client:run_command` 沙箱内返回 `Operation not permitted`；默认 rustup 路径无缓存且离线 |

## 3. 未验证范围与阻塞项（不得标为 VERIFIED）

- **AC #3 未验证**：受后台桌面隔离约束，未在隔离图形环境中启动 GUI 宿主验证原生 Skwir 搜索中切走、结果返回、键盘焦点恢复及四联图对比（无 Flutter/NSH 原图、无四联图、无 MAE/Match 数值）。
- **工具链阻塞**：
  1. `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 依赖 `nsh 0.12.0`；`~/.nsh/bin/nsh` 与 `~/.rustup` 在当前 `client:run_command` 沙箱内不可读。
  2. `zeron tool list` 因会话环境未注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 无法代理调用。
  3. 其余无界面纯逻辑验证（`skwirSessionCache` + `wulfperlHistorySync`）已全部通过。
- **建议调度者后续动作**：在具备 `nsh 0.12.0` + `~/.rustup` + 隔离图形显示环境的宿主机上复跑 `WulfperlSkwirNative.test.tsx`、`SkwirOpenContract.test.tsx`、`venire-skwir-native` Rust 单测，并补采 Flutter/NSH 同尺寸同主题同状态原图与四联图（`compare_parity.py`）后再验收 AC #3。

## 4. 变更与交接文件

- `nsh/workbench/WulfperlSkwirTabView.tsx`
- `nsh/workbench/src/skwirSessionCache.ts`
- `nsh/workbench/src/wulfperlSessionKeepAlive.test.ts`
- `nsh/migration/handoffs/20270101-1035_hel-to-coordinator_v29-r239a-nsh120-skwir-keepalive.md`

任务唯一标记：`V29-R239A-HEL-NSH-120`
