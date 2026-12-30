# V29-R223-NEON-NSH89｜NSH-89 CI 云端预编 NSH GPUI Host 与本地 Lock Hash 复用实现交接

- **任务标记**: `[V29-R223-NEON-NSH89]`
- **任务卡**: `backlog/tasks/nsh-89 - CI-云端预编-NSH-GPUI-自定义-Host-并支持本地按-Lock-Hash-复用.md`
- **完整卡名**: `[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用`
- **状态 / 序号 / 里程碑 / 依赖**: `status: To Do`（按门禁约束，待首次 GitHub Actions `workflow_dispatch` 与真机拉取启动验证后再由协调者更新状态；未标 `VERIFIED`）/ `ordinal: 89000` / `milestone: m-2` / `dependencies: []`
- **日期**: `2026-12-31`
- **执行边界**: 未修改系统设置、未修改 `vendor/`、未修改共享热点文件（`Taskfile.yml`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`hosts/venire-gpui-host/`）、未提交 git。

## 一、核对发现与设计实现

### 1. 关键事实核对（基于本机 `nsh 0.11.1 (9b9260c)` 与实机产物）
- **`nsh package --target gpui` 在 `nsh 0.11.1` 不存在**：实测 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh package --help` 仅支持 `ios|ios-simulator|android|linux|macos|windows|web|tui`。原 `.github/workflows/nsh-gpui-host.yml` 直接调用 `nsh package --target gpui` 必然失败。
- **实际 GPUI Host 构建与命名机制**：`nsh/workbench/.nsh/rust/Cargo.toml` 与 `nsh test --help` 证实，`nsh test --target gpui --headless --release <test>` 会触发 `RustApp::gpui_workspace` 生成并编译包含全部 9 个 `nshm` 依赖的自定义 GPUI Host 二进制（`${CARGO_TARGET_DIR}/{release,debug}/nsh-app-*-gpui-host`），同时完成无头冒烟验证。
- **动态库与依赖边界实测**：对本地已有产物 `nsh/workbench/target/debug/nsh-app-nsh-m3-ddf78f2c-gpui-host` 执行 `otool -L` 与 `file`，确认其为 `Mach-O 64-bit executable arm64`，**不链接 `libvenire_skwir_view.dylib`**，但动态链接 `/opt/homebrew/opt/dav1d/lib/libdav1d.7.dylib`；因此 CI 需安装 `dav1d` 与 `pkg-config`。
- **依赖数量对齐**：`nsh/workbench/nsh.json` 与 `nsh.lock` 当前为 **9 个依赖**（`nsh-m3 0.3.3` + 8 个 `ext/*`，含 `venire-breeze-native` 与 `venire-quill-native`）。

### 2. 变更文件清单
- `nsh/workbench/scripts/nsh_gpui_host_hash.sh`（新增）：云端与本地共用的 **Lock Hash 单一真相脚本**。将 `nsh=<version>`、`arch=<arch>`、`nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`nsh/rust-toolchain.toml`、`nsh/.cargo/config.toml` 以及 `nsh/workbench/ext/` 下排除 `*/target/*` 与 `*/.nsh/*` 的 `Cargo.toml`/`Cargo.lock`/`*.rs` 按 `LC_ALL=C sort` 汇总计算 16 位小写十六进制 SHA-256（当前实测值：`bb6e87e3032a7ca5`），纯 `.tsx` 改动不触发变更。
- `nsh/workbench/scripts/nsh_gpui_host_cache.sh`（新增）：本地按 Lock Hash 复用与校验脚本，提供 `hash` / `path` / `status` / `install` / `fetch` / `verify` / `run` 子命令：
  - 缓存目录默认落在 `${CARGO_TARGET_DIR:-$WORKBENCH_DIR/target}/gpui-host-cache/macos-arm64-<hash>`；
  - `install` 校验 `.sha256`（拒绝篡改）、解包并定位 `nsh-app-*-gpui-host` / `venire-gpui-host*`、`file` 校验 Mach-O arm64、`otool -L` 校验不含 `libvenire_skwir_view.dylib`、清理 `com.apple.quarantine`、原子写入缓存与 `manifest.json`；
  - `fetch` 支持经 `gh release download` 或 `gh run download` 自动按 Lock Hash 拉取云端产物并导入；
  - `run` 校验缓存命中后以统一 `CARGO_TARGET_DIR` 启动 `nsh dev --server-only` 并直连缓存 GPUI Host。
- `.github/workflows/nsh-gpui-host.yml`（更新）：
  - `paths` 补入 `nsh/workbench/scripts/nsh_gpui_host_hash.sh`，保持纯 `.tsx` 改动不触发；
  - `host_hash` 改调 `bash nsh/workbench/scripts/nsh_gpui_host_hash.sh`，消除云端/本地算法漂移；
  - 新增 `brew install dav1d pkg-config`；
  - `Swatinem/rust-cache@v2` `workspaces` 补齐全部 8 个 `ext/*` 依赖，保持 `save-if: ${{ github.ref == 'refs/heads/main' }}`；
  - 将无效的 `nsh package --target gpui` 替换为 `nsh check App.tsx` + `nsh test --target gpui --headless --release SkwirOpenContract.test.tsx`，随后提取 `nsh-app-*-gpui-host`、执行 `otool -L` 禁止链接 `libvenire_skwir_view.dylib` 校验并写入 `host-manifest.json` 打包上传。
- `nsh/workbench/scripts/test_nsh_gpui_host_cache.sh`（新增）：离线自检与静态校验脚本，覆盖 `bash -n`、CI YAML 与 8 个 `ext/*` 依赖对齐校验、Lock Hash 确定性与 `target/`/`.tsx` 排除校验，以及基于本地真实 arm64 `nsh-app-nsh-m3-ddf78f2c-gpui-host` 的打包/篡改拒收/安装/验签/缓存命中端到端回环。

## 二、可执行验证命令、退出码与证据

| 验证项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`（Zeron MCP `whoami` 返回 401/未监听） |
| NSH CLI 契约核对 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version && .../nsh package --help` | `0` | `nsh 0.11.1 (9b9260c)`；证实 `nsh package` 不支持 `--target gpui` |
| 本地 GPUI Host 动态库校验 | `otool -L nsh/workbench/target/debug/nsh-app-nsh-m3-ddf78f2c-gpui-host && file ...` | `0` | `Mach-O 64-bit executable arm64`；无 `libvenire_skwir_view.dylib`；依赖 `/opt/homebrew/opt/dav1d/lib/libdav1d.7.dylib` |
| NSH-89 离线自检与静态校验套件 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target bash nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | `0` | 全部 4 组测试通过：`bash -n`、`YAML & parity OK (8 ext/* deps, 10 steps)`、`lock_hash=bb6e87e3032a7ca5`、真实 arm64 宿主 `.tar.gz`/`.sha256` 篡改拒收与缓存命中校验均 `[PASS]` |
| `SkwirOpenContract.test.tsx` 沙盒回归尝试 | `PATH="/opt/homebrew/opt/rustup/bin:$PATH" CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | 阻塞：沙盒 `HOME` 指向 `/Users/glow/.gemini/users/user1`，不含真实 `~/.nsh/nshms` 与 `~/.rustup`，且离线无 DNS 触发 rustup 同步失败 |
| Git 变更边界检查 | `git status --short .github/workflows/nsh-gpui-host.yml nsh/workbench/scripts/ vendor/ Taskfile.yml nsh/theme.json` | `0` | 仅修改 `.github/workflows/nsh-gpui-host.yml` 及新增 `nsh/workbench/scripts/{nsh_gpui_host_hash,nsh_gpui_host_cache,test_nsh_gpui_host_cache}.sh` |

- **UI 四联图对比说明**：NSH-89 为 CI 预编与 Lock Hash 缓存复用基础设施任务，不涉及 UI 组件/页面渲染改动，不适用 Flutter ↔ NSH 四联图对比。

## 三、待调度者 / 后续轮次闭环项

1. **云端首次试跑（AC #1 / #2 / #3）**：提交/推送后在 GitHub Actions `macos-15` 触发一次 `workflow_dispatch`，确认 `nsh test --target gpui --headless --release SkwirOpenContract.test.tsx` 顺利产出 `venire-nsh-gpui-host-macos-arm64-<hash>.tar.gz` 与 `.sha256`。
2. **真机拉取与启动验证（AC #4）**：在本机非沙盒终端运行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     bash nsh/workbench/scripts/nsh_gpui_host_cache.sh fetch
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     bash nsh/workbench/scripts/nsh_gpui_host_cache.sh run
   ```
3. **可选 `Taskfile.yml` 辅助任务（AC #5，由协调者合入）**：
   ```yaml
   dev:nsh:gpui-cached:
     desc: 按 Lock Hash 复用 CI 预编 GPUI Host（未命中先跑 fetch）
     cmds:
       - bash nsh/workbench/scripts/nsh_gpui_host_cache.sh run --entry "{{.NSH_ENTRY}}"
   ```
4. 完成上述云端与真机闭环后，再将 `NSH-89` 状态更新为完成。
