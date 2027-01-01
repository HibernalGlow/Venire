---
id: 20270101-1102_hel-verify-nsh118-to-coordinator_tag-action-menu-r239l
from: hel-verify-nsh118
to: coordinator
task: NSH-118
marker: V29-R239L-HEL-VERIFY-NSH-118
type: verification-audit
status: open
verdict: NOT_VERIFIED
created: 2027-01-01 11:02
---

## 摘要

只读复核 `NSH-118`（`ordinal: 117000`，标题：`通用标签菜单组件与详情页标签点击弹窗复刻`，无 `dependencies`，任务卡状态 `In Progress`，AC #1–#4 勾选、AC #5 未勾选）。**结论：真实 UI 代码与宿主 RPC 接线均已落地（非占位），但因本机 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`（`nsh-m3` 要求 `0.12.0`）且缺失真实图形宿主截图与四联图对比证据，本轮不得标为 `VERIFIED`。**

## 真实落地与 Flutter 一致性只读核查

### 1. 已真实落地（非占位）
- `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts`（258 行）：完整实现 `cleanTagName`、`defaultTagCopyUrl`、`resolveTagTapAction`、`buildPtiloTagActionMenuItems`、`resolveTagMenuItems`、`createVenireContextMenuGuard` / `VenireContextMenuGuard`。
- `nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.tsx`（275 行）：复用 `nsh-m3` 的 `Menu` / `MenuItem`，支持 `openMenuOnTap`、长按、`Shift+F10`、`multiSelectMode`、`items` / `extraItems`、`buildCopyUrl`、`children` / `renderTrigger` 及兼容别名 `Tree_PtiloTagMenuRegion_build`；已确认 `handleOpenChange` 修复为判断 `action === "none"`（无 `"noop"` 残留）。
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.tsx`（383 行）与 `PtiloDetailTagGroupsParts.tsx`：已接入 `VenireTagActionMenu`（`openMenuOnTap={true}`）、显式「多选 / 完成」开关（`detail-tags-multiselect-toggle`）及 `renderChip` 插槽（覆盖分组与平铺视图）。
- 透传与宿主真实接线：`PtiloDetailMediaModules.tsx`、`PtiloImageDetailPage.tsx`、`PtiloImageDetailPageParts.tsx` 均完整透传回调；`DesktopDetailSidebarHost.tsx` 通过 `detailTagActions.ts` 真实调用 `tags.favorites.toggle`、`mute.tag.add` / `mute.tag.remove`、`tags.lookup`、`tags.plan_batch_actions`；`AppBubblePages.tsx` 接入 `b.openTag(...)` 搜索气泡；`appBackendController.ts` 接入 `tags.favorites.list/toggle`、`tags.lookup`、`tags.plan_batch_actions`。

### 2. 与 Flutter 原版（`vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`）差异与防返工隐患
- **防重入锁生命周期差异（中风险）**：Flutter 原版 `PtiloContextMenuGuard.runExclusive` 包裹整个异步 `await showVenireAnchoredMenu(...)`，菜单关闭前持续锁定；NSH 版 `ptilo_tag_action_menu.tsx` 中 `VenireContextMenuGuard.runExclusive(() => { menuOpen.set(true); })` 为同步调用，置位后立即释放 `opening = false`，**菜单保持展开期间无法阻止并发或父卡片菜单重入**。
- **菜单项视觉字段未透传（低-中风险）**：`resolvedItems()` 虽携带 `icon`、`checked` 与 `dividerBefore`，但 `ptilo_tag_action_menu.tsx` 渲染 `<MenuItem>` 时仅传了 `testID`、`label`、`disabled`、`onSelect`，未渲染 leading icon、勾选态及分割线。
- **右键触发依赖宿主组件（待实测）**：Flutter 显式绑定 `onSecondaryTapDown`；NSH 版触发器 `<View>` 仅绑定 `onLongPress` 与 `onKeyDown(Shift+F10)`，右键弹出依赖 `nsh-m3` `Menu` 的 `presentation="auto"` 内部行为，需在真实 macOS 宿主实测确认。
- **链接生成差异（符合 AC #1 设计）**：Flutter 硬编码 `https://www.pixiv.net/tags/$clean`；NSH `defaultTagCopyUrl` 仅在 `siteId` 为 `pixiv` 时返回 URL（并做 `encodeURIComponent`），其余站点返回 `null` 交由上层 `buildCopyUrl` 定制。
- **仓库既有热点提醒**：`nsh/workbench/App.tsx` 当前为 **697 行**（超过 `AGENTS.md` 规定的 `<= 600` 行，属既有状态，本轮未改动）。

## 可执行验证记录（命令、退出码与证据）

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - 输出：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
2. `wc -l`（`App.tsx` 及 NSH-118 关键文件）与 `build/nsh/nsh-latest/bin/nsh --version` → exit `0`
   - `nsh 0.11.1 (9b9260c)`；`App.tsx` 697 行，`ptilo_dialog_models.ts` 258 行，`ptilo_tag_action_menu.tsx` 275 行，`PtiloDetailTagGroups.tsx` 383 行，`Nsh118TagMenu.test.tsx` 153 行。
   - `/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh`：`Operation not permitted`。
3. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh118TagMenu.test.tsx`（cwd: `nsh/workbench`）→ exit `1`
   - stderr：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
4. `/opt/homebrew/bin/bun build --no-bundle` 转译 `ptilo_tag_action_menu.tsx` 与 `PtiloDetailTagGroups.tsx` → exit `0`（`BUN_TRANSPILE_OK`）。
5. `/opt/homebrew/bin/bun -e` 复跑 `ptilo_dialog_models.ts` 12 项纯模型断言 → exit `0`（`ALL_PURE_MODEL_ASSERTIONS_PASSED (12/12)`）。
6. 截图与四联图（`compare_parity.py`）：**未产出**（受 `nsh 0.11.1` 版本不匹配阻塞，无法启动测试渲染；原图路径：无；四联图路径：无；`MAE`：`N/A`；`Match(<=12)`：`N/A`）。

## 缺失的真实落地证据与后续/回退路径

- [ ] 升级或切换可用 `nsh 0.12.0` 二进制（以匹配 `nsh-m3` 要求），在具备隔离图形宿主的环境重跑：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target nsh test --target macos --offline Nsh118TagMenu.test.tsx`
  - `PtiloDetailTagGroups.test.tsx` 与 `ptilo_tag_action_menu.test.ts`（需置于含 `App.tsx`/`nsh.json` 的上下文）
- [ ] 使用独立 harness 采集 Flutter 与 NSH 同尺寸、同主题（浅/深色）、同状态（桌面 + 移动，菜单展开 + 多选态）原图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE` / `Match(<=12)`。
- [ ] 补齐交互防返工修复（非本轮只读范围）：
  1. 将 `VenireContextMenuGuard` 改为覆盖菜单打开至关闭期间的持续互斥锁（或在 `handleOpenChange(false)` / `closeMenu()` 释放），避免菜单展开态下并发重入；
  2. 在 `<MenuItem>` 透传 `icon` / `checked` / `dividerBefore`；
  3. 实测验证右键（secondary tap）触发是否由 `nsh-m3` `Menu` 正确承接，否则补齐显式右键处理。

## 变更声明

- **仅新增本独立交接文件**：`nsh/migration/handoffs/20270101-1102_hel-verify-nsh118-to-coordinator_tag-action-menu-r239l.md`
- 未修改任何源码、`backlog/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram / 远程浏览器 / Quill 会话。
