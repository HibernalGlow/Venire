# NSH-88 调研评估：`venire-quill-native` 桌面独占与移动端零编译隔离方案

- **Round / Task**：V29-R165-HEL-TG-DESK-GATE（NSH-88）
- **基线参照**：`nsh/workbench/nsh.json`、`ext/venire-skwir-native/{Cargo.toml,src/lib.rs}`（只读调研，未改业务源码）
- **边界约束**：`App.tsx` 当前 448 行（<=600）；不动 `vendor/`；不碰 `theme.json` / `venire-ui/src/index.ts` / `ledger/`；不写 `done_queue.jsonl`

## 1. `nsh.json` 与 Cargo 条件链接写法

当前 `nsh/workbench/nsh.json` 仅通过 `dependencies` 声明本地 path 扩展（无平台 `targets` 字段），真正保证非桌面端零依赖的机制位于扩展自身 `Cargo.toml` 与 `#[cfg(...)]`：

- **`nsh.json`**：沿用 `venire-skwir-native` 模式新增：
  ```json
  "venire-quill-native": { "path": "ext/venire-quill-native" }
  ```
  注：若后续 NSH CLI 支持依赖级 `targets` 过滤，可附加 `"targets": ["macos", "windows", "linux"]`，但不作为唯一防线。
- **`ext/venire-quill-native/Cargo.toml`**：复刻 `venire-skwir-native` 独立 `[workspace]` + 目标隔离：
  ```toml
  [package]
  name = "venire-quill-native"
  version = "0.1.0"
  edition = "2024"
  publish = false

  [workspace]

  [features]
  default = []
  desktop-tdlib = ["dep:libc", "dep:serde_json"]

  [dependencies]
  nsh-core = "0.11.1"

  [target.'cfg(target_os = "macos")'.dependencies]
  nsh-platform-macos = "0.11.1"
  libc = "0.2"
  log = "0.4"
  serde_json = "1"
  ```
  若未来引入 Quill Rust crate，必须放入 `[target.'cfg(any(target_os = "macos", target_os = "windows", target_os = "linux"))'.dependencies]` 且仅在 `desktop-tdlib` 下启用；**禁止**将其放入顶层 `[dependencies]`，且**禁止**使用 `build.rs` 静态链接 TDLib。
- **`src/lib.rs` 门控模式**（对齐 `SkwirNative`）：
  - 顶层 `#[native_module("venire-quill-native")]` 暴露轻量 `QuillNative::{available() -> bool, dylib_path() -> String}`；
  - `#[cfg(not(target_os = "macos"))]`（或非桌面 target）直接返回 `false` / `String::new()`；
  - 所有 `dlopen` / `dlsym` / C ABI 封装收入 `#[cfg(target_os = "macos")] mod macos`（及对应桌面分支），缺失 dylib 时仅记录 `LAST_ERROR`，不 panic。

## 2. Android / iOS 构建图零 Quill / 零 TDLib 校验门禁

在宿主机 CI / AGY 验收入口固化 4 条硬门禁（任一失败即阻断移动端构建）：

1. **Cargo 依赖树门禁**：
   - `cargo tree --target aarch64-linux-android -e normal,build` 不得出现 `quill` / `tdlib` / `tdjson` / `openssl`（TDLib 传递依赖）。
   - `cargo tree --target aarch64-apple-ios -e normal,build` 同上。
2. **原生产物符号/库门禁**：
   - 解包 Android APK/AAB（`lib/*/`）与 iOS `.app/Frameworks/`，确认零 `libtdjson.*`、`libquill*`。
3. **编译期特征门禁**：
   - 移动端构建命令不得传入 `--features desktop-tdlib`，且 `venire-quill-native` 在移动端仅编入 `nsh-core` stub。
4. **静态扫描门禁**：
   - 检查 `nsh/workbench/ext/venire-quill-native/Cargo.toml` 顶层 `[dependencies]` 仅允许 `nsh-core`；禁止跨平台 `build.rs` 探测或拉取 TDLib。

## 3. macOS `libtdjson.dylib` 运行时搜索顺序（方案 B + 方案 A）

对齐 `venire-skwir-native::macos::candidate_paths()` 与 `OnceLock` + `libc::dlopen(RTLD_NOW | RTLD_LOCAL)` 语义，按**显式覆盖 → 包内随附（方案 B）→ 开发回退**排序：

1. **方案 A（外部显式覆盖）**：环境变量 `QUILL_TDJSON_PATH`（指向绝对文件路径，文件存在即优先加载；便于本地调试或用户自备签名 dylib）。
2. **方案 B（App Bundle 标准随附）**：`<App>.app/Contents/Frameworks/libtdjson.dylib`（由 `current_exe().parent().parent()` 推导，与 Skwir `bundle_dylib_candidates` 一致）。
3. **扁平布局回退**：`<exe_dir>/Frameworks/libtdjson.dylib`，再其次相对路径 `Frameworks/libtdjson.dylib`。
4. **开发态回退（可选、仅 debug）**：`$VENIRE_ROOT/build/quill/.../libtdjson.dylib` 或 Homebrew 路径；release 严禁扫描 `/opt/homebrew` 以防 ABI 漂移。

加载失败/缺失时 `QuillNative.available()` 返回 `false`，UI 自动降级为“未检测到桌面 TDLib / 可配置 `QUILL_TDJSON_PATH`”，不崩溃、不影响主工作台。

## 4. `App.tsx` 薄接入边界（保持 <=600 行）

- **现状**：`App.tsx` 448 行，距 600 行红线仅余 152 行缓冲。
- **接入约束**（新增至 `App.tsx` 控制在 <=15 行）：
  - 仅在桌面路由/Tab 切换分支按需挂载 `<QuillHost />`（单独文件放在扩展/页面目录，不堆积在 `App.tsx`）；
  - 启动期零 TDLib 预加载：仅在用户进入 Telegram/Quill 入口时调用 `QuillNative.available()`；
  - 状态管理、消息流、鉴权、下载与 `QUILL_TDJSON_PATH` 提示全部下沉到独立组件与 `venire-quill-native`；
  - 移动端通过平台分支跳过 `<QuillHost />` 渲染与原生模块调用，保持零运行时开销。
