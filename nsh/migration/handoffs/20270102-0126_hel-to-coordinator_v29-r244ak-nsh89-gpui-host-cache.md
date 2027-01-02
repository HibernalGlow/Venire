# V29-R244AK-HEL-IMP-NSH89｜NSH-89 CI GPUI Host 版本兼容门禁与 Skwir 回退自检闭环交接

- **任务标记**: `[V29-R244AK-HEL-IMP-NSH89]`
- **任务卡**: `backlog/tasks/nsh-89 - CI-云端预编-NSH-GPUI-自定义-Host-并支持本地按-Lock-Hash-复用.md`
- **完整卡名**: `[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用`
- **状态 / 序号 / 里程碑 / 依赖**: `status: To Do`（**未**标 `VERIFIED`，待云端 `workflow_dispatch` 与真机 `gh` 拉取启动验证）/ `ordinal: 89000` / `milestone: m-2` / `dependencies: []`
- **日期**: `2027-01-02`
- **基准提交**: `98a1f05d`
- **执行边界**: 仅修改 `nsh/workbench/scripts/nsh_gpui_host_cache.sh` 与 `nsh/workbench/scripts/test_nsh_gpui_host_cache.sh`，并追加本独立交接文件；未触碰 `vendor/`、`Taskfile.yml`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、系统设置或任务卡状态；未提交 git。

## 一、本轮实际改动

在已有 `.github/workflows/nsh-gpui-host.yml`（`macos-15` arm64、`paths` 严格过滤排除纯 `.tsx`、`Swatinem/rust-cache@v2` 覆盖全部 9 个 `ext/*` workspaces 且 `save-if` 限定 `main`、按 16 位 SHA-256 Lock Hash 命名并校验不链接 `libvenire_skwir_view.dylib`）与 `nsh_gpui_host_hash.sh` 的基础上，补齐本地复用脚本与自检的两处缺口：

1. **`nsh/workbench/scripts/nsh_gpui_host_cache.sh`**：
   - 在 `cmd_run` 启动 `nsh dev --server-only` 前新增本机 `nsh` CLI 版本兼容性校验：检测到本机 `nsh` 版本（如 `0.11.1`）与目标 Host 版本（`0.12.0`）不一致时，给出明确可操作错误并退出 `1`，避免晚启动后报模糊错误。
   - 新增 `--allow-version-mismatch` 参数（及 `NSH_ALLOW_VERSION_MISMATCH=1` 环境变量）与 `usage` 说明。
2. **`nsh/workbench/scripts/test_nsh_gpui_host_cache.sh`**：
   - 新增第 5 组针对性自检：
     - 校验 `nsh/workbench/WulfperlSkwirTabView.tsx` 使用 `canMountSkwirNativeView(platform, true) && SkwirNative.available()` 短路保护，确保非 AppKit 后端（`gpui` / `web` / `tui`）自动回退至跨平台 Skwir 浏览器面板。
     - 校验 `.github/workflows/nsh-gpui-host.yml` 包含 `libvenire_skwir_view.dylib` 隔离检查。
     - 实测 `cmd_run` 在本机 `nsh 0.11.1` 与目标 `0.12.0` 不一致时拒绝启动并输出明确提示。
     - 实测 `cmd_run` 在空缓存目录时直接失败退出，不拉起宿主进程。

## 二、实测验证命令、退出码与结果

| 验证项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| Zeron 命令通道探测 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，随后直接在本机 shell 完成全部可跑验证 |
| 磁盘余量检查 | `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5 460Gi 412Gi 18Gi 96%`（剩余 `18Gi`，未触发重型冷编译） |
| NSH CLI 版本盘点 | 检查 `/Users/glow/.local/bin/nsh`、`~/.nsh/bin/nsh`、`/opt/homebrew/bin/nsh`、`build/nsh/nsh-latest/bin/nsh` | `0` | 仅 `build/nsh/nsh-latest/bin/nsh` 存在，版本 **`nsh 0.11.1 (9b9260c)`**（目标基线为 `0.12.0`） |
| NSH-89 离线自检套件（改前） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `0` | 4 组全绿，`lock_hash=5ac84dedc701e231`（vs `0.11.1` 为 `4d85ba11aef8a819`），`YAML & parity OK (9 ext/* deps, 11 steps)` |
| NSH-89 离线自检套件（改后） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `0` | **5 组全绿**（新增 Skwir GPUI 回退短路保护、CI dylib 隔离、`cmd_run` 版本不匹配拒启、空缓存拒启），样本回退 `/bin/echo` |
| Lock Hash 缓存状态 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/nsh_gpui_host_cache.sh status \|\| true` | `0` | `CACHE MISS: no cached GPUI host for lock hash 5ac84dedc701e231` |
| Skwir 隔离单测（Bun） | `bun test src/nsh106SkwirArchiveIsolation.test.ts`（`nsh/workbench`） | `0` | **4 pass, 0 fail, 41 expect() calls**，含 `canMountSkwirNativeView` 仅允许 macOS AppKit、`gpui`/`macos-gpui`/`terminal`/`linux`/`android`/`web` 全回退 |
| NSH 测试（阻塞复核） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| GitHub CLI 登录态 | `PATH="/opt/homebrew/bin:$PATH" gh auth status` | `0` | `You are not logged into any GitHub hosts.` |

- **UI 四联图对比说明**：NSH-89 为 CI 云端预编 GPUI Host 与本地 Lock Hash 缓存复用基础设施任务，无 UI 组件或页面渲染改动，不适用 Flutter ↔ NSH 四联对照图（`MAE` / `Match(<=12)` 为 N/A）。

## 三、待协调者 / 非沙盒环境闭环的剩余阻塞

1. **本地 NSH CLI 版本对齐（阻塞 `nsh test`）**：`build/nsh/nsh-latest/bin/nsh` 当前为 `0.11.1`，而 `nsh-m3` 依赖要求 `0.12.0`。升级至 `nsh 0.12.0` 后需复跑 `nsh test --target macos --offline SkwirOpenContract.test.tsx`。
2. **AC #1 / #2 / #3（云端首次试跑）**：当前环境 `gh` 未登录；需在已认证 GitHub 的环境推送后触发 `workflow_dispatch` 运行 `.github/workflows/nsh-gpui-host.yml`，确认 `macos-15` 编译 `10` 个 `nshm` 依赖、上传 `venire-nsh-gpui-host-macos-arm64-5ac84dedc701e231.tar.gz` 与 `.sha256`，并核实纯 `.tsx` 提交不触发工作流。
3. **AC #4（真机拉取与去 quarantine 启动）**：云端产物生成且本机 `nsh` 升至 `0.12.0` 后执行 `nsh_gpui_host_cache.sh fetch` 与 `nsh_gpui_host_cache.sh run`，实测 GPUI 模式启动与 Skwir 浏览器回退。
4. **AC #5（可选 `Taskfile.yml` 辅助任务）**：`Taskfile.yml` 为共享热点文件，留给协调者统一合入 `dev:nsh:gpui-cached`。
