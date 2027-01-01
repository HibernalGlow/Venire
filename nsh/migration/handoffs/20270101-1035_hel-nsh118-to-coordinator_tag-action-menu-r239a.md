---
id: 20270101-1035_hel-nsh118-to-coordinator_tag-action-menu-r239a
from: hel-nsh118
to: coordinator
task: NSH-118
type: blocker
status: open
created: 2027-01-01 10:35
---

## 摘要

完成 `NSH-118`（V29-R239A-HEL-NSH-118）代码核对与修复：对齐 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`，修复 `ptilo_tag_action_menu.tsx` 中 `handleOpenChange` 对 `resolveTagTapAction` 返回值 `"none"` 误判为 `"noop"` 的缺陷，并新增工作台测试入口 `nsh/workbench/Nsh118TagMenu.test.tsx`。受限于本机 `build/nsh/nsh-latest/bin/nsh` 版本为 `0.11.1 (9b9260c)`（`nsh-m3` 要求 `nsh 0.12.0`）且沙盒对 `~/.nsh/bin/nsh` 与 `~/.local/bin/nsh` 返回 `Operation not permitted`，本轮**未标为 `VERIFIED`**。

## 实测与验收证据

- OpenSpec / DESIGN 核对：
  - 已核对 `backlog/tasks/nsh-118 - 通用标签菜单组件与详情页标签点击弹窗复刻.md`（AC #1–#4 已完成，AC #5 待宿主测试与视觉复核）及原版 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`。
  - 发现并修复缺陷：`ptilo_tag_action_menu.tsx` 原先判断 `action === "noop"`，与 `ptilo_dialog_models.ts` 定义的 `VenireTagTapAction`（`"toggleSelection" | "openMenu" | "directTap" | "none"`）不一致；已修正为 `action === "none"` 并 `grep` 确认零残留 `"noop"`。
  - 文件行数核查（均符合 `<= 1000` 行）：`ptilo_dialog_models.ts`（258 行）、`ptilo_tag_action_menu.tsx`（275 行）、`ptilo_tag_action_menu.test.ts`（92 行）、`PtiloDetailTagGroups.tsx`（383 行）、`Nsh118TagMenu.test.tsx`（153 行）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：未采集（遵守 `AGENTS.md` 后台无界面隔离约束，且 `nsh test` 当前被版本不匹配阻塞，故未产出原图与四联图，`MAE` / `Match(<=12)` 为 `N/A`）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`。
- 测试命令与结果：
  1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
  2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）。
  3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.test.ts` → exit `1`（`error nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.test.ts: no app around it (an App.tsx or nsh.json)`）。
  4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh118TagMenu.test.tsx` → exit `1`（`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）。
  5. `/Users/glow/.nsh/bin/nsh --version` 与 `/Users/glow/.local/bin/nsh --version` → 均返回 `Operation not permitted`。
  6. `/opt/homebrew/bin/bun build --no-bundle` 转译 `ptilo_tag_action_menu.tsx` 与 `PtiloDetailTagGroups.tsx` → exit `0`（`BUN_TRANSPILE_OK`）。
  7. `/opt/homebrew/bin/bun -e` 运行 `ptilo_dialog_models.ts` 纯模型断言（`cleanTagName`、`defaultTagCopyUrl`、`resolveTagTapAction`、`resolveTagMenuItems`、`createVenireContextMenuGuard`）→ exit `0`（`ALL_PURE_MODEL_ASSERTIONS_PASSED (12/12)`）。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.tsx`（修复 `action === "noop"` → `action === "none"`）
- `nsh/workbench/Nsh118TagMenu.test.tsx`（新增工作台级 NSH-118 测试入口）
- `nsh/migration/handoffs/20270101-1035_hel-nsh118-to-coordinator_tag-action-menu-r239a.md`（本独立交接文件）

未改动 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`，未执行 `git commit`，未触碰 Telegram / Quill 会话。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 `nsh 0.12.0` 与隔离图形宿主的环境下，执行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target nsh test --offline Nsh118TagMenu.test.tsx` 与 `--target macos` 截图对比（产出四联图并记录 `MAE` / `Match(<=12)`）。
- [ ] 更新 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0`（以匹配 `nsh-m3` 依赖要求），完成后再复核 `NSH-118` AC #5 并决定是否升级账本状态为 `VERIFIED`。
