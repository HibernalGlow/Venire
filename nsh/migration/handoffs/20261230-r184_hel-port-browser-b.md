# Handoff: R184 HEL-PORT-BROWSER-B (venire_browser 宿主与管理页 1:1 移植)

- **任务**: 【V29-R184-HEL-PORT-BROWSER-B】`venire_browser` 宿主与管理页 Flutter → NSH 1:1 同名真实现
- **产出文件**: `nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx`（564 行，<=580 行）
- **Flutter 真源**:
  - `flutter/packages/venire_browser/lib/venire_browser.dart`
  - `flutter/packages/venire_browser/lib/src/extension_host/extension_host_feature.dart`
  - `flutter/packages/venire_browser/lib/src/extension_host/extension_manager_page.dart`
- **已导出同名符号**:
  - `VenireExtensionMessageHandler`（回调类型）
  - `VenireBrowserExtensionHostFeature`（完整会话 secret、enabledIds 过滤、bundle 构造、`userScripts`、`onWebViewCreated`、`onLoadStop` 延迟注入、`onTabClosed`/`onWebViewDisposed`、`handleCall` 六操作 `storageGet`/`storageSet`/`storageRemove`/`sendMedia`/`message`/`reply`、隐身保护、Cookie 头剥离、`request` 超时/清理、storage 变更广播、`dispose`）
  - `VenireBrowserExtensionsPage`（搜索过滤、全部更新/网络安装/新建本地脚本弹窗、状态与错误提示、空/无匹配态、扩展卡片与 40 字符截断规则标签、启停 `Switch`、单扩展检查/更新、清存储、卸载确认弹窗）
  - `VenireBrowser`（工具栏、安全 URL 校验、按资源 URL 剥离并重新挂载 `Cookie` 头的 `deliver` 逻辑、扩展管理页切换、退出回调与 `toolbarTrailing`）
- **约束遵守**: 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；跳过 `venire_swimlane` 与 `venire_telegram_ui`。
- **硬规与验证记录**:
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 695)`，`IPC: not listening`）
  - `/Users/glow/.local/zeron-cli/zeron exec --cwd ...` → `exit 2`（`unexpected argument '--cwd' found`）
  - `ls -la /Users/glow/.nsh/bin` → `exit 0`（stderr: `Operation not permitted`，沙箱限制导致无法直接调用 `nsh` / `tsc`）
  - `grep` 导出符号 + `wc -l`（564 行 <=580）+ 硬规禁用词（`numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / 箭头函数 `style`/`accessibilityLabel`/`accessibilityState`）检查 → `exit 0`（`HARD_RULES_AND_EXPORTS_OK`）
- **后续建议**: 宿主机终端可执行 `npx tsc --noEmit -p nsh/workbench/tsconfig.json` 或 `nsh check` 做最终编译期校验。
