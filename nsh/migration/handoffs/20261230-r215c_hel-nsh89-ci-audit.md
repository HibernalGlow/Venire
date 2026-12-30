# V29-R215C-HEL-NSH89-CI｜NSH-89 CI 云端预编与 Lock Hash 复用门禁只读盘点

- **任务卡**: `backlog/tasks/nsh-89 - CI-云端预编-NSH-GPUI-自定义-Host-并支持本地按-Lock-Hash-复用.md`
- **卡名**: `[CI] 云端预编 NSH GPUI 自定义 Host（macOS arm64）并支持本地按 Lock Hash 复用`
- **状态 / 序号 / 里程碑 / 依赖**: `status: To Do` / `ordinal: 89000` / `milestone: m-2` / `dependencies: []`
- **执行模式**: 只读盘点与方案清单（未修改 CI 配置、`nsh.json`、`nsh.lock`、`Taskfile.yml`、`vendor/`、`.nsh/`、`done_queue.jsonl`；未提交）
- **日期**: `2026-12-30`

## 一、盘点结论摘要

1. **YAML 与跨工作流隔离正常**：`.github/workflows/nsh-gpui-host.yml` 语法合法，`unified-macos.yml` 已在 `sparse-checkout` 排除 `!/nsh/`，两者无冲突。
2. **Skwir AppKit 回退边界已正确闭环**：`ext/venire-skwir-native/src/lib.rs`、`src/wulfperlTabViewHelpers.ts`、`WulfperlSkwirTabView.tsx` 三层校验齐备，云端 GPUI Host 无需打包 `libvenire_skwir_view.dylib`。
3. **发现 5 项实质性漂移/缺口**（详见第三节）：
   - `nsh.json`/`nsh.lock` 已增至 **9 个依赖**（`nsh-m3 0.3.3` + 8 个 `ext/*`），而任务卡与 `nsh-gpui-host.yml` 仍按 **7 个**编写，漏掉 `venire-breeze-native` 与 `venire-quill-native`。
   - `hosts/venire-gpui-host/Cargo.toml` 硬编码了本机绝对路径 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3`，且缺少 `venire-breeze-native` 的 feature 或 stub。
   - `nsh-gpui-host.yml` 的 `paths` 含 `nsh/.cargo/**`，但 `host_hash` 未纳入 `nsh/.cargo/config.toml`，且 `find` 未排除 `*/target/*`。
   - `Taskfile.yml` 的 `dev:nsh:gpui-slim` 按 `profile`（`minimal`/`slim`）复用本地二进制，尚未接入按 16 位 Lock Hash 拉取/校验/去 quarantine。
   - `nsh 0.11.1` 的 `nsh package --target gpui --out ...` 实际 CLI 契约仍待真机/云端核验（本轮 Zeron `run_command` 遇 `ZERON_RUN_FILE` 缺失报错，见第四节）。

## 二、文件与函数/字段边界清单

| 文件路径 | 关键字段 / 函数 | 当前状态 |
| --- | --- | --- |
| `.github/workflows/nsh-gpui-host.yml` | `on.push/pull_request.paths`, `workflow_dispatch.inputs.{release_tag,nsh_version}`, `steps.host_hash`, `Swatinem/rust-cache@v2.with.workspaces`, `nsh package --target gpui` | YAML 校验通过；`save-if` 限定 `main`；`workspaces` 仅列 6 个 `ext/*`；`host_hash` 未含 `nsh/.cargo/config.toml` |
| `.github/workflows/unified-macos.yml` | `actions/checkout@v5.with.sparse-checkout` | 含 `!/nsh/`，与 NSH GPUI Host CI 完全正交 |
| `nsh/workbench/nsh.json` | `dependencies` | 共 **9** 项：`nsh-m3: "0.3.3"` + 8 个 `path` 依赖（含 `venire-breeze-native`、`venire-quill-native`） |
| `nsh/workbench/nsh.lock` | `version: 2`, `packages[]` | 与 `nsh.json` 一致，共 **9** 包；`nsh-m3` 含 crates.io `sha256-...` 校验和 |
| `nsh/rust-toolchain.toml` | `[toolchain] channel = "nightly"`, `components = ["rustfmt"]` | 与 CI `dtolnay/rust-toolchain@master`（`nightly` + `rustfmt` + `aarch64-apple-darwin`）对齐 |
| `nsh/.cargo/config.toml` | `[build] rustflags`, `[profile.dev]` | 含 `-Zunstable-options --jobs-frontend=4` 与 `opt-level = 2`（第三方），已入 `paths` 但未入 `host_hash` |
| `nsh/workbench/hosts/venire-gpui-host/Cargo.toml` | `[features]`, `app_nsh_m3.path` | `with-app-all` 含 5 项（缺 `breeze` / `quill`）；硬编码 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3` |
| `nsh/workbench/hosts/venire-gpui-host/src/main.rs` | `skwir_stub`, `quill_stub`, `reader_stub`, `state_stub`, `build_ui_sets()` | 已有 `skwir_stub` 与无条件 `quill_stub`；无 `breeze_stub` |
| `nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.toml` | `nsh-platform-gpui`, `gpui`, `skwir*`, `[patch.crates-io]` | 依赖相对路径 `../../../../../Wulfperl/...`，单仓 CI（`submodules: false`）不可构建 |
| `nsh/workbench/ext/venire-skwir-native/src/lib.rs` | `SkwirNative::available()`, `macos::component_registered()`, `#[native_components(macos)]` | 用 `MACOS_COMPONENT_REGISTERED` (`AtomicBool`) 阻止非 AppKit 宿主误 `dlopen` |
| `nsh/workbench/src/wulfperlTabViewHelpers.ts` | `canMountSkwirNativeView(platformInfo, dylibAvailable)` | 过滤非 `macos`、名称含 `gpui` 或非 `macos`、`terminal` |
| `nsh/workbench/WulfperlSkwirTabView.tsx` | `nativeAvailable` | `canMountSkwirNativeView(platform, true) && SkwirNative.available()` 双保险 |
| `nsh/workbench/ext/venire-breeze-native/Cargo.toml` | `[dependencies]` | 仅 `libc = "0.2"` + `nsh-core = "=0.11.1"`，轻量且可跨平台 |
| `nsh/workbench/ext/venire-quill-native/Cargo.toml` | `[target.'cfg(target_os = "macos")'.dependencies]` | 仅 macOS 分支依赖 `nsh-platform-macos`，GPUI Host 已由 `quill_stub` 隔离 |
| `Taskfile.yml` | `dev:nsh`, `dev:nsh:gpui-slim`, `dev:nsh:gpui-skwir`, `build:breeze:nsh` | `gpui-slim` 仅按 profile 缓存本地二进制；无按 Lock Hash 下载/校验/解包任务 |

## 三、缺口与风险清单

1. **G1（高）— 依赖清单漂移（9 vs 7）**：`nsh.json`/`nsh.lock` 为 9 个包（`nsh-m3 0.3.3` + 8 个 `ext/*`），但 `nsh-gpui-host.yml` 的 `Swatinem/rust-cache@v2` `workspaces:` 漏了 `venire-breeze-native` 与 `venire-quill-native`；`nsh/workbench/ext/` 实有 11 个目录（含 `venire-breeze-ffi`、`venire-wulfperl-ffi`、`venire-bubbles-nshm`），各目录均有 `Cargo.toml` 与 `Cargo.lock`（非 `target` 匹配文件共 55 个）。
2. **G2（高）— `venire-gpui-host` 缺 `venire-breeze-native` 接线**：`hosts/venire-gpui-host/src/main.rs` 已有 `skwir_stub` / `quill_stub`，但无 `breeze` feature 或 `breeze_stub`。
3. **G3（高）— 硬编码路径阻碍云端直接构建自定义 Host**：`hosts/venire-gpui-host/Cargo.toml` 写死 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3`，在 GitHub Actions `macos-15` Runner 上不存在；`venire-skwir-gpui-host` 依赖仓外 `../../../../../Wulfperl/...`，不可纳入单仓 CI。
4. **G4（中）— Lock Hash 计算集与 `paths` 不一致**：`nsh/.cargo/config.toml` 在 `paths` 内但未入 `host_hash`；`find` 未显式 `-not -path '*/target/*'`。
   - 当前算法复算（排除 `target/`）：`4cad093e2d723dd7`
   - 补入 `nsh/.cargo/config.toml` 后：`f5175d6c998ef1b6`
5. **G5（中）— `nsh package --target gpui` 参数与本地按 Hash 复用脚本未闭环**：`Taskfile.yml` 尚无按 16 位 hash 拉取/校验 `.sha256`、`xattr -dr com.apple.quarantine` 与启动辅助任务；`nsh 0.11.1` 云端打包命令需首次 `workflow_dispatch` 实测确认。

## 四、可执行验证证据与阻塞说明

| 验证项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced` |
| CI YAML 语法校验 + `ext` Cargo 文件盘点 | `python3` `yaml.safe_load(".github/workflows/nsh-gpui-host.yml")` + `ls -la nsh/workbench/ext/*/Cargo.{toml,lock}` | `0` | `YAML OK, name: NSH GPUI Host (macOS arm64)`；11 个 `ext/*` 目录均含 `Cargo.toml` 与 `Cargo.lock` |
| Lock Hash 只读复算 | Python SHA-256 复现工作流哈希算法 | `0` | 匹配 55 个文件；现行 Hash = `4cad093e2d723dd7`，含 `nsh/.cargo/config.toml` = `f5175d6c998ef1b6` |
| `sha256sum` / `shasum` 与 `nsh` 探测 | `which nsh / sha256sum / shasum`（sandbox PATH） | `0` | `/sbin/sha256sum` 与 `/opt/homebrew/bin/shasum` 均存在；sandbox 内未见 `nsh` |
| Zeron `run_command` 核对 `nsh --version` 与 `nsh package --help` | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | 阻塞报错：`Error: could not read ZERON_RUN_FILE (/var/folders/.../zeron-mcp-grants-695-.../run): No such file or directory (os error 2)` |

- **UI 四联图对比说明**：NSH-89 为纯 CI 与构建基础设施盘点任务，无 UI 组件/页面渲染改动，不适用 Flutter ↔ NSH 四联图对比。
- **状态结论**：按任务卡约束与证据门禁，保持 `NSH-89` 为 `To Do`（**未**标为 `VERIFIED`）。

## 五、最小改造建议清单（供后续实施轮次）

1. 更新 `nsh-gpui-host.yml` 的 `rust-cache` `workspaces:`，补入 `venire-breeze-native`、`venire-quill-native`，并同步修正任务卡/注释的「7 个 → 9 个依赖」。
2. 将 `nsh/.cargo/config.toml` 加入 `host_hash` 计算，并为 `find nsh/workbench/ext` 加上 `-not -path '*/target/*'`（确保云端与本地复算一致）。
3. 若改走自定义 `venire-gpui-host` 构建：消除 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3` 硬编码路径，并在 `main.rs` 中补齐 `venire-breeze-native` 的 feature 或 stub。
4. 在具备 `nsh` CLI 的终端或首次 `workflow_dispatch` 中核对 `nsh 0.11.1` 的 `nsh package --target gpui --out ...` 实际参数、产物结构及是否不含 `libvenire_skwir_view.dylib`。
5. 待 CI 产物与本地 `xattr -dr com.apple.quarantine` 启动验证通过后，再向 `Taskfile.yml` 补充按 Lock Hash 自动拉取/校验/启动的辅助任务并更新 `NSH-89` 状态。
