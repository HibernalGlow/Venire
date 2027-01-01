# V29-R239H-HEL-NSH-89｜NSH-89 CI 依赖对齐（9 ext/* + 0.12.0 基线）与离线自检修复交接

- **任务标记**: `[V29-R239H-HEL-NSH-89]`
- **任务卡**: `backlog/tasks/nsh-89 - CI-云端预编-NSH-GPUI-自定义-Host-并支持本地按-Lock-Hash-复用.md`
- **完整卡名**: `[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用`
- **状态 / 序号 / 里程碑 / 依赖**: `status: To Do`（**未**标 `VERIFIED`，待云端 `workflow_dispatch` 与真机拉取启动验证）/ `ordinal: 89000` / `milestone: m-2` / `dependencies: []`
- **日期**: `2027-01-01`
- **执行边界**: 仅修改 `.github/workflows/nsh-gpui-host.yml`、`nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` 并追加本独立交接文件；未触碰 `vendor/`、`Taskfile.yml`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、系统设置或任务卡状态；未提交 git。

## 一、本轮核对发现与修复

在基线提交 `e512d23a`（`chore(nsh): track nsh-m3 via git main and bump NSH baseline to 0.12.0`）之后，`nsh/workbench/nsh.json` 已包含 **9 个本地 `ext/*` 依赖 + `nsh-m3`（`rev: main`）= 共 10 个 `nshm` 依赖**，且 `nsh_gpui_host_hash.sh`、`nsh_gpui_host_cache.sh` 与 `nsh-gpui-host.yml` 的默认 NSH CLI 基线均已升至 `0.12.0`。本轮实跑离线自检时发现 3 处漂移并已完成最小化修复：

1. **`.github/workflows/nsh-gpui-host.yml`**：
   - `Swatinem/rust-cache@v2` 的 `workspaces` 补入缺失的 `nsh/workbench/ext/venire-bubbles-nshm`（8 → 9 个 `ext/*`）。
   - 构建步骤名、说明注释及 `host-manifest.json` 的 `dependencies_count` 由 `9` 更新为 `10`（`nsh-m3 (main)` + 9 个 `ext/*`）。
2. **`nsh/workbench/scripts/test_nsh_gpui_host_cache.sh`**：
   - YAML 校验断言与提示文本由 `8 ext/*` 更新为 `9 ext/*`。
   - 版本敏感性校验从 `--nsh-version 0.12.0`（与新默认值相同会误报失败）改为 `--nsh-version 0.11.1`（对比默认 `0.12.0`）。
   - 测试夹具 `host-manifest.json` 中的 `nsh_version` 更新为 `"0.12.0"`。
   - 临时目录样本拷贝由 `cp -p` 改为 `cp` + `chmod 755`，避免本地无现成宿主二进制回退到 `/bin/echo` 时因 macOS `restricted` 文件标志触发 `cp: chflags: Operation not permitted`。

## 二、可执行验证命令、退出码与结果

| 验证项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| 本地 NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（注：工作流与 hash/cache 脚本默认目标版本为 `0.12.0`） |
| 离线自检（修复前） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `1` | 暴露漂移：`AssertionError: expected 8 ext/* deps in nsh.json, got 9`（缺 `venire-bubbles-nshm`） |
| 离线自检（修复后） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `0` | **全部 4 组通过**：`bash -n`、`YAML & parity OK (9 ext/* deps, 11 steps)`、`lock_hash=137cbf3fd4912cdb`（vs `0.11.1` 为 `4c7e955ffff1aff3`）、篡改 `.sha256` 拒收、Mach-O/quarantine/Skwir dylib 隔离及缓存命中（样本回退至 `/bin/echo`，因当前 target 下无预编 `nsh-app-*-gpui-host`） |
| 当前 Lock Hash 缓存状态 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/nsh_gpui_host_cache.sh status \|\| true` | `0` | `CACHE MISS: no cached GPUI host for lock hash 137cbf3fd4912cdb` |
| 远端 CI 运行查询 | `PATH="/opt/homebrew/bin:$PATH" gh run list --workflow nsh-gpui-host.yml --limit 5` | `0`（内含 `\|\| true`） | 沙盒内 `gh` 未登录（提示 `gh auth login` 或 `GH_TOKEN`），无法读取远端 Actions 状态 |

- **UI 四联图对比说明**：NSH-89 为 CI 云端预编与 Lock Hash 缓存复用基础设施任务，无 UI 组件/页面渲染改动，不适用 Flutter ↔ NSH 四联图对比（`MAE` / `Match(<=12)` 为 N/A）。

## 三、待调度者 / 非沙盒环境闭环项

1. **AC #1 / #2 / #3（云端首次试跑）**：在已认证 GitHub 的环境推送后触发 `workflow_dispatch` 运行 `.github/workflows/nsh-gpui-host.yml`，确认 `nsh 0.12.0` 下全部 10 个 `nshm` 依赖编译、`SkwirOpenContract.test.tsx` 无头冒烟、产物与 `.sha256` 上传通过，并核实纯 `.tsx` 改动不触发工作流。
2. **AC #4（真机拉取与去 quarantine 启动）**：在已登录 `gh` 且升级/对齐本机 `nsh` CLI 后执行 `nsh_gpui_host_cache.sh fetch` 与 `nsh_gpui_host_cache.sh run`，验证启动与 GPUI 端 Skwir 自动回退。
3. **AC #5（可选 `Taskfile.yml` 辅助任务）**：`Taskfile.yml` 属共享热点文件，保持由协调者合入 `dev:nsh:gpui-cached`。
