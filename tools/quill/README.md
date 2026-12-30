# Quill 桌面端 Telegram 集成（NSH-88）

## 已拍板架构决策
- **Fork 仓库**：[`HibernalGlow/quill`](https://github.com/HibernalGlow/quill)（`venire` 分支，基线 `shinycake/quill@353b8c95` / `v2026.1230.7601`）。
  - **不放入 `Venire/vendor/` 或 `vendor/ptilo/vendor/`**；本地联调放在同级目录 `/Users/glow/Base/Code/Freya/quill`，主仓通过 [fork.lock](fork.lock) 锁定 commit。
- **承载模式**：首发 **Mode 2（独立进程拉起）**，由 `nsh/workbench/ext/venire-quill-native` 通过子进程拉起，崩溃隔离、零双 GPUI 冲突。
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

## 后续接入步骤（未在本轮改动 `App.tsx` / `nsh.json` 以免触发当前工作台全量重编）
1. 在 `nsh/workbench/nsh.json` 的 `dependencies` 中追加：
   `"venire-quill-native": { "path": "ext/venire-quill-native" }`
2. 在桌面端 Telegram 入口组件按需调用 `QuillNative.statusJson()` / `QuillNative.launch(...)`（移动端跳过挂载）。
3. 编译 `/Users/glow/Base/Code/Freya/quill`（`venire` 分支），并在配置自有 `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` 后用 `QUILL_TDJSON_PATH=~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib ./target/debug/quill --connect-smoke` 冒烟验收。
