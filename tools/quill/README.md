# Quill 桌面端 Telegram 集成（NSH-88）

## 已拍板架构决策
- **Fork 仓库**：[`HibernalGlow/quill`](https://github.com/HibernalGlow/quill)（`venire` 分支，基线 `shinycake/quill@353b8c95` / `v2026.1230.7601`）。
  - **不放入 `Venire/vendor/` 或 `vendor/ptilo/vendor/`**；本地联调放在同级目录 `/Users/glow/Base/Code/Freya/quill`，主仓通过 [fork.lock](fork.lock) 锁定 commit。
- **承载模式（双轨内嵌，直接取代 Telegram 站点内容区）**：
  - **外层侧栏保持 Venire 原版**：参考 Flutter `PtiloStandaloneSiteShell`，保留外层 `VenireSidebar`（工作区切换器、气泡槽、收起与定制），由 [quillContract.ts](../../nsh/workbench/src/quillContract.ts) 映射 Telegram 导航项（`tg:chats` / `tg:contacts` / `tg:calls` + 13 项菜单动作，一一对应 Quill `SidebarTab` 与 `main_menu_grid::Entry` / `NavigationAction`），不再双开重复侧栏。
  - **macOS `native`（AppKit）后端**：与 `venire-skwir-native` / `skwir-macos-view` 同构，通过 `#[native_components(macos)]` 注册 `dev.venire/quill`，动态加载 `libvenire_quill_view.dylib`（无边框 `NSView` 填满内容区）。
    - C ABI：`venire_quill_create` / `venire_quill_bind` / `venire_quill_frame` / `venire_quill_next_target` / `venire_quill_command` / `venire_quill_drop` / `venire_quill_set_theme`。
    - 安全门禁：`MACOS_COMPONENT_REGISTERED` 原子布尔守卫；`nsh-platform-gpui 0.11.1` 下 JS `platform.name` 仍为 `"macos"`，必须通过 Rust 门禁防止在 `gpui` / `gpui-slim` 宿主误 `dlopen` 第二套 GPUI 运行时。
    - 指令 JSON：`{ "type": "tab", "tab": "chats|contacts|calls" }`、`{ "type": "navigate", "action": "<menu_id>" }`、`{ "type": "search", "query": "..." }`、`{ "type": "setTheme", "mode": "dark|light" }`。
  - **`gpui` 后端**：两个桌面 GPUI 宿主启用 `with-quill` 时共用 [quill_component.rs](../../nsh/workbench/hosts/venire-gpui-host/src/quill_component.rs)，在同一进程挂载 Quill 并注册事件回调。
  - **回退模式（Mode 2）**：`libvenire_quill_view.dylib` 尚未构建或非 AppKit 宿主时，[QuillTelegramTabView.tsx](../../nsh/workbench/src/QuillTelegramTabView.tsx) 显示运行状态卡片并允许子进程拉起独立 Quill（通过 `QUILL_TDJSON_PATH` / `QUILL_DATA_ROOT` / `VENIRE_QUILL_IPC_SOCKET` 联动）。
- **TDLib `1.8.73`（外置共享，不进安装包）**：
  - 存放路径：`~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib`（与 `.freya/shared/` 下 `dictionaries/`、`models/`、`resources/` 同级）。
  - 宿主严格按 `QUILL_TDJSON_PATH` → `~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib` → `$VENIRE_ROOT/build/quill/libtdjson.dylib` 解析并显式注入 `QUILL_TDJSON_PATH`；**绝不搜索 Homebrew**。
- **凭据隔离**：使用 Venire/NSH 自注册的 `TELEGRAM_API_ID` / `TELEGRAM_API_HASH`（或别名 `QUILL_API_ID` / `QUILL_API_HASH`），严禁复用 Quill 官方发行版凭据。状态查询绝不返回或记录 `api_hash`。
- **数据目录隔离**：默认 `~/.freya/projects/quill`（复用 Quill 原生环境变量名 `QUILL_DATA_ROOT` 透传）。

## 上游源码实测核查清单（`353b8c95` / `v2026.1230.7601`）
| 核查项 | 实测结果 |
| --- | --- |
| GPUI 版本 | 内嵌库使用 **`gpui-pre`**，同时在 `third_party/` patch 了 `gpui 0.3.0`、`gpui-base 1.2.0`、`gpui-component 1.2.0`、`gpui_platform_macos 0.3.0` |
| Rust toolchain | `1.101.0`（`rust-toolchain.toml`） |
| TDLib 版本 | `1.8.73`（`61f2c63ee8aa0020f00d1d937b3eefb47a466767`，见 `docs/build.md`） |
| 本机已就位 TDLib | 已从 `/Applications/Quill.app/Contents/Frameworks/` 复制 `libtdjson.dylib`（42M, 1.8.73, arm64）+ 同级 `libssl.3.dylib` + `libcrypto.3.dylib` 至 `~/.freya/shared/runtime/tdlib/1.8.73/`（满足 `@loader_path` 依赖，无需重编 TDLib） |
| `QUILL_TDJSON_PATH` | 优先读环境变量，其次可执行文件同级 bundle，**绝不搜索 Homebrew**（`docs/credentials.md`） |
| 凭据注入 | 环境变量 `TELEGRAM_API_ID` / `TELEGRAM_API_HASH`（或 `QUILL_API_*`），或 gitignored `.env` / `quill.local.env`；自带 `--connect-smoke` 无窗口冒烟参数 |
| `QUILL_DATA_ROOT` | 上游原仅在 `#[cfg(feature = "demo-capture")]` 开启；**已在 `HibernalGlow/quill:venire` 分支放开**（非测试构建生效） |
| 媒体联动 IPC | **已在 `HibernalGlow/quill:venire` 分支新增 `src/ui/venire_ipc.rs`**，在 `open_media_viewer_at` 中向 `VENIRE_QUILL_IPC_SOCKET` 发送 `open_in_reader` JSON 行（失败或未配置时自动回退 Quill 内置查看器） |

## 同进程图标与侧栏（NSH-88）

- 两个 GPUI 宿主都通过 fork 的 `EmbeddedQuill::new` 调用 `crates/quill-macos-view/src/embedded_assets.rs`。每个 GPUI App 只注册一次 Quill 图标，保留宿主已有资源，缺失的图标由独立版的 `QuillAssets` 提供。fork 的 `third_party/gpui-fast/src/app.rs` 提供 `App::set_asset_source`，与 `Application::with_assets` 共用同一套资源和 SVG 渲染器初始化逻辑。
- 外层侧栏每次点选只发送一条 `tab` 命令，包括重新点选当前标签。Quill 的 `src/ui/venire_embed.rs::show_host_tab` 退出设置、资料等覆盖页面并显示对应列表。宽屏保留当前对话，单栏沿用 Quill 的返回逻辑。独立版内部标签行为不变。

## 消息媒体操作（NSH-88 / NSH-105）

- 内嵌聊天中，单击图片沿用 Reader。单击视频或媒体右上角的「详情」（窄图块显示信息图标）打开 Venire 详情并展开侧栏。相册从点中的原件开始，仅展示同组可用原件。未揭开的剧透、阅后即焚媒体和上传中的消息不提供该按钮。
- 支持串流的视频通过 Quill 的 `StreamBuffer` 按范围读取，已缓冲内容可立即播放，拖动时 TDLib 按偏移补齐。仅向内嵌详情交接临时回环地址 `streamUrl`，详情与 Reader 共用它，关闭详情或离开聊天即释放。无法串流的视频沿用 Quill 查看器。图片详情等待原图时提示下载，离开、取消或改点其他媒体后丢弃旧请求。
- fork 中的 `history/venire_detail.rs` 复用 Quill 的媒体按钮，`media_viewer/venire.rs` 选择原件和相册，`play_intent.rs` 跟踪本次聊天的下载，`venire_ipc.rs` 通过进程内回调发送 `open_image_detail` 或 `open_in_reader`。独立进程 socket 仍使用 Reader。宿主沿用 `quillContract.ts`、`quillMedia.ts` 和 `AppWorkspacePages.tsx`。
- 离线交互测试在 fork 的 `history/venire_detail_tests.rs`，使用 GPUI `TestAppContext` 和模拟聊天，不创建系统窗口。验证期间不要启动会打开窗口的截图演示。

## 本机开发

从 Venire 根目录执行，使用与 AppKit Skwir 相同的内盘缓存。

```sh
export CARGO_TARGET_DIR="$PWD/nsh/workbench/target"
(cd ../quill && RUSTUP_TOOLCHAIN=nightly RUSTC_WRAPPER="" CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=1 RUSTFLAGS="-Z share-generics=y" cargo build --locked -p quill-macos-view)
nm -gU "$CARGO_TARGET_DIR/debug/libvenire_quill_view.dylib" | grep _venire_quill_
task nsh NSH_TARGET=native
```

调试版会查找该目录中的 dylib。发布包从 Contents/Frameworks 加载。AppKit 用 next_target(false) 让 Quill 管理自己的 Metal layer。GPUI 宿主不加载此库，未启用 `with-quill` 时注册 quill_stub。

桌面 Telegram 由 App.tsx 调用 buildQuillSidebarDestinations，AppWorkspacePages.tsx 只挂载 hideSidebar 的 QuillTelegramTabView。导航经 quillContract.ts、venire-quill-native 转至 Quill 的 src/ui/venire_embed.rs。独立客户端的 wait-phone 冒烟结果不能证明嵌入视图已显示。
