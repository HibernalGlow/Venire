# [V29-R239O-HEL-VERIFY-NSH-90] NSH-90 只读复核交接 — `gpui-fast 0.1.25` 落地状态、兼容性风险与缺失证据

- **Task**: `NSH-90` (`ordinal: 90000`, `milestone: m-2`, `dependencies: []`, `labels: nsh, skwir, gpui-fast, macos, architecture, neon-only, p1`)
- **Marker**: `[V29-R239O-HEL-VERIFY-NSH-90]`
- **Date**: 2027-01-01
- **Status**: `PARTIAL / NOT VERIFIED`（不得标为 `VERIFIED`）
- **Unified Cargo Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Host / Runner**: `glow-air`（`client:run_command`；`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`）

---

## 1. 复核结论（防返工关键更新）

相比先前交接（`r223`/`r237f` 记录的 245 处编译错误与 `r239g` 因构建目录锁中断），本轮实测确认 **`skwir-ui --no-default-features` 已通过 `cargo check`（退出码 `0`、`0` 个编译错误、`28` 条 warning）**，主因是工作区已存在 `vendor/skwir/crates/ui/src/gpui_compat.rs`（452 行兼容 shim 层）。

但 **NSH-90 仍不得标为 `VERIFIED`**，因为：
1. `gpui_compat.rs` 中多项原 Zed GPUI 私有补丁 API 为 **no-op / 默认值桩实现**（见 §3），尚未完成行为回归；
2. 缺 `skwir-nsh-host` / `skwir-macos-view` 完整编译链接与真实 macOS NSH 宿主嵌入截图 / `compare_parity.py` 四联图证据（AC #5）；
3. 本轮 `skwir-platform clipboard_files` 真机 `NSPasteboard` IPC 单测在后台受统一构建目录排队影响尚未完结（此前 `r237f` 曾在非沙箱 Zeron MCP 下录得 `5/5 PASS`，当前沙箱内 `pboard` Mach IPC 受限）。

---

## 2. 四大检查项核验结果

### A. 版本迁移（`gpui-fast 0.1.25`）— **清单与依赖树已落地**
- `Wulfperl/vendor/skwir/Cargo.toml:158-159`：`gpui = { package = "gpui-fast", version = "0.1.25", default-features = false, features = ["font-kit"] }`，`gpui_platform = { package = "gpui-fast-platform", version = "0.1.25", default-features = false, features = ["font-kit", "runtime_shaders"] }`。
- `Wulfperl/vendor/skwir/Cargo.toml:359-360`：本地 path 覆盖 `gpui-fast-apple` (`vendor/gpui-fast/apple`) 与 `gpui-fast-macos` (`vendor/gpui-fast/macos`)。
- `Wulfperl/embed/skwir-macos-view/Cargo.toml:14-15` 与 `Wulfperl/embed/skwir-nsh-host/Cargo.toml:11-12`：均锁定 `gpui-fast 0.1.25` 与 `gpui-fast-platform 0.1.25`。
- `Wulfperl/embed/vendor/nsh-platform-gpui/Cargo.toml:121-134`：统一使用 `gpui-fast` / `gpui-fast-platform`。
- `Wulfperl` 当前 HEAD `e673919`（含 `32d313f feat(skwir): update submodule to gpui-fast standalone build`），`vendor/skwir` 当前 HEAD `e1e3b5ea7`（含 `173e2e7ed feat(skwir): migrate to gpui-fast and reduce search memory`）。
- 工作区存在并行未提交改动（`Wulfperl` 33 项、`vendor/skwir` 16 项），本轮严格只读未动。

### B. 平台剪贴板文件协议保留 — **代码路径已保留，真机测试本轮未完结**
- `Wulfperl/vendor/skwir/crates/platform/src/lib.rs` 无条件导出 `pub mod clipboard_files;` 与 `pub mod idle_inhibit;`（不随 `desktop-host` 关闭）。
- `Wulfperl/vendor/skwir/crates/ui/src/clipboard.rs`（行 257/297/447/482/489 等）均调用 `skwir_platform::clipboard_files::*`。
- 注意：`crates/ui/src/clipboard.rs:524` 出现 `warning: function files_to_remove is never used`，可后续确认跨平台 `to_remove` 钩子清理。

### C. 3D 关闭（`models-3d`）— **已落地且依赖树零泄漏**
- `crates/ui/Cargo.toml:51,56` 与 `crates/skwir/Cargo.toml:19,21,88`：`models-3d` 默认关闭，`skwir-plugin-models` 设为 `optional = true`。
- `crates/skwir/src/lib.rs:147-148`、`crates/ui/src/lib.rs:88-91`、`crates/ui/src/elements/mod.rs:22-25` 均已用 `#[cfg(feature = "models-3d")]` 门控。
- `crates/ui/src/shell.rs:6965-6979`：`turns_models()` 在 `not(feature = "models-3d")` 时恒返回 `false`，不调用 `window.draws_meshes()`。
- `cargo tree` 验证全部 6 个目标均无 `skwir-plugin-models` / `wayland` / `x11` / `vulkan`。

### D. `desktop-host` 隔离 — **特性开关与主要触点已隔离**
- `embed/skwir-macos-view/Cargo.toml:18,21` 与 `embed/skwir-nsh-host/Cargo.toml:15,18` 均对 `skwir` 和 `skwir-ui` 显式设置 `default-features = false`。
- `crates/ui/src/fullscreen.rs:406-409`：`self.idle_inhibit` 受 `#[cfg(feature = "desktop-host")]` 且 `if !self.embedded` 保护。
- `crates/ui/src/chooser.rs:536-555`：`ForeignParent` 为本地枚举，与 `gpui::ForeignParent` 解耦。
- `crates/ui/src/settings.rs:833`、`crates/ui/src/title_bar.rs` 在 `--no-default-features` 下呈现多条 `never used` warning，侧面印证独立标题栏路径已旁路。

---

## 3. 本轮实测命令与退出码

环境变量：`PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/Users/glow/.cargo/bin:$PATH"`、`CARGO_HOME=/Users/glow/.cargo`、`RUSTUP_HOME=/Users/glow/.rustup`、`RUSTUP_TOOLCHAIN=stable`、`RUSTC_WRAPPER=""`、`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `zeron status` | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `nsh --version` | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| 热点文件状态 | `git -C /Users/glow/Base/Code/Freya/Venire status --short nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/` | `0` | **PASS**（0 改动） |
| `skwir-core` 编译 | `cargo check --manifest-path .../vendor/skwir/Cargo.toml -p skwir-core` | `0` | **PASS**（`1m 03s`, 2 warnings, 零 GPUI 依赖） |
| `nsh-platform-gpui` 编译 | `cargo check --manifest-path .../embed/Cargo.toml -p nsh-platform-gpui --no-default-features --features runtime-shaders,js` | `0` | **PASS**（`7m 05s`, 含构建目录锁等待） |
| **`skwir-ui --no-default-features` 编译** | `cargo check --manifest-path .../vendor/skwir/Cargo.toml -p skwir-ui --no-default-features --message-format=short` | **`0`** | **PASS**（`5m 52s`, **`0` 错误**, 28 warnings；日志：`/tmp/verify_nsh90_skwir_ui.log`） |
| 6 包 `cargo tree` 依赖审计 | `skwir-core` / `skwir-ui --no-default-features` / `skwir --no-default-features` / `nsh-platform-gpui` / `skwir-macos-view` / `skwir-nsh-host` | `0` | **PASS**：`skwir-core` 零 `gpui`/3D/Linux；其余 5 包仅解析 `gpui-fast v0.1.25`，**0** 处 `skwir-plugin-models`/`wayland`/`x11`/`vulkan` |
| `skwir-platform clipboard_files` 单测 | `cargo test --manifest-path .../vendor/skwir/Cargo.toml -p skwir-platform clipboard_files -- --nocapture` | 后台运行中 | 截至交接落盘仍在编译排队（此前 `r237f` Zeron MCP 实测 `5/5 PASS`） |

---

## 4. `AGENTS.md` 合规与缺失证据 / 回退路径

### 合规核对（只读发现，未改任何源码）
- **`App.tsx` 行数**：`nsh/workbench/App.tsx` 当前 **697 行**（高于 `<=600` 行目标，低于 `<=1000` 行硬上限）。
- **`nsh-m3` 版本漂移**：`nsh/workbench/nsh.json` 使用 `"github": "H2Sxxa/nsh-m3", "rev": "main"`，`nsh/workbench/nsh.lock` 实际锁定 **`nsh-m3 0.4.3`**（commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`），与 `AGENTS.md` 记载的锁定基线 `0.3.3` 存在漂移，建议由 `coordinator` 核对更新规范或锁回版本。
- **零侵入边界**：本轮未修改任何源码、未碰 `vendor/`、未碰共享热点文件、未碰用户原生 Telegram / 远程浏览器 / Quill 会话。

### 缺失证据与风险项（防返工清单）
1. **`gpui_compat.rs` 桩实现行为风险**（`vendor/skwir/crates/ui/src/gpui_compat.rs`, 452 行）：
   - `has_active_drag_of`、`is_frontmost`、`optional_tooltip`、`aria_*`、`ground`、`layout_direction` / `text_direction` / `LayoutDirection::of_text`、`on_should_quit`、`PromisedFiles`/`PromiseKeeper` 等目前为 compat trait 桩/no-op。
   - **风险**：编译虽通过，但组件内拖放判定（原补丁 `0046`）、最前 Hitbox 判定（`0063`）、RTL 与无障碍语义可能出现运行时静默退化。
   - **回退路径**：若嵌入式回归发现拖放/Hitbox 失效，优先针对 `has_active_drag_of`（`0046`）与 `is_frontmost`（`0063`）补 `skwir-ui` 本地真实状态跟踪或收敛为最小 `gpui-fast` overlay，避免恢复旧版 Zed GPUI 0.2.2 全量补丁。
2. **宿主编译与真机交互证据（AC #4 / #5）**：
   - 缺 `skwir --no-default-features`、`skwir-macos-view`、`skwir-nsh-host` 的 `cargo check` / `cargo test` 完整通过证据；
   - 缺 NSH 宿主嵌入 Skwir 的真实 macOS 截图与 `compare_parity.py` 四联图（MAE / Match<=12），覆盖列表、图片、视频预览、组件内拖放、文件剪贴板协议复制/粘贴。
   - 本轮未执行 `nsh test --target macos --offline` 或 GUI 截图（遵循 `AGENTS.md` 后台纯无界面约束）。
3. **本机剪贴板 IPC 复跑**：
   - 需在 `zeron` IPC 在线或非沙箱环境复跑 `skwir-platform clipboard_files` 确认 `5/5 PASS` 与当前工作区一致。

---

## 5. 变更与交接文件

- **唯一新增文件**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1103_hel-verify-nsh90-to-coordinator_v29-r239o-gpui-fast-verify.md`
- **源码/热点/vendor 改动**：无（严格只读复核）
- **任务唯一标记**：`[V29-R239O-HEL-VERIFY-NSH-90]`
