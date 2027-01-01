---
id: 20270101-1114_hel-to-coordinator_v29-r239r-hel-nsh-105
from: hel-nsh-105
to: coordinator
task: NSH-105
type: handoff
status: open
created: 2027-01-01 11:14
---

## 摘要

完成 `NSH-105`（Quill 与 Skwir GPUI 视频详情及 Reader 适配）在 `Venire` 仓库内的适配边界核对与纯契约无界面回归测试，未修改 `vendor/`、共享热点文件或任何原生 Telegram / Quill 会话。因 `build/nsh/nsh-latest/bin/nsh` 版本不匹配（0.11.1 vs 0.12.0）、后台桌面隔离禁止启动 GUI / `--headless` 宿主截图、以及跨仓目录未授权，本轮**不宣称 `VERIFIED`**，保留原验收项未勾选。

## 边界核对结论

- **Quill 适配边界（`nsh/workbench/src/`）**：
  - `quillContract.ts`（426 行）：严格校验 `open_in_reader` 与 `open_image_detail`，支持 `initialIndex` 钳制；`streamUrl` 仅允许在 `open_image_detail` 的当前选中 `video` 且无 `localPath` 时通过，并限定回环地址（端口 `1024..65535`，32 位十六进制 token `/quill/<hex32>/video`，拒绝 query、非回环主机与临时文件路径）。
  - `quillMedia.ts`（36 行）：先定位点击项再过滤未物化相册邻居，避免索引错位；`streamUrl` 的私有路由 token 不进入 `mediaKey`（仅含 `chatId:item.id:host:port`），防止重开流复用旧挂起解码器。
  - `QuillTelegramTabView.tsx`（443 行）：通过 `QuillNative.nativeViewAvailable()` 挂载 `dev.venire/quill`，转发 `chat_closed` 到 `onChatClosed`，出站事件经 `normalizeQuillOutboundEvent` 校验后派发。
  - `AppWorkspacePages.tsx`：切离 Telegram 工作区或进入 Rossi 时清空 `reader`；`onChatClosed` 清理对应 `telegram:${id}:` 的 `reader` 并调用 `onCloseTelegramDetail(id)`。
- **Skwir 适配边界（`nsh/workbench/`）**：
  - `skwirOpenContract.ts`（459 行）：`classifySkwirOpenTarget` 优先判定 `video`，`normalizeSkwirEvent` 支持 `mediaPaths`、`matchedOnly`、`matchedPages`、`scroll`、`bookNavigationJson`。
  - `skwirReaderBridge.ts`（553 行）：`resolveSkwirEntryClickAction` 对视频返回 `bookNavigation: null`（保留 `SkwirBookNavigation` 仅用于归档与目录）；`SkwirReaderSessionController` 完整记录并恢复 `origin`、`location`、`selectedTag`、`searchQuery`、`viewMode`、`lastPageIndex`。
  - `skwirMedia.ts`（23 行）：`skwirMediaLaunch` 为单视频与同目录混排构建 `ReaderLaunch.mediaItems` 及 `requested` 索引；压缩包与目录返回 `null` 保持原有语义。
  - `WulfperlSkwirTabView.tsx`（730 行）：`createSkwirMount` 保持单实例懒挂载，退出 Reader 后恢复筛选/搜索/视图模式与原路径。
  - **待跟进细节点（本轮未改源码，避免并行冲突）**：`nsh/workbench/src/WulfperlSkwirReaderPane.tsx` 对 `request.mediaPaths` 映射时硬编码了 `isImage: true, isVideo: false`（建议后续改为 `isImage: !isSkwirVideoPath(p), isVideo: isSkwirVideoPath(p)`，避免无扩展名或特殊视频路径丢失 `primaryFileType: "video"` 提示）。

## 实测与验收证据

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654`）。
- **行数检查（`AGENTS.md`）**：`App.tsx` 697 行（<= 1000 硬上限，超过 600 收敛目标）；本轮核对的 Quill/Skwir 适配文件均 <= 730 行。
- **NSH CLI 测试（阻塞）**：
  - `build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`；`build/nsh/nsh/bin/nsh --version` → `nsh 0.10.1 (b799cb0)`。
  - `build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/QuillContract.test.ts` → `exit_code=1`，报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
- **Cargo 无界面单测（沙箱环境阻塞）**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib --no-default-features --features image-viewport -- playback::tests --list` → 报错：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（未设置 `RUSTUP_HOME` 时则指向沙箱路径并尝试联网）。
- **纯 TS 契约回归（通过）**：
  - `/opt/homebrew/bin/bun test nsh/workbench/src/nsh106SkwirArchiveIsolation.test.ts` → `exit_code=0`，`4 pass / 0 fail / 41 expect()`。
  - `/opt/homebrew/bin/bun -e`（直接导入 `quillContract.ts`、`quillMedia.ts`、`skwirOpenContract.ts`、`skwirMedia.ts`、`skwirReaderBridge.ts` 运行 6 组断言）→ `exit_code=0`，`TOTAL PASS=6`。
  - 注：`nativeMedia.test.ts` 与 `skwirReaderBridge.test.ts` 依赖 `nsh/test`，在 `bun test` 下报 `Cannot find module 'nsh/test'`，需在升级到 `nsh 0.12.0` 后由 `nsh test` 执行。
- **4-Panel Parity / Motion Filmstrip**：`N/A（未采集）`。受 `AGENTS.md` 后台桌面隔离约束，当前环境禁止启动 GUI 或带 `--headless` 的 NSH/GPUI 宿主；且未接入真实 Telegram 网络验证。
- **跨仓只读受限**：本会话沙箱仅放行 `Venire`、`.local/zeron-cli`、`.zeron`，读取 `quill` 与 `Wulfperl/embed/skwir-nsh-host` 返回 `client.permission_denied`，未在外部仓库做任何读写。

## 涉及改动文件

- 新增独立交接：`nsh/migration/handoffs/20270101-1114_hel-to-coordinator_v29-r239r-hel-nsh-105.md`
- 未修改任何现有源码、`vendor/`、`backlog/tasks/nsh-105*.md` 或共享热点文件。

## 需要对方处理的事项 / 剩余步骤

- [ ] 提供匹配 `nsh-core = 0.12.0` 的 `nsh` CLI 二进制后，补跑 `QuillContract.test.ts`、`SkwirOpenContract.test.tsx`、`nativeMedia.test.ts`、`skwirReaderBridge.test.ts`。
- [ ] 在完全隔离的测试桌面/输入环境中，对两套 GPUI 宿主补齐真实点击、视频详情/Reader 切换、滚动/筛选恢复与四联图（`compare_parity.py`）证据。
- [ ] 在有 `quill` 与 `Wulfperl` 写权限的会话中核对 `quill/src/ui/media_viewer/navigation.rs`、`quill/src/ui/venire_ipc.rs` 与 `Wulfperl/embed/skwir-nsh-host`；并评估修复 `WulfperlSkwirReaderPane.tsx` 中 `request.mediaPaths` 的 `isVideo` 提示推导。
- [ ] 在无 `os error 17` 限制的本地终端下补跑 `venire-reader` `playback::tests`（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
