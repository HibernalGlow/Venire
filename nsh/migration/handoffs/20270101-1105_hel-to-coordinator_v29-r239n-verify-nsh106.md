# V29-R239N-HEL-VERIFY-NSH-106 · NSH-106 只读复核报告（防返工）

- **任务标记**：`V29-R239N-HEL-VERIFY-NSH-106`
- **任务卡**：`backlog/tasks/nsh-106 - Skwir-压缩包阅读与输入隔离.md`（`ordinal: 106000`，`dependencies: []`，状态保持 `In Progress`，AC #1–#4 均未勾选）
- **复核前序交接**：`nsh/migration/handoffs/20270101-1040_hel-to-coordinator_v29-r239a-nsh106-skwir-archive-isolation.md`（`V29-R239A-HEL-NSH-106`）、`20261231-2134_reader-to-coordinator_nsh106-avif-prefetch.md`、`20261230-r106_hel-fix-skwir-launch-tests.md`
- **来源 → 目标**：`hel` → `coordinator`
- **时间**：`2027-01-01T11:05:00-08:00`
- **结论**：**不得标为 `VERIFIED`**（维持 `In Progress`）。核心 TS/Rust 逻辑为真实实现（非占位），但存在 **1 项关键后端注册表述偏差**、**AC #3 缺少完整顶栏恢复/Reader 隐匿证据**、**工具链版本阻塞 `nsh test`** 及 **零真实 GUI 交互与四联图证据**。
- **边界声明**：全程只读复核，未修改任何源码、任务卡或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram / Quill 会话。

## 1. 源码真实实现核对

### 1.1 双击 CBZ/ZIP/CBR/RAR 拉起 Reader（真实实现）
- `nsh/workbench/src/skwirOpenContract.ts`：`isSkwirArchivePath(path)` 按 `/\.(cbz|zip|cbr|rar)$/i` 识别；`classifySkwirOpenTarget` 在 `isArchive` 缺失时用扩展名兜底。
- `nsh/workbench/src/skwirReaderBridge.ts`：`buildSiblingBookNavigation` 兼容 `entry.isArchive || isSkwirArchivePath(entry.path)` 构建相邻书本列表；`SkwirReaderSessionController` 具备打开中双击防重入（同 `source` 且 `phase === "opening"` 返回 `null`）、坏包 `failOpen` 回退 `idle` 以及过期 `epoch` 丢弃（`acceptNativePage` / `completeOpen` / `recordRenderedPage`）。
- `nsh/workbench/WulfperlSkwirTabView.tsx` 与 `nsh/workbench/src/WulfperlSkwirReaderPane.tsx`：真实将 `SkwirNativeView` 的 `onOpen` 与回退浏览器的 `onEntryPress` 汇入 `openReaderSource` → `launch` → `PtiloReaderHost`。
- `nsh/workbench/hosts/venire-skwir-gpui-host/src/skwir_component.rs`：`ARCHIVE_EXTS` 包含 `zip/cbz/rar/cbr/7z/cb7/tar/lzh/lha`，`should_open_in_reader` 对压缩包/视频/图片/直出图集目录发射 `open` 事件。

### 1.2 Reader 期间输入隔离（源码已落地，缺 GUI 实测）
- `nsh/workbench/WulfperlSkwirTabView.tsx`：`suspended = () => !active() || !!launch() || readerLayerVisible()`；传给 `SkwirNativeView` 的 `suspended={suspended()}`，外层容器设置 `pointerEvents: suspended() ? "none" : "auto"`，向 `WulfperlSkwirBrowserPane` 传 `active={() => !suspended()}`，并在 `onScroll` / `onOpen` 回调内守卫 `if (suspended()) return;`。
- `nsh/workbench/src/WulfperlSkwirSections.tsx`：搜索 `Input`（`readonly={!props.active()}` + `onChange` 守卫）、`SiteScroll`（`onScroll={() => props.active()}`）及网格/列表共 4 处条目/目录阅读 `onPress` 均已加 `if (props.active())` 守卫。
- `nsh/workbench/ext/venire-skwir-native/src/lib.rs`：`set_prop("suspended", ...)` 调用 `self.view.setHidden(suspended)` 并下发 `setSuspended` 命令。
- `nsh/workbench/hosts/venire-skwir-gpui-host/src/skwir_component.rs`：`render()` 在 `self.suspended` 为 `true` 时直接返回 `None`，保留浏览器实体但移除 GPUI hitbox 与拖拽/菜单处理器。

### 1.3 后端注册核对：`dev.venire/skwir`（发现关键事实差异）
- `nsh/workbench/ext/venire-skwir-native/src/lib.rs:65,564-565`：**仅**在 `#[cfg(target_os = "macos")] #[nsh_core::prelude::native_components(macos)]` 下注册 `dev.venire/skwir`，通过 `MACOS_COMPONENT_REGISTERED` 原子标记确保未注册宿主不执行 `dlopen`。
- `nsh/workbench/src/wulfperlTabViewHelpers.ts:138-151`：`canMountSkwirNativeView(platformInfo, dylibAvailable)` 对 `gpui`、`web`、`linux`、`android`、`terminal` 全部返回 `false`，保证非 AppKit 后端回退到跨平台浏览器面板（`WulfperlSkwirSidebarPane` + `WulfperlSkwirBrowserPane`）。
- **需修正的表述偏差**：前序交接 `V29-R239A-HEL-NSH-106` 称「AppKit 独享 `dev.venire/skwir`」，但实测 grep 显示 `nsh/workbench/hosts/venire-skwir-gpui-host/src/skwir_component.rs:24,59-64` **同样注册了 `pub const COMPONENT_NAME: &str = "dev.venire/skwir"`**，且其 `SkwirNative::available()` 恒返回 `true`（同进程嵌入 `skwir_ui::embed::mount_embedded_shell`，零 dylib）。由于 `nsh-platform-gpui 0.11.1` 下 `platform.name` 仍报 `"macos"`，`canMountSkwirNativeView` 与 `venire-skwir-gpui-host` 实际通过该隐式行为放行同进程挂载。建议 `coordinator` 在后续文档或契约测试中显式区分：**`ext/venire-skwir-native` crate 仅 macOS AppKit 注册**，而 **`venire-skwir-gpui-host` 为同进程 GPUI 注册实现**。

### 1.4 侧栏入口与 AC #3（缺完整落地证据）
- `nsh/workbench/src/AppWorkspacePages.tsx:218` 通过 `createSkwirMount`（`selectedNav() === "wulfperl"`）懒加载挂载 `WulfperlSkwirTabView`，`WulfperlSkwirSidebarPane` 真实渲染根目录与 Skwir 标签分面。
- 但针对 AC #3（「Reader 无侧栏展开悬浮按钮，普通工作区可从顶栏重新展开」），在 `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 中未检索到 `readerLayerVisible`、`ptilo_sidebar_placeholder_expand` 或顶栏「展开详情」恢复入口的直接绑定。`PtiloDetailSidebarResizeHandle.tsx:561` 仍存在 `ptilo_sidebar_placeholder_expand` 按钮（需核实其调用方是否已在 Reader 期间屏蔽且在普通工作区顶栏提供等价入口）。

## 2. 本轮实测命令与结果

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 69143`), mode `synced`, IPC 未监听 |
| `/opt/homebrew/bin/bun test nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts` | `0` | **4 pass, 0 fail, 41 expect() calls**（纯内存单测，含 `mock.module("venire-wulfperl-native", ...)`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SkwirOpenContract.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`；`/Users/glow/.nsh/bin/nsh --version` 报 `Operation not permitted`（沙箱限制） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --lib` | 实际失败（管道 tail 返回 `0`） | 沙箱默认 `rustup home` 为 `/Users/glow/.gemini/users/user1/.rustup`，试图联网下载 `channel-rust-stable.toml.sha256` 并因 DNS 隔离失败 |

## 3. 缺失的真实落地证据 / 阻塞与剩余步骤

1. **工具链阻塞**：
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，无法通过 `nsh-m3` 的 `nsh 0.12.0` 版本约束。
   - 沙箱内 `~/.nsh/bin/nsh` 无执行权限，默认 rustup home 不可用。需在具备 `nsh 0.12.0` 与可写/已配置的 `RUSTUP_HOME=/Users/glow/.rustup` 宿主机复跑 `SkwirOpenContract.test.tsx`、`skwirReaderBridge.test.ts` 与 `venire-skwir-native` / `venire-skwir-gpui-host` Rust 单测。
2. **AC #1–#4 真实图形界面与交互证据缺失**：
   - 无真实浏览器双击 CBZ/ZIP/CBR/RAR 事件录屏与首帧/翻页/退出/续读/坏包重试证据；
   - 无 Reader 打开期间右键菜单、长按、拖拽隔离实测，及退出后原浏览器状态恢复证据；
   - 无 Reader 无悬浮展开按钮与普通工作区顶栏恢复详情（AC #3）的 UI 截图/测试证据；
   - 无 760px 断点双向拖动窗口（AC #4）的真实图形验证。
3. **双端原图与四联图缺失**：
   - `nsh/migration/screenshots/` 下无 NSH-106 专属 Flutter / NSH 同尺寸同主题同状态原图与四联图（仅存在历史目录 `group_nsh32_skwir_native/`），未产生 `compare_parity.py` 四联图及 `MAE` / `Match(<=12)` 数值。
   - 按后台隔离规范未启动 GUI 宿主。

## 4. 变更与交接文件

- 新增独立交接文件：`nsh/migration/handoffs/20270101-1105_hel-to-coordinator_v29-r239n-verify-nsh106.md`
- 源码 / 任务卡 / 共享热点文件：**零修改**

任务唯一标记：`V29-R239N-HEL-VERIFY-NSH-106`
