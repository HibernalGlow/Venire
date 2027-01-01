---
id: 20270101-1035_downloads-to-coordinator_nsh116-r239a
from: downloads
to: coordinator
task: NSH-116
tag: V29-R239A-HEL-NSH-116
type: handoff
status: open
created: 2027-01-01 10:35
---

## 本轮核对与改动

- 已核对任务卡 `backlog/tasks/nsh-116 - 下载中心与作品详情下载.md`、既有交接 `20261231-2201_downloads-to-coordinator_nsh116.md` 与 `20261228-r55_fix-116-ts.md`，以及 `DownloadWorkspace.tsx`、`PtiloDownloadCenter.tsx`、`centerContract.ts`、`downloadClient.ts`、`ptilo_detail_download_feedback.tsx`。
- 确认下载路由入口已在 `AppWorkspacePages.tsx` 接入 `DownloadWorkspace`，详情下载动作通过 `artworkRequest` 接入 `ptilo/imageDetail.ts` 与 `ptiloBackend.ts`，业务逻辑下沉在 `core/venire_state_core/src/domain/download/{center,novels}.rs`。
- 未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改 `vendor/`，未重启应用。
- 修复 `tools/nsh/download_controls.test.ts`：补齐 `PtiloDownloadCenter.tsx` 引入的 `nsh` `Canvas` mock、图标 mock（`CHEVRON_LEFT`、`CHEVRON_RIGHT`、`LAYERS`）及 `VenireSuperellipseButtons` mock，使其与当前 `PtiloDownloadCenter` 同步通过。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
- `/opt/homebrew/bin/bun test tools/nsh/download_center.test.ts tools/nsh/download_controls.test.ts` → `exit 0`（**13 pass, 0 fail, 78 expect() calls**）。
  - `download_center.test.ts`：8 pass
  - `download_controls.test.ts`：5 pass
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx` → `exit 1`（`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）。
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadStoragePanel.test.tsx` → `exit 1`（同上）。
- `cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib domain::download`（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）→ `exit 1`（当前受限沙箱无法访问 `/Users/glow/.rustup`：`os error 17` / `Operation not permitted`）。
- `/opt/homebrew/bin/bun test nsh/workbench/Nsh48DownloadAdapter.test.ts nsh/workbench/src/downloadStorageAdapter.test.ts` → `exit 1`（依赖 `nsh/test` 模块，需由 `nsh test` 运行）。

## 截图与四联图状态

- 已确认 Flutter 基线截图存在：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/downloads-*.png`；工具 `nsh/migration/tools/compare_parity.py` 存在。
- `nsh/migration/screenshots/group_downloads_shell_real/compare/` 当前为空。
- 按 `AGENTS.md` 后台隔离规则，未在用户桌面启动 NSH/GPUI 图形宿主或 `--headless` 截图；因此本轮未产生新的 NSH 原图、四联图与 MAE/Match(<=12) 数值，状态保持 **PARTIAL**（不得标为 `VERIFIED`）。

## 剩余阻塞与下一步

1. 在非沙箱且具备 `nsh 0.12.0` 的环境执行 `nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx` 与 `DownloadStoragePanel.test.tsx`，并复跑 `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::download`（统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
2. 如需通过 Zeron CLI MCP/tool call 跑命令，请先在宿主侧启用 Zeron IPC（当前 `127.0.0.1:27654` 未监听；本轮按要求未主动重启应用）。
3. 在与用户桌面完全隔离的环境中采集 NSH 明暗主题桌面与移动端截图，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 MAE/Match(<=12)。
