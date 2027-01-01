# V29-R239A-HEL-NSH-106 · Skwir 双击压缩包阅读、Reader 输入隔离与后端回退交接

- **任务标记**：`V29-R239A-HEL-NSH-106`
- **任务卡**：`backlog/tasks/nsh-106 - Skwir-压缩包阅读与输入隔离.md`（`ordinal: 106000`，`dependencies: []`，状态保持 `In Progress`）
- **来源 → 目标**：`hel` → `coordinator`
- **时间**：`2027-01-01T10:40:00-08:00`
- **边界声明**：仅修改独立 Skwir/Reader 适配文件与新增隔离单测，未触碰任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram / Quill 会话。

## 1. 核对结果与最小改动

1. **后端注册边界确认（AppKit 独享 `dev.venire/skwir`）**：
   - `nsh/workbench/ext/venire-skwir-native/src/lib.rs` 仅在 `#[cfg(target_os = "macos")] #[nsh_core::prelude::native_components(macos)]` 下注册 `dev.venire/skwir`，并通过 `MACOS_COMPONENT_REGISTERED` 原子标记阻止未注册后端执行 `dlopen`。
   - `nsh/workbench/src/wulfperlTabViewHelpers.ts` 的 `canMountSkwirNativeView(platformInfo, dylibAvailable)` 对 `gpui`、`web`、`linux`、`android`、`terminal` 全部返回 `false`，保证非 AppKit 后端自动回退到跨平台浏览器面板。
2. **压缩包 CBZ/ZIP/CBR/RAR 识别与相邻书本导航补齐**：
   - `nsh/workbench/src/skwirOpenContract.ts`：新增 `isSkwirArchivePath(path)`（大小写不敏感匹配 `.cbz` / `.zip` / `.cbr` / `.rar`），并在 `classifySkwirOpenTarget` 增加扩展名兜底（防止后端未填 `isArchive` 标志时被误判为 `unsupported`）。
   - `nsh/workbench/src/skwirReaderBridge.ts`：导入 `isSkwirArchivePath`，在 `buildSiblingBookNavigation` 中支持按 `!entry.isDir && (entry.isArchive || isSkwirArchivePath(entry.path))` 构建相邻书本切换列表。
3. **Reader 期间输入隔离加固**：
   - `nsh/workbench/src/WulfperlSkwirSections.tsx`：在网格卡片、网格「阅读目录」按钮、列表行及列表「阅读目录」按钮共 4 处 `onPress` 回调补充 `if (props.active())` 守卫，确保即使事件绕过容器 `pointerEvents: "none"` 也不会在 Reader 打开期间误触发底层浏览或打开新书。
4. **独立单元测试**：
   - 新增 `nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts`（通过 `mock.module("venire-wulfperl-native", ...)` 隔离原生绑定，直接测试真实导出函数）：覆盖后缀大小写识别、无 `isArchive` 标志分类与相邻导航、仅 macOS AppKit 允许挂载原生视图、双击防重入、坏包 `failOpen` 重试/退出与过期 `epoch` 隔离。

## 2. 实测验证结果

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 69143`), mode `synced`, IPC 未监听 |
| `/opt/homebrew/bin/bun test nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts` | `0` | **4 pass, 0 fail, 41 expect() calls** |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh --version` | `0`（stderr 报错） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱限制） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱限制） |

## 3. 未验证范围与阻塞项（不得标为 VERIFIED）

- **工具链阻塞**：
  - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `nsh-m3` 要求 `nsh 0.12.0`。
  - `client:run_command` 沙箱内 `/Users/glow/.nsh/bin/nsh` 与 `RUSTUP_HOME=/Users/glow/.rustup` 不可执行/不可写。
- **图形界面与四联图未验证**：
  - 遵守后台测试隔离规范，未在用户桌面启动任何 GUI 宿主。
  - 无真实双击事件、右键/长按/拖拽隔离实测、无 760px 断点双向拖动实测。
  - 无 Flutter/NSH 同尺寸同主题同状态原图、无四联图（`compare_parity.py`）、无 MAE / Match(<=12) 数值。
- **建议后续动作**：
  - 在具备 `nsh 0.12.0` 与可写 rustup 环境的宿主机复跑 `SkwirOpenContract.test.tsx`、`skwirReaderBridge.test.ts` 与 `venire-skwir-native` Rust 单测；
  - 在隔离图形环境补齐 AC #1–#4 交互录屏、Flutter/NSH 双端截图与四联图 parity 报告后再评估是否转为 `VERIFIED`。

## 4. 变更与交接文件

- `nsh/workbench/src/skwirOpenContract.ts`
- `nsh/workbench/src/skwirReaderBridge.ts`
- `nsh/workbench/src/WulfperlSkwirSections.tsx`
- `nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts`
- `nsh/migration/handoffs/20270101-1040_hel-to-coordinator_v29-r239a-nsh106-skwir-archive-isolation.md`

任务唯一标记：`V29-R239A-HEL-NSH-106`
