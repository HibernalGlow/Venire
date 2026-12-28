# Handoff: `20261228-r54_neon-nsh63-skwir-wire`

- **Task**: `NSH-63` — Skwir 文件点击打开 Reader 适配（复用 Rossi 已适配逻辑 + `nshm` 条件链接）
- **Sprint / Round**: `V28-NEON-NSH63-SKWIR-WIRE-R54`（接续 `r51_nsh63-skwir-open` 与 `r53_neon-nsh61-reader-impl`）
- **Dependencies**: `NSH-61`（NSH `RossiReaderView` 已在 `nsh/packages/reader-kit/src/rossi/` 就绪）
- **Verification Status**: **`PARTIAL`（未标 `VERIFIED`）** — 核心调用链代码、纯 TS/Contract 单测、静态 Lint 与 Android APK 零 Skwir 校验均已通过；受沙箱限制 `nsh` CLI 返回 `Operation not permitted` 且 Zeron IPC 未监听，宿主机 `nsh check --offline`、`nsh test --offline` 及 macOS 真实四联图对比待宿主机补跑。

---

## 1. 架构与完整调用链打通（复用 Rossi 已适配逻辑）

对照 `vendor/rossi/lib/workspace/widgets/cards/file_manager_surface.dart`、`parts/file_manager_card_open_part.dart` 与 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`（只读参考，未改动 `vendor/`），在 NSH 侧落地以下完整闭环：

1. **点击路由决策（`resolveSkwirEntryClickAction` @ `nsh/workbench/src/skwirReaderBridge.ts`）**：
   - **图片文件**（`item.isImage`）：以父目录为 `source`、`basename` 为 `initialPageName`，拉起 NSH Reader 并精准定位到被点击页。
   - **压缩包 / 归档**（`item.isArchive`，CBZ/ZIP/CBR/RAR）：直接以归档路径为 `source`，并从同级可见归档构建 `SkwirBookNavigation`（支持上一本/下一本无缝切换）。
   - **目录**（`item.isDir`）：默认进入目录浏览；若开启 `penetrationEnabled`（穿透模式）或用户点击目录卡片上的「阅读」/顶栏「阅读当前目录」（`openFolderAsComic: true`），则作为漫画源直读并携带同级目录/归档书籍导航；`forceEnter: true` 强制进入目录。
   - **原生 macOS `dev.venire/skwir` 事件**：`dispatchSkwirEvent` 收到 `open`（`source` / `initialPageName` / `bookNavigationJson`）后统一进入同一 `openReaderSource` 入口。

2. **会话状态机与返回上下文恢复（`SkwirReaderSessionController` @ `nsh/workbench/src/skwirReaderBridge.ts`）**：
   - **防重入与乱序保护**：对齐 Rossi `_reading` 语义，递增单调 `epoch` 丢弃过期异步 `openWulfperlSource` / `renderWulfperlPage` 结果。
   - **返回上下文快照（`SkwirReaderReturnContext`）**：打开 Reader 前捕获来源模式（`native` vs `browser`）、原路径 `location`、`selectedTag`、`searchQuery`、`viewMode` 与页码进度。
   - **退出恢复计划（`closeAndBuildRestorePlan`）**：
     - 来源为原生 Skwir 且 `nativeAvailable`：切回 `nativeMode = true`，对真实导航路径通过 `nativeRef.command("navigate", { path })` 同步位置；对 `query:`/`tag:` 虚拟路径避免误覆盖 `currentDir` 或下发非法 `navigate`。
     - 来源为回退浏览器：完整恢复原目录、标签筛选、搜索关键字及网格/列表视图模式，并触发 `onReaderClosed(returnContext)` 回调。

3. **NSH Reader 嵌入式承接（`WulfperlSkwirReaderPane.tsx` + `WulfperlSkwirTabView.tsx`）**：
   - 接入 `NSH-61` 的 `RossiReaderView`（`nsh/packages/reader-kit/src/rossi`），传入 `buildRossiReaderPages(source, renderedPages)`、`epoch`、`initialPageIndex`、`formatSkwirReaderSubtitle(...)`、上一本/下一本 `externalActions`、`onPageChange`、`onPrefetchRequest`、`onBack={closeReader}` 与 `onImageTapDetail`。
   - 保留底部 Skwir 本地标签编辑器（`editLocalTag` 增删标签）与错误兜底条，确保 `WulfperlSkwirTabView.tsx` 维持在 `<= 1000` 行红线以内。

4. **Android / Ptilo 零 Skwir 隔离**：
   - `nsh/workbench/ext/venire-skwir-native/Cargo.toml` 与 `src/lib.rs` 继续严格通过 `#[cfg(target_os = "macos")]` 条件链接。
   - `skwirOpenContract.ts` 与 `skwirReaderBridge.ts` 保持零 `nsh` / `venire-skwir-native` / `nsh-platform-macos` 原生依赖（已纳入单测静态断言）。

---

## 2. 本轮变更文件与行数校验

| 文件 | 变更类型 | 行数 | 说明 |
| --- | --- | ---: | --- |
| `nsh/workbench/src/skwirReaderBridge.ts` | 新增 | 476 | 纯 TS 点击路由、同级书架导航、返回上下文与会话状态机 |
| `nsh/workbench/src/WulfperlSkwirReaderPane.tsx` | 新增 | 181 | 封装 `RossiReaderView`、上下本按钮、错误条与 Skwir 标签栏 |
| `nsh/workbench/WulfperlSkwirTabView.tsx` | 修改 | 971 | 接入 `SkwirReaderSessionController`、`WulfperlSkwirReaderPane` 与返回上下文恢复（`<= 1000` 行红线内） |
| `nsh/workbench/src/skwirReaderBridge.test.ts` | 新增 | 353 | `bun test` 可执行的点击路由、原生/回退往返、虚拟路径与零 Skwir 隔离单测 |
| `nsh/workbench/SkwirOpenContract.test.tsx` | 修改 | 230 | 同步覆盖 `nsh test` 宿主契约与桥接断言 |
| `backlog/tasks/nsh-63 - Skwir-文件点击打开-Reader-适配-复用-Rossi-逻辑.md` | 修改 | 32 | 更新 R54 进度（保持 `In Progress`，未标 `VERIFIED`） |

> 边界守卫确认：未改动 `nsh/workbench/App.tsx`、`vendor/*`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/*`；未执行 `git commit`。

---

## 3. 已执行验证命令与实测结果

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk` | `0` | `OK: Found APK (76563459 bytes)`、`OK: Found required native library: lib/arm64-v8a/libptilo_uniffi.so`、`OK: Zero Skwir entries in APK archive`、`OK: APK signature verified` |
| 3 | `/opt/homebrew/bin/bun test nsh/workbench/src/skwirReaderBridge.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`22 pass, 0 fail, 128 expect() calls`**（9 条 Skwir Bridge/隔离测试 + 13 条 Rossi Reader Contract 测试） |
| 4 | `grep -rnE "numberOfLines|<svg" nsh/workbench/WulfperlSkwirTabView.tsx nsh/workbench/src/WulfperlSkwirReaderPane.tsx nsh/workbench/src/skwirReaderBridge.ts nsh/workbench/src/skwirOpenContract.ts` | `0`（无命中） | `LINT_OK: zero forbidden tokens` |
| 5 | `wc -l nsh/workbench/WulfperlSkwirTabView.tsx ...` | `0` | 所有本轮文件均 `<= 1000` 行（`WulfperlSkwirTabView.tsx` = 971 行） |
| 6 | `/Users/glow/.local/bin/nsh --version` / `/Users/glow/.nsh/bin/nsh --version` | 沙箱拦截 | `Operation not permitted`（沙箱禁止执行宿主机 `~/.local/bin/nsh` 与 `~/.nsh/bin/nsh`） |

---

## 4. 阻塞项、视觉四联图状态与宿主机剩余步骤

- **阻塞原因**：
  1. 当前沙箱执行 `/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 均返回 `Operation not permitted`。
  2. `/Users/glow/.local/zeron-cli/zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，无法经 Zeron IPC 调度非沙箱宿主机命令。
- **截图与四联图指标**：
  - 原图路径：`N/A（本轮受 nsh CLI 沙箱拦截未采集）`
  - 四联图路径：`N/A`
  - `MAE`：`N/A`
  - `Match(<=12)`：`N/A`
  - 差异说明：缺实机截图证据，故 `NSH-63` 保持 `In Progress` / `PARTIAL`，未标 `VERIFIED`。
- **宿主机待补跑命令（解除阻塞后依次执行）**：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`
  2. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline SkwirOpenContract.test.tsx WulfperlSkwirNative.test.tsx`
  3. 采集 macOS 桌面（及移动端无 Skwir 降级视图）的真实 Flutter vs NSH 同尺寸同主题截图，输出至独立目录 `nsh/migration/screenshots/r54-nsh63/`，运行：
     `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> nsh/migration/screenshots/r54-nsh63/parity_desktop.png "NSH-63 Skwir->Reader Desktop"`
  4. 校验 `Match(<=12) >= 95%` 后再将 `NSH-63` 标记为 `VERIFIED`。
