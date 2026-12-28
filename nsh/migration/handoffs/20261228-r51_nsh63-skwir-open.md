---
id: 20261228-r51_nsh63-skwir-open
from: worker
to: coordinator
task: NSH-63
type: handoff
status: open
created: 2026-12-28 02:58
---

## 摘要

按 `V28-NEW-NSH63-SKWIR-OPEN-R51` 核对 Rossi 已适配的 Skwir 文件打开契约（`flutter/modules/module_rossi/lib/src/skwir_file_view.dart`、`skwir_file_view_test.dart`、`flutter/apps/unified/macos/Runner/SkwirFactory.swift`）、`nsh/workbench/ext/venire-skwir-native/src/lib.rs` 与 `nsh/workbench/WulfperlSkwirTabView.tsx`，完成以下改动：

1. **抽离纯 TS 契约模块 `nsh/workbench/src/skwirOpenContract.ts`（352 行）**：零原生依赖、平台无关，保持 Android/Ptilo 构建完全隔离。复用 Rossi 完整事件/命令契约：
   - 事件：`ready`、`location`、`open`（含 `source` / `initialPageName` / `bookNavigationJson`）、`toggleFavorite`、`optionChanged`、`close`、`failed`
   - 书籍导航：`parseBookNavigation` 解析 `{"items": string[], "current_index": number}` 并钳制索引范围（兼容 `currentIndex`）
   - 初始页定位：`resolveInitialPageIndex` 按「精确匹配 → basename 匹配 → 忽略大小写 basename 匹配 → 回退 0」定位有序页列表中的当前页索引
   - 目标分类：`classifySkwirOpenTarget` 区分 `archive` / `image` / `folder` / `unsupported`
   - 路径过滤：`isNavigableSkwirPath` 排除虚拟 `query:...` 位置
   - 命令构建：`buildSkwirSetOptionsCommand`、`buildSkwirThemePalette`（`#RRGGBB` 十六进制调色板，匹配 `venire_skwir_set_theme`）
2. **接入 `nsh/workbench/WulfperlSkwirTabView.tsx`（990 行，符合 `<= 1000` 行上限）**：
   - 扩展 `WulfperlSkwirTabViewProps`（可选 `locale` / `penetrationEnabled` / `openFolderInNewTab` / `onLocationChanged` / `onToggleFavorite` / `onOptionsChanged`，兼容现有 `App.tsx` 调用）
   - `openReaderSource(path, initialPageName?, bookNavigationJson?)` 解析书籍导航并通过 `resolveInitialPageIndex` 跳转到对应页码；阅读器副标题在多本导航时展示 `第 X/Y 本`
   - 网格/列表视图点击图片时传入 `currentDir() || item.path` + `item.name`，保留目录有序页列表与当前点击页索引；点击归档直接拉起 Reader；点击目录继续浏览
   - `SkwirNativeView.onEvent` 改经 `dispatchSkwirEvent` 分发：`ready` 自动下发 `setOptions`；`open` 切回阅读器视图并拉起 NSH Reader；`close` 切回回退浏览器；`location` / `toggleFavorite` / `optionChanged` / `failed` 完整透传
3. **核对 `nsh/workbench/ext/venire-skwir-native/src/lib.rs`**：
   - `on_event` 已将 `libvenire_skwir_view.dylib` 发出的任意 JSON payload 原样透传为 `event`
   - `command` 已透传 `setOptions` / `openTab` / `navigate` 等全部命令
   - 全部 `objc2` / `nsh-platform-macos` / dylib 加载均被 `#[cfg(target_os = "macos")]` 严格隔离，非 macOS/Android 下 `SkwirNative.available()` 返回 `false`
   - 未改 `vendor/`、`*.gen.ts`、`App.tsx`，未 `git commit`
4. **新增单元测试 `nsh/workbench/SkwirOpenContract.test.tsx`（184 行）**：覆盖 `parseBookNavigation`、`resolveInitialPageIndex`、`classifySkwirOpenTarget`、`dispatchSkwirEvent`（全事件路由与 `query:` 过滤）、`normalizeSkwirEvent` 异常入参与 `buildSkwirSetOptionsCommand`。

## 实测与验收证据

- **AC #2（Android APK 零 Skwir 泄露）— 已通过**：
  - 命令：`bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk`
  - 退出码：`0`
  - 关键输出：
    - `OK: Found APK (76563459 bytes)`
    - `OK: Package name matches: io.github.hibernalglow.venire`
    - `OK: Found required native library: lib/arm64-v8a/libptilo_uniffi.so`
    - `OK: lib/arm64-v8a/libptilo_uniffi.so is ZIP_STORED (uncompressed, 59467272 bytes)`
    - `OK: Zero Skwir entries in APK archive`
    - `OK: APK signature verified`
    - `DONE: All read-only APK checks passed.`
- **行数检查 — 已通过**：
  - `wc -l nsh/workbench/WulfperlSkwirTabView.tsx nsh/workbench/src/skwirOpenContract.ts nsh/workbench/SkwirOpenContract.test.tsx` → exit `0`
  - `WulfperlSkwirTabView.tsx`: `990` 行；`skwirOpenContract.ts`: `352` 行；`SkwirOpenContract.test.tsx`: `184` 行
- **AC #1 / AC #3（`nsh check --offline` 与 `nsh test --offline`）— 本轮环境阻塞，未标 VERIFIED**：
  - `/Users/glow/.local/zeron-cli/zeron status` → exit `0`，输出 `Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`
  - 沙箱 shell 中访问 `/Users/glow/.local/bin/`、`/Users/glow/.cargo/bin/`、`/Users/glow/.nsh/` 均报 `Operation not permitted`，无法直接执行 `nsh` / `cargo` / `node`

## 涉及改动文件

- 新增：`nsh/workbench/src/skwirOpenContract.ts`
- 修改：`nsh/workbench/WulfperlSkwirTabView.tsx`
- 新增：`nsh/workbench/SkwirOpenContract.test.tsx`
- 修改：`backlog/tasks/nsh-63 - Skwir-文件点击打开-Reader-适配-复用-Rossi-逻辑.md`（状态保持 `In Progress`，未标 `VERIFIED`）
- 新增：`nsh/migration/handoffs/20261228-r51_nsh63-skwir-open.md`

## 剩余验证步骤（供宿主机 / Zeron 执行）

1. `cd nsh/workbench && nsh check --offline`
2. `cd nsh/workbench && nsh test --offline SkwirOpenContract.test.tsx`
3. `cd nsh/workbench && nsh test --offline WulfperlSkwirNative.test.tsx`
4. `cd nsh/workbench && nsh test --offline --target macos WulfperlSkwirNative.test.tsx`（核对真实 Skwir 点击文件/归档/目录拉起 NSH Reader 的页面与标签显示）
