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
  - **`gpui` 后端**：规划走零 dylib 同进程 `NativeComponent`（Quill 已直接依赖 `gpui-fast 0.1.25`）。
  - **回退模式（Mode 2）**：`libvenire_quill_view.dylib` 尚未构建或非 AppKit 宿主时，[QuillTelegramTabView.tsx](../../nsh/workbench/src/QuillTelegramTabView.tsx) 显示运行状态卡片并允许子进程拉起独立 Quill（通过 `QUILL_TDJSON_PATH` / `QUILL_DATA_ROOT` / `VENIRE_QUILL_IPC_SOCKET` 联动）。
- **TDLib `1.8.73`（外置共享，不进安装包）**：
  - 存放路径：`~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib`（与 `.freya/shared/` 下 `dictionaries/`、`models/`、`resources/` 同级）。
  - 宿主严格按 `QUILL_TDJSON_PATH` → `~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib` → `$VENIRE_ROOT/build/quill/libtdjson.dylib` 解析并显式注入 `QUILL_TDJSON_PATH`；**绝不搜索 Homebrew**。
- **凭据隔离**：使用 Venire/NSH 自注册的 `TELEGRAM_API_ID` / `TELEGRAM_API_HASH`（或别名 `QUILL_API_ID` / `QUILL_API_HASH`），严禁复用 Quill 官方发行版凭据。状态查询绝不返回或记录 `api_hash`。
- **数据目录隔离**：默认 `~/.freya/projects/quill`（复用 Quill 原生环境变量名 `QUILL_DATA_ROOT` 透传）。

## 上游源码实测核查清单（`353b8c95` / `v2026.1230.7601`）
| 核查项 | 实测结果 |
| --- | --- |
| GPUI 版本 | 已直接依赖 **`gpui-fast 0.1.25`**，同时在 `third_party/` patch 了 `gpui 0.3.0`、`gpui-base 1.2.0`、`gpui-component 1.2.0`、`gpui_platform_macos 0.3.0` |
| Rust toolchain | `1.101.0`（`rust-toolchain.toml`） |
| TDLib 版本 | `1.8.73`（`61f2c63ee8aa0020f00d1d937b3eefb47a466767`，见 `docs/build.md`） |
| 本机已就位 TDLib | 已从 `/Applications/Quill.app/Contents/Frameworks/` 复制 `libtdjson.dylib`（42M, 1.8.73, arm64）+ 同级 `libssl.3.dylib` + `libcrypto.3.dylib` 至 `~/.freya/shared/runtime/tdlib/1.8.73/`（满足 `@loader_path` 依赖，无需重编 TDLib） |
| `QUILL_TDJSON_PATH` | 优先读环境变量，其次可执行文件同级 bundle，**绝不搜索 Homebrew**（`docs/credentials.md`） |
| 凭据注入 | 环境变量 `TELEGRAM_API_ID` / `TELEGRAM_API_HASH`（或 `QUILL_API_*`），或 gitignored `.env` / `quill.local.env`；自带 `--connect-smoke` 无窗口冒烟参数 |
| `QUILL_DATA_ROOT` | 上游原仅在 `#[cfg(feature = "demo-capture")]` 开启；**已在 `HibernalGlow/quill:venire` 分支放开**（非测试构建生效） |
| 媒体联动 IPC | **已在 `HibernalGlow/quill:venire` 分支新增 `src/ui/venire_ipc.rs`**，在 `open_media_viewer_at` 中向 `VENIRE_QUILL_IPC_SOCKET` 发送 `open_in_reader` JSON 行（失败或未配置时自动回退 Quill 内置查看器） |

## 后续接入步骤（macOS `native` dylib + `gpui` 直嵌）
1. 在 `nsh/workbench/nsh.json` 的 `dependencies` 中追加：
   `"venire-quill-native": { "path": "ext/venire-quill-native" }`
   并在 `nsh/workbench/hosts/venire-gpui-host/src/main.rs` 保留零依赖 `quill_stub`，确保 `gpui-minimal` / `gpui-slim` 不依赖 `nsh-platform-macos`。
2. 在 `nsh/workbench/App.tsx` / `AppWorkspacePages.tsx` 中，当 `activeWorkspace().id === "telegram"`（或 `archetype === "messaging"`）时：
   - 外层 `VenireSidebar` 切换为 `buildQuillSidebarDestinations()`；
   - 内容区渲染 `<QuillTelegramTabView hideSidebar={true} ... />`，点击侧栏项时通过 `resolveQuillNavCommand(id)` 直达 Quill 内容区（移动端保持零挂载）。
3. 在 `/Users/glow/Base/Code/Freya/quill`（`venire` 分支）实现 `quill-macos-view` 产出 `libvenire_quill_view.dylib`（导出 `venire_quill_{create,bind,frame,next_target,command,drop,set_theme}`），建议将 `CARGO_TARGET_DIR` 指向外置盘 `/Volumes/BOX/`。
4. 编译独立 Quill 后用 `QUILL_TDJSON_PATH=~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib ./target/debug/quill --connect-smoke` 冒烟验收（已验证 `SMOKE_OK wait-phone`）。
