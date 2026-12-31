# V29-R238F-HEL-NSH-63：NSH-63 Skwir 文件点击打开 Reader 适配验证与交接

- **唯一标记**：`V29-R238F-HEL-NSH-63`
- **日期**：2026-12-31
- **关联任务卡**：`backlog/tasks/nsh-63 - Skwir-文件点击打开-Reader-适配-复用-Rossi-逻辑.md`（`NSH-63`，`status: In Progress`，`dependencies: [NSH-61]`，`priority: high`）
- **状态**：**PARTIAL / BLOCKED（未宣称 VERIFIED）**
- **变更边界**：仅新增本独立交接文件，**零源码改动**，未修改 `App.tsx`、`vendor/skwir`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。

## 1. 环境与验证命令实测结果

- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **验证命令**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>`

| 检查项 | 命令 / 对象 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`IPC: listening on 127.0.0.1:27654`、`Mode: synced` |
| Zeron `tool call run_command` | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 纯 TS 桥接单测 | `nsh test --target macos --offline src/skwirReaderBridge.test.ts` | `0` | **13 passed, 0 failed** (`101ms`) |
| 打开契约测试 | `nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | **BLOCKED**：offline 模式下缺少 `local-adjust-core` git 缓存 |
| 原生视图测试 | `nsh test --target macos --offline WulfperlSkwirNative.test.tsx` | `1` | **BLOCKED**：同上 |
| NSH-63 扩展单测 | `nsh test --target macos --offline Nsh63SkwirReaderBridge.test.ts` | `1` | **BLOCKED**：同上 |
| Rust 扩展单测 | `cargo test --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --offline` | 已终止 | 长时间 `Blocking waiting for file lock on package cache / build directory` |
| 四联图对比 | `compare_parity.py` | 未运行 | 因 `WulfperlSkwirNative.test.tsx` 构建被离线依赖阻塞，未产出本轮真实 NSH 截图与四联图 |

### 核心阻塞根因

`nsh test --target macos --offline` 在编译 `nsh/workbench` 依赖的 9 个 Rust crate 时，经由 `ext/venire-reader` → `vendor/rossi/rust/wulfperl/Cargo.toml:40` 触发拉取：

```text
local-adjust-core = { git = "https://github.com/HibernalGlow/Wulfperl.git", rev = "2d118cf2892e62827286b87d1dd62088c47104da" }
```

错误信息：`can't checkout from 'https://github.com/HibernalGlow/Wulfperl.git': you are in the offline mode (--offline)`。

## 2. 静态核对结论（本轮实测）

- **`nsh/workbench/App.tsx` 行数红线**：`555` 行（`<= 600`），符合 `AGENTS.md`。
- **纯 TS 零原生 Skwir 依赖守卫**：`src/skwirOpenContract.ts`、`src/skwirReaderBridge.ts` 均零命中 `venire-skwir-native|nsh-platform-macos|dlopen|dlsym`（`CLEAN`）。
- **平台条件链接与隔离**：
  - `ext/venire-skwir-native/Cargo.toml` 将 `nsh-platform-macos`、`dispatch2`、`libc`、`log`、`objc2`、`objc2-app-kit`、`serde_json` 均限定在 `[target.'cfg(target_os = "macos")'.dependencies]`。
  - `ext/venire-skwir-native/src/lib.rs` 以 `#[cfg(target_os = "macos")]` 隔离 `mod macos` 与 `#[native_components(macos)]`，非 macOS 下 `available()` 返回 `false`、`dylib_path()` 返回空串。
  - `src/AppWorkspacePages.tsx` 通过 `props.skwirEnabled() && props.selectedNav() === "wulfperl"` 条件挂载 `<WulfperlSkwirTabView>`。
- **架构核对备注**：`nsh/workbench/nsh.json` 的 `dependencies` 当前仍无条件列出 `"venire-skwir-native"`（依靠 Cargo target `cfg` 隔离而非 `nsh.json` 条件字段）；`src/WulfperlSkwirReaderPane.tsx` 当前直接复用 `<PtiloReaderHost launch={{ title, source: { kind: "local", path, initialPageName } }} footer={footer} ... />`。

## 3. 剩余步骤（解除阻塞后由调度者/宿主机继续）

1. 在联网或已预缓存 `local-adjust-core` (`rev = 2d118cf2892e62827286b87d1dd62088c47104da`) 的 Cargo 环境中执行一次预取，确认不再触发 `--offline` checkout 报错。
2. 等待无并行 Cargo 构建占用 `package cache` / `nsh/workbench/target` 锁后，复跑：
   ```bash
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh63SkwirReaderBridge.test.ts
   cargo test --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --offline
   ```
3. 采集真实 Flutter 与 NSH 同尺寸/同主题/同状态截图后，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 MAE / `Match(<=12)`。
4. 在上述证据齐全后再由 `coordinator` 判定是否将 `NSH-63` 推进至 `VERIFIED`。
