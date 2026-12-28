---
id: 20261228-r62_nsh13-discover-more
from: gemini-r62-nsh13
to: coordinator
task: NSH-13
type: handoff
status: open
created: 2026-12-28 05:38
---

## 摘要

修复 `PtiloDiscoverPage` 工具栏中 `更多` `IconButton` 缺失 `onPress` 的问题（由于并行拆分，组件已迁至 `nsh/workbench/pages/ptilo_discover_page_shared.tsx:317`），接入 `nsh-m3@0.3.3` 原生 `<Menu>` / `<MenuItem>` / `<MenuDivider>` 与真实操作回调；同时修复 `nsh/workbench/pages/PtiloFollowingPage.tsx:735` 静默 `.catch(() => {})`，改为导出 `persistFollowingQuickBarMode` 并将持久化失败显式提示在快捷栏面板内及 `console.warn`。已补充单测至 `nsh/workbench/DiscoverShowcase.test.tsx`，未执行 `git commit`，未改动 `vendor/`。

## 实测与验收证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`）。
- **TSX 转译与静态断言校验（Bun v1.4.5）**：`exit 0`
  - `OK TSX: nsh/workbench/pages/ptilo_discover_page_shared.tsx`（556 行）
  - `OK TSX: nsh/workbench/pages/PtiloDiscoverPage.tsx`（585 行）
  - `OK TSX: nsh/workbench/pages/PtiloFollowingPage.tsx`（1830 行，既有超大文件，本轮仅增 29 行）
  - `OK TSX: nsh/workbench/DiscoverShowcase.test.tsx`（220 行）
  - `ALL STATIC CHECKS PASSED`（确认 `discover-more-btn`、`<MenuDivider />`、`onPress`、`moreMenuOpen`、`persistFollowingQuickBarMode`、`following-quickbar-save-error` 均存在，且函数体内无 `.catch(() => {})`）。
- **`nsh test` / `nsh check` 阻塞**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（`exit 0`）
  - `nsh test --offline DiscoverShowcase.test.tsx` → `exit 1`（`error run cargo metadata: No such file or directory (os error 2)`；沙盒内 `/Users/glow/.cargo/bin/cargo` 不存在）。
  - `nsh check --offline` → `exit 1`（同上）。
- **4-Panel Parity / Screenshots**：未采集（因上述 `cargo` 缺失及 Zeron IPC 未监听）。本轮不标记 `VERIFIED`。

## 涉及改动文件

- `nsh/workbench/pages/ptilo_discover_page_shared.tsx`：引入 `Menu`、`MenuDivider`、`MenuItem`；在 `PtiloDiscoverPageProps` 增加可选 `onOpenMore?: () => void`；将 `DiscoverActionCluster` 的 `更多` `IconButton`（`testID="discover-more-btn"`）接入 `nsh-m3` 弹出菜单与显式 `onPress`，菜单项包含：定制小组件布局 / 完成布局编辑、查看排行榜、浏览最新作品、Shaft 精选榜单、刷新发现、前往搜索、发现设置。
- `nsh/workbench/pages/PtiloDiscoverPage.tsx`：增加 `moreMenuOpen` 信号并向桌面端与紧凑移动端两处 `<DiscoverActionCluster>` 传入 `moreOpen`、`onMoreOpenChange`、`onOpenMore`、`onOpenRanking`、`onOpenLatest`、`onOpenShaft`。
- `nsh/workbench/pages/PtiloFollowingPage.tsx`：导出 `persistFollowingQuickBarMode`（成功时清空错误，失败时 `console.warn` 并通过 `onError` 返回错误文本）；替换第 735 行 `.catch(() => {})`；新增 `quickBarSaveError` 信号并在快捷栏设置面板展示 `testID="following-quickbar-save-error"` 提示。
- `nsh/workbench/DiscoverShowcase.test.tsx`：新增 2 组单测覆盖 `DiscoverActionCluster` 更多菜单与回调契约，以及 `persistFollowingQuickBarMode` 成功 / 失败 / 无 store 分支。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 `cargo` 的宿主机环境执行：
  `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline DiscoverShowcase.test.tsx`
- [ ] 如需补齐 `VERIFIED` 视觉门禁，在启动 Zeron IPC 或宿主机环境后重采 Discover（桌面/移动端）与 `更多` 菜单展开态截图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图（核对 `MAE` 与 `Match(<=12)`）。
- [ ] 注意：`nsh/workbench/pages/PtiloLibraryPage.tsx` 等并行改动非本轮认领，未触碰；未执行 `git commit`。
