---
id: 20270101-1128_hel-feat-tag-menu-to-coordinator_nsh118-r239x
from: hel-feat-tag-menu
to: coordinator
task: NSH-118
marker: V29-R239X-HEL-FEAT-TAG-MENU
type: implementation-and-verification
status: open
verdict: NOT_VERIFIED
created: 2027-01-01 11:28
---

## 摘要

针对 `NSH-118`（`ordinal: 117000`，`通用标签菜单组件与详情页标签点击弹窗复刻`）对照原版 Flutter `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`、`flutter/packages/venire_design_system/lib/src/venire_more_menu.dart` 与 `nsh-m3 0.4.3` 类型定义，**本轮直接修复了 R239L 复核指出的两项真实交互/视觉一致性缺陷**并补齐生命周期单元测试。因本机唯一可执行 `build/nsh/nsh-latest/bin/nsh` 仍为 `0.11.1 (9b9260c)`（`nsh-m3 0.4.3` 要求 `nsh-core = 0.12.0`），且 `~/.nsh/bin/nsh`、`~/.local/bin/nsh` 在沙盒内返回 `Operation not permitted`，无法运行 `nsh test --target macos` 及采集真实 GUI 截图与四联图对比，**本轮仍如实保持 `NOT_VERIFIED`，不伪造截图或 `MAE` / `Match(<=12)` 数值**。

## 本轮修复内容（对齐 Flutter 原版与 `nsh-m3` API）

1. **`VenireContextMenuGuard` 跨菜单打开生命周期互斥锁（修复中风险缺陷）**
   - `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts`：为 `createVenireContextMenuGuard()` 新增 `acquire(): (() => void) | null`（保留 `runExclusive` / `runExclusiveAsync` 兼容），释放函数幂等（重复调用不会误释放后续持有者的锁）。
   - `nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.tsx`：`openMenu()` 通过 `VenireContextMenuGuard.acquire()` 获取互斥锁并在菜单整个展开期间保持持有；`closeMenu()` 负责释放锁，并绑定到 `<Menu onClose={closeMenu} onCancel={closeMenu}>`，确保 Escape / 遮罩点击关闭 / 选项点击都能可靠释放，行为与 Flutter `await PtiloContextMenuGuard.runExclusive(() async { await showVenireAnchoredMenu(...); })` 一致。

2. **菜单项视觉字段完整透传（修复低-中风险缺陷）**
   - 从 `nsh-m3` 引入 `MenuDivider`（对齐 `nsh/workbench/.nsh/types/nsh-m3.d.ts`）。
   - 在 `ptilo_tag_action_menu.tsx` 新增 `mapDialogIconToGlyph()`，将全部 `PtiloDialogIconName` 映射到 `AppGlyphs` / `VenireGlyph` 真实矢量图标（`translate`、`star`、`block`、`checkCircle`、`search`、`checkBox`、`cropSquare`、`copy`、`link`、`check`、`close`、`delete`）。
   - 渲染 `<MenuItem>` 时补齐 `leadingIcon`（18px，危险项使用 `error` 色，选中星标/复选框使用 `filled`）、`destructive={item.danger}`、`checked={item.checked}`、`role={item.checked !== undefined ? "menuitemcheckbox" : undefined}`、`trailingText={item.detail}`；在 `item.dividerBefore && index > 0` 前插入 `<MenuDivider />`（对齐 Flutter `venire_more_menu.dart`）。

3. **单元测试补齐**
   - `nsh/workbench/Nsh118TagMenu.test.tsx`：补充 `acquire()` 阻塞重入（同时拦截并发 `acquire()` 与 `runExclusive()`）及双次释放幂等性断言。

## 可执行验证记录（命令、退出码与结果）

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
2. `nsh` 二进制版本检查 → exit `0`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（而 `nsh/workbench/.nsh/rust/app-crates/nsh-m3/Cargo.toml` 显示 `nsh-m3 0.4.3` 依赖 `nsh-core = "=0.12.0"`、`nsh-base = "=0.12.0"`）。
   - `/Users/glow/.nsh/bin/nsh --version` 与 `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`。
3. `/opt/homebrew/bin/bun build --no-bundle nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.tsx nsh/workbench/Nsh118TagMenu.test.tsx --outdir /tmp/nsh118-transpile-check` → exit `0`
   - 输出：`BUN_TRANSPILE_OK`（3 个文件均成功转译）。
4. `/opt/homebrew/bin/bun -e`（16 项纯模型 + `VenireContextMenuGuard` 生命周期断言）→ exit `0`
   - 输出：`ALL_NSH118_MODEL_AND_GUARD_ASSERTIONS_PASSED (16/16)`。
5. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml detail_panel::tags` → 沙盒内因 rustup 默认尝试同步 `channel-rust-stable.toml.sha256`（DNS 失败）及 `RUSTUP_HOME=/Users/glow/.rustup` 文件权限/目录检查限制未完成运行。
6. GUI 截图与四联图（`nsh/migration/tools/compare_parity.py`）：**未产出**
   - 原因：`nsh 0.11.1` 与 `nsh-m3 0.4.3`（要求 `nsh 0.12.0`）版本不匹配，且遵守 `AGENTS.md` 后台无界面隔离约束；未在当前环境启动 GUI 宿主。
   - 原图路径：无；四联图路径：无；`MAE`：`N/A`；`Match(<=12)`：`N/A`。

## 变更文件清单

- `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts`（新增 `acquire()` 生命周期互斥锁）
- `nsh/packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu.tsx`（跨打开周期持锁与释放、`MenuDivider`、`VenireGlyph` leadingIcon、`destructive`/`checked`/`role`/`trailingText` 透传）
- `nsh/workbench/Nsh118TagMenu.test.tsx`（补齐 `acquire()`/双次释放幂等单元测试）
- `nsh/migration/handoffs/20270101-1128_hel-feat-tag-menu-to-coordinator_nsh118-r239x.md`（本独立交接文件）

未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`），未修改 `vendor/` 与 `flutter/`，未执行 `git commit`，未修改系统设置或重启应用，未触碰 Telegram 对话及其远程浏览器/Quill 会话。

## 剩余阻塞与待办

- [ ] 在可访问 `nsh 0.12.0` 与隔离图形宿主的环境下，执行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh118TagMenu.test.tsx`（升级 `build/nsh/nsh-latest` 后）。
- [ ] 在同一隔离环境下采集 Flutter 与 NSH 同尺寸/同主题/同状态（桌面 + 移动、默认态/菜单展开态/多选态）原图，运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)`，核验右键触发（secondary tap）与关闭动效后方可标为 `VERIFIED`。
- [ ] 在具备本地 Rust toolchain 离线权限的终端运行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml detail_panel::tags`。
