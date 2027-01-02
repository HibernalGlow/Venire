# [V29-R242R-HEL-VERIFY-NSH90] 只读架构盘点 — NSH-90 Skwir 与 NSH 宿主迁移至 `gpui-fast 0.1.25`

- **Task**: `NSH-90` (`ordinal: 90000`, `milestone: m-2`, `dependencies: []`, `labels: nsh, skwir, gpui-fast, macos, architecture, neon-only, p1`)
- **Marker**: `[V29-R242R-HEL-VERIFY-NSH90]`
- **Date**: 2027-01-01
- **Status**: `PARTIAL / BLOCKED`（只读架构盘点完成；受 `<5Gi` 磁盘红线约束未执行构建与截图，**不得标为 `VERIFIED`**）
- **Host / Runner**: `glow-air`（`client:run_command`；未触碰任何源码、热点文件、`vendor/` 或用户原生 Telegram / 远程浏览器 / Quill 会话）

---

## 1. 环境与红线核查（实测）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 磁盘可用空间 | `df -h / /Users/glow` | `0` | `/System/Volumes/Data`: `460Gi` 总量 / `427Gi` 已用 / **`4.9Gi` 可用（99%）**（`<5Gi` 红线，严格禁止 Cargo/nsh 构建与截图采样） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, **`IPC: not listening on 127.0.0.1:27654`** |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| 仓库 HEAD 与脏工作区 | `git -C Wulfperl rev-parse --short HEAD` / `status --short` | `0` | `Wulfperl`: `e673919`（`34` 项未提交改动）；`vendor/skwir`: `e1e3b5ea7`（`23` 项未提交改动）——均原样保留 |
| Venire 热点文件 | `git -C Venire status --short nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/` | `0` | **0 改动** |
| 行数核对 | `wc -l gpui_compat.rs App.tsx` | `0` | `gpui_compat.rs`: **`444` 行**；`nsh/workbench/App.tsx`: **`711` 行**（超出 `<=600` 目标，低于 `<=1000` 硬上限） |

---

## 2. 宿主版本与依赖边界盘点

| 层级 / Crate | 配置文件 | 当前 GPUI / NSH 版本锁定 | 关键特性开关 |
| --- | --- | --- | --- |
| `Wulfperl/embed` workspace | `Wulfperl/embed/Cargo.toml` | `members`: `vendor/nsh-platform-gpui`, `skwir-nsh-host`, `skwir-macos-view`；`[patch.crates-io]` 覆盖 `xdg-mime`/`syntect`/`two-face`/`jpeg-decoder`/`async-process`/`async-task`/`oo7` | 无独立 GPUI patch（各成员锁定 `gpui-fast`） |
| `skwir-nsh-host` | `Wulfperl/embed/skwir-nsh-host/Cargo.toml` | `gpui = { package = "gpui-fast", version = "0.1.25" }`；`gpui_platform = { package = "gpui-fast-platform", version = "0.1.25" }`；`nsh-platform-gpui` (path) | `default-features = false`；`gpui`: `["font-kit"]`；`gpui_platform`: `["font-kit", "runtime_shaders"]`；`nsh-platform-gpui`: `["runtime-shaders", "js"]`；`skwir`/`skwir-ui`: `default-features = false` |
| `skwir-macos-view` | `Wulfperl/embed/skwir-macos-view/Cargo.toml` | `gpui-fast 0.1.25` + `gpui-fast-platform 0.1.25`；`crate-type = ["cdylib"]` (`venire_skwir_view`) | `skwir`/`skwir-ui`: `default-features = false` |
| `nsh-platform-gpui` | `Wulfperl/embed/vendor/nsh-platform-gpui/Cargo.toml` | `version = "0.12.0"`；`gpui-fast 0.1.25` + `gpui-fast-platform 0.1.25`；macOS 依赖 `nsh-platform-apple = "=0.12.0"` / `objc2 0.6` / `objc2-app-kit 0.3.2` | Linux `gpui_platform` 含 `wayland`/`x11`；macOS 仅 `font-kit`（加 feature `runtime-shaders`） |
| `venire-skwir-native` | `Venire/nsh/workbench/ext/venire-skwir-native/Cargo.toml` | `nsh-core = "0.12.0"`；macOS `nsh-platform-macos = "0.12.0"`、`dispatch2 0.3.1`、`objc2 0.6.5`、`objc2-app-kit 0.3.2` | 独立 `[workspace]`；不直接依赖 `gpui-fast` |
| `nsh/workbench/nsh.json` | `Venire/nsh/workbench/nsh.json` | `nsh-m3`: `github: "H2Sxxa/nsh-m3"`, `rev: "main"`；`venire-skwir-native`: `path: "ext/venire-skwir-native"` | 漂移风险：未锁 `0.3.3` tag/commit（见 `r239o` 记录 `nsh.lock` 为 `0.4.3`） |

> 注：与 `NSH-90` 建卡时（2026-12-30）相比，清单层 `gpui-fast 0.1.25` 迁移已实际落地；`vendor/skwir/crates/ui/src/gpui_compat.rs`（444 行）已充当 Zed GPUI 私有补丁 API 的兼容 shim 层。

---

## 3. 原生组件注册与嵌入生命周期边界

### A. NSH 宿主侧（`Wulfperl/embed/skwir-nsh-host/src/main.rs`）
- **组件注册表**：`Components::default()` 通过 `components.register("skwir.workspace", ...)` 注册 `SkwirNativeComponent`（实现 `nsh_platform_gpui::NativeComponent`）。
- **渲染与指令桥接**：
  - `render()` 直接返回 `Some(self.handle.shell.clone().into_any_element())`。
  - `set_prop()` 支持 `path` / `location` 导航并调用 `emit_state()`。
  - `command()` 支持 `navigate`、`invoke`（转发至 `skwir_core` 命令队列并 `wake()`）、`state`。
- **JS 侧挂载**：`INLINE_SKWIR_PICKER_JS` 创建 `element("native")` 并设置 `component = "skwir.workspace"`。
- **共享宿主模式**：`CoWindowHost` 同一 `gpui::Window` 内共存 4 种模式：`InlineNative`（Rossi Picker）、`Reader`（Rossi Reader）、`Split`（360px NSH 面板 + Skwir shell）、`SkwirOnly`。
- **扩展与穿透**：`register_rossi_extensions()` 注册 `rossi-archive` provider 及 3 条右键菜单项（`rossi.open_in_reader` / `rossi.browse_archive` / `rossi.force_enter_dir`），通过 `OpenEntryCallback` 接管打开行为；支持 `--smoke-headless`（`gpui_platform::headless()`）。

### B. Skwir 嵌入 API 侧（`Wulfperl/vendor/skwir/crates/ui/src/embed.rs`）
- **唯一入口**：`mount_embedded_shell(app, EmbeddedOptions, window, cx) -> EmbeddedHandle`。
- **所有权边界**：
  - 宿主掌控：`gpui::Window`、`rem_size`、窗口位置/分屏（`embedded_shape` 强制 `split: false`）、退出/关闭（`on_close`）、条目激活拦截（`on_open_entry`）。
  - Skwir 掌控：文件视图、Core 引擎、命令/keymap（可选 `install_keymap`）、主题、单一 `EmbeddedViews` wake/pump 循环（每 Core 一个 waker，防多卡饥饿）。
- **初始化**：`prepare_embedded_app()` 补齐 `settings::declare`、`session::declare`、`commands::declare_all`、`suggestions::register`、`settings_packs::register`、`desktop_style::start`、`fonts::read_ahead`。
- **分离/释放**：`EmbeddedHandle::detach()` 先 `set_suspended(true)` 再移除 view 并调用 `shell.leave()`。

---

## 4. 平台剪贴板文件协议边界（已解耦，独立保留）

- **模块位置**：`Wulfperl/vendor/skwir/crates/platform/src/clipboard_files.rs`（约 460 行），在 `crates/platform/src/lib.rs` 中 **无条件导出 `pub mod clipboard_files;`**（不依赖 `gpui`，不受 `desktop-host` 关闭影响）。
- **公共 API**：`ClipboardFiles { paths, cut, others, references }`、`write_files()`、`read_files()`、`read_own_text()`、`clear_own_files()`、`take_gone()`、`files_moved()`。
- **macOS 实现边界**：
  - 使用 `objc2-app-kit` 的 `NSPasteboard` / `NSPasteboardItem` / `NSPasteboardTypeFileURL` / `NSPasteboardTypeString` / `NSPasteboardWriting`。
  - 字节级百分号编码 `file_url()` / `path_of_file_url()`（区分 NFC/NFD 与非 UTF-8 字节）。
  - 保留 Finder `file:///.file/id=...` 文件引用（`url.isFileReferenceURL()`）与非 file URL（`others`，如 `sftp://...`）。
  - 使用 `changeCount` 跟踪自有写入缓存与剪切语义；`files_moved()` 在 macOS 上为 no-op（Finder 剪贴板无 cut 标记）。
  - 内置 5 项单测（仅 `file_urls_keep_a_name_byte_for_byte` 不依赖 `pboard` Mach IPC；其余 4 项依赖真实 `NSPasteboard::pasteboardWithName:`）。
- **非 macOS 回退**：内存 `static STATE: Mutex<Option<(ClipboardFiles, String)>>` 桩实现。

---

## 5. `models-3d` 与 `desktop-host` 隔离边界

- **`skwir-ui/Cargo.toml`**：
  - `default = ["desktop-host"]`
  - `desktop-host = []`（控制窗口 chrome、休眠抑制、托盘、promised files、chooser parent handle）
  - `models-3d = []`（默认关闭，`paint_mesh` 3D 渲染隔离）
- **`skwir/Cargo.toml`**：
  - `default = ["mimalloc", "desktop-host"]`
  - `desktop-host = ["skwir-ui/desktop-host"]`
  - `models-3d = ["dep:skwir-plugin-models", "skwir-ui/models-3d"]`（`skwir-plugin-models` 已设为 `optional = true`）
- **已知与 `gpui_compat.rs` 相关的桩实现风险清单**：
  - `AppCompatExt::has_active_drag_of` 恒返回 `false`（原补丁 `0046` 组件内拖放语义退化风险）。
  - `WindowCompatExt::layout_direction` / `StyledCompatExt::{layout_direction, text_direction}` / `LayoutDirection::of_text` 为 LTR/`None` 桩（RTL 退化风险）。
  - `StatefulCompatExt::{aria_*, optional_tooltip}`、`StyledCompatExt::ground`、`ApplicationCompatExt::on_should_quit`、`ListStateCompatExt::set_overdraw` 为 no-op。
  - `PromisedFiles` / `PromiseKeeper` 为空实现（仅 `standalone` 需要，但需确保 `embedded` 不误触发空写入）。
  - `TextLayoutCompatExt::{inline_boxes, row_bounds_for_index, row_edges}` 与 `ShapedLineCompatExt::selection_ranges` 为空/默认返回值。
  - `RenderImageCompatExt::into_frames` 返回空 `Vec`（若缩略图/动图路径依赖该函数将静默失效）。
  - `KeyBindingCompatExt::new_for_os` 使用 `Box::leak` 缓存（`OnceLock<Mutex<HashSet<&'static str>>>`），仅适合有限键绑定集合，不应传入动态字符串。

---

## 6. 迁移收敛步骤与风险矩阵

### 建议执行顺序（须在磁盘空间恢复 `>=5Gi` 且由 `Neon` / 授权执行者推进）
1. **释放磁盘空间**：清理非活跃 Cargo 缓存/临时产物，确保可用空间恢复 `>=10Gi` 后再执行任何构建。
2. **宿主编译与依赖验收（AC #4）**：
   - 使用统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 依次运行 `cargo check`：`skwir --no-default-features`、`skwir-macos-view`、`skwir-nsh-host`。
   - 核对 `nsh/workbench/nsh.json` 中 `nsh-m3` 版本漂移（锁定 `0.3.3` 或更新 `AGENTS.md`）。
3. **补齐 `gpui_compat.rs` 高危桩的真实实现或本地状态跟踪**：
   - 优先级 P0：`has_active_drag_of`（补丁 `0046`）、`RenderImageCompatExt::into_frames`、`ShapedLineCompatExt::selection_ranges`。
   - 优先级 P1：`optional_tooltip`、`layout_direction` / `text_direction`、`on_should_quit`。
4. **剪贴板 IPC 单测复跑（AC #3）**：
   - 待 `zeron` IPC 恢复在线或非沙箱终端执行 `cargo test -p skwir-platform clipboard_files -- --nocapture`，确认 `5/5 PASS`。
5. **真实 macOS 宿主回归与四联图（AC #5）**：
   - 运行 `skwir-nsh-host --smoke-headless` 与真实 macOS 窗口回归，覆盖：列表浏览、图片/视频预览、组件内拖放、`NSPasteboard` 文件复制/粘贴，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图记录 `MAE` / `Match(<=12)`。
6. **子模块与提交规范（AC #6）**：
   - 先梳理 `Wulfperl`（34 项）与 `vendor/skwir`（23 项）既有未提交改动边界，按「先子后主」提交，不混入他人并行改动。

### 核心风险汇总
| 风险项 | 等级 | 影响 | 缓解策略 |
| --- | --- | --- | --- |
| 本机可用磁盘仅 `4.9Gi`（99%） | **高** | Cargo/nsh 编译随时触发 `no space left on device` | 严格禁止本轮构建；先清理再验证 |
| `gpui_compat.rs` no-op 桩 | **高** | 拖放 `0046`、文本选区、动图帧、tooltip、RTL 静默退化 | 回归前逐项对关键路径补真实实现或本地状态跟踪 |
| `zeron` IPC 未监听 (`127.0.0.1:27654`) | **中** | 沙箱内 `pboard` Mach IPC 受限，4/5 剪贴板单测无法复跑 | 恢复 Zeron IPC 或切非沙箱 Paseo 终端复跑 |
| `nsh-m3` 版本漂移（`rev: "main"`） | **中** | 跨机器/重装构建不可复现，与 `AGENTS.md` `0.3.3` 基线不一致 | 锁定具体版本/commit |
| `App.tsx` 711 行 | **低** | 超过 `<=600` 行软目标（未超 `1000` 行硬上限） | 后续按领域拆出 `venire-ui` 组件 |
| `Wulfperl`/`vendor/skwir` 并行脏改动（34/23 项） | **中** | 误提交或覆盖他人修改 | 保持只读盘点，按文件精确隔离 |

---

## 7. 未验证项与交付声明

- **未执行项（受 `<5Gi` 磁盘红线及 `neon-only` 只读约束禁止）**：
  - 未运行任何 Cargo / `nsh test` 构建；
  - 未运行 `skwir-platform clipboard_files` 真机 IPC 单测；
  - 未采集 Flutter / NSH 真实截图与 `compare_parity.py` 四联图（无 MAE/Match 实测值）。
- **本轮唯一新增交接文件**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/20270101-1756_hel-verify-nsh90-to-coordinator_v29-r242r-gpui-fast-audit.md`
- **源码 / 热点 / `vendor/` 改动**：无。
- **任务唯一标记**：`[V29-R242R-HEL-VERIFY-NSH90]`
