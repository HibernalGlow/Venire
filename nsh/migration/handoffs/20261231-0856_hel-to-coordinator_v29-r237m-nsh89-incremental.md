# V29-R237M-HEL-NSH-89｜NSH-89 增量闭环核对与可执行验证回执

- **任务标记**: `[V29-R237M-HEL-NSH-89]`
- **任务卡**: `backlog/tasks/nsh-89 - CI-云端预编-NSH-GPUI-自定义-Host-并支持本地按-Lock-Hash-复用.md`
- **完整卡名**: `[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用`
- **状态 / 序号 / 里程碑 / 依赖**: `status: To Do`（**未**标 `VERIFIED`，待云端 `workflow_dispatch` 与真机拉取启动验证）/ `ordinal: 89000` / `milestone: m-2` / `dependencies: []`
- **日期**: `2026-12-31`
- **执行边界**: 仅追加本独立交接文件；未修改源码、`.github/workflows/nsh-gpui-host.yml`、`nsh/workbench/scripts/*`、`Taskfile.yml`、`vendor/`、`nsh/theme.json`、`nsh/migration/ledger/` 或任务卡状态；未修改系统设置、未提交 git。

## 一、已有交接与当前源码核对结论

1. **前置交接已覆盖并合入主线**：
   - `20261230-r215c_hel-nsh89-ci-audit.md`（R215C 只读盘点，识别 G1–G5）。
   - `20261231-0318_neon-to-coordinator_nsh89-gpui-host-cache.md`（R223 实施交接，已修复 G1/G4/G5 并提交至 `d1ce4016`：`feat(nsh-gpui-host): add Lock Hash generator and CI-prebuilt host cache scripts`）。
   - `.github/workflows/nsh-gpui-host.yml` 现已对齐 8 个 `ext/*` workspaces、排除纯 `.tsx` 触发、改调 `nsh_gpui_host_hash.sh`、`brew install dav1d pkg-config`、使用 `nsh test --target gpui --headless --release SkwirOpenContract.test.tsx` 替代无效的 `nsh package --target gpui`，并校验不含 `libvenire_skwir_view.dylib`；`actions/upload-artifact@v6` 与仓内其他工作流（`standalone-apk.yml`、`unified-macos.yml`、`android.yml`）版本一致。
2. **本轮确认无新增代码缺口**：`nsh/workbench/scripts/` 三份脚本与 `.github/workflows/nsh-gpui-host.yml` 均已在位且离线自检全绿，故本轮不重复修改已有文件。
3. **Lock Hash 随近期 `ext/` 提交正常漂移**：
   - R223 时：`bb6e87e3032a7ca5`
   - 当前实测：`f91266af3e2d7f3f`（因后续提交 `1b1d9f15`、`3600e491`、`c628622c` 更新了 `venire-reader` 与 `venire-ptilo-native`）。

## 二、本轮可执行验证证据与退出码

| 验证项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| NSH-89 离线自检套件 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `0` | 4 组全通过：`bash -n`、`YAML & parity OK (8 ext/* deps, 10 steps)`、`lock_hash=f91266af3e2d7f3f`、篡改 `.sha256` 拒收、Mach-O/quarantine/Skwir 隔离校验及缓存命中（样本 `nsh-app-nsh-m3-ddf78f2c-gpui-host`） |
| 当前 Lock Hash 缓存状态 | `CARGO_TARGET_DIR=.../nsh/workbench/target bash nsh/workbench/scripts/nsh_gpui_host_cache.sh status` | `0`（命令内 `\|\| true`） | `CACHE MISS: no cached GPUI host for lock hash f91266af3e2d7f3f`（尚无对应云端产物） |
| NSH CLI 与本地二进制核对 | `HOME=/Users/glow ... nsh --version` + `otool -L .../nsh-app-nsh-m3-ddf78f2c-gpui-host` | `0` | `nsh 0.11.1 (9b9260c)`；本地 debug 产物 `151097712` bytes（Dec 30 18:08），链接 `/opt/homebrew/opt/dav1d/lib/libdav1d.7.dylib`，不含 `libvenire_skwir_view.dylib` |
| `SkwirOpenContract.test.tsx` 沙盒复跑 | `HOME=/Users/glow ... CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline SkwirOpenContract.test.tsx`（及 `nsh check`） | `1` | 阻塞：均报错 `error File exists (os error 17)`（沙盒环境限制） |
| GitHub CLI / 云端运行查询 | `PATH="/opt/homebrew/bin:..." gh run list --workflow nsh-gpui-host.yml --limit 5` | `0`（内含 `\|\| true`） | `/opt/homebrew/bin/gh` 存在但沙盒内未登录（提示需 `gh auth login` 或 `GH_TOKEN`），无法读取远端 Actions 记录 |

- **UI 四联图对比说明**：NSH-89 为 CI 云端预编与 Lock Hash 缓存复用基础设施任务，无 UI 组件/页面渲染改动，不适用桌面 `1920×1209` / 移动 `585×1209` Flutter ↔ NSH 四联图对比（`MAE` / `Match(<=12)` 为 N/A）。

## 三、仍未落地的剩余项（交由协调者 / 非沙盒环境闭环）

1. **AC #1 / #2 / #3（云端首次试跑）**：在已登录 GitHub 的环境推送/触发 `workflow_dispatch` 运行 `.github/workflows/nsh-gpui-host.yml`，确认 `nsh 0.11.1` 下 `nsh test --target gpui --headless --release SkwirOpenContract.test.tsx` 顺利上传 `venire-nsh-gpui-host-macos-arm64-f91266af3e2d7f3f.tar.gz` 与 `.sha256`，并核实纯 `.tsx` 提交不触发工作流。
2. **AC #4（真机拉取与去 quarantine 启动）**：在已认证 `gh` 的本机终端执行 `nsh_gpui_host_cache.sh fetch` 与 `nsh_gpui_host_cache.sh run`，验证启动及 Skwir 回退为跨平台浏览器。
3. **AC #5（可选 `Taskfile.yml` 辅助任务）**：`Taskfile.yml` 为共享热点文件，保持由协调者按 R223 建议合入 `dev:nsh:gpui-cached`。
4. **本地 `nsh test` 阻塞**：待 Zeron IPC (`127.0.0.1:27654`) 就绪或在非沙盒终端复跑 `nsh test --target macos --offline SkwirOpenContract.test.tsx`（本轮因 `os error 17` 退出 `1`）。
