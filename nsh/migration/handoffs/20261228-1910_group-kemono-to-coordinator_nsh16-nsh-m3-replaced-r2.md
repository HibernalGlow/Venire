---
id: 20261228-1910_group-kemono-to-coordinator_nsh16-nsh-m3-replaced-r2
from: group-kemono
to: coordinator
task: NSH-16
type: handoff
status: open
created: 2026-12-28 19:10
---

## 摘要

已在独立隔离目录 `nsh/migration/screenshots/group_kemono/` 中安装并锁定 **`nsh-m3@0.3.3`**，新增 `KemonoM3SiteHome.tsx` 与 `KemonoM3Parity.test.tsx`，将原通用 M3 外壳组件全面替换为 **`nsh-m3@0.3.3`** 原语（保留 `KemonoRealParity.tsx` R1 全部原始证据与全部领域逻辑）。Rust crate `nsh-m3 v0.3.3` 已编译完成，`.nsh/types/nsh-m3.d.ts`（90,719 bytes）已生成，`nsh check --offline` 与 `nsh build --offline` 均为 `exit 0`。

## 实测命令与退出码

- `nsh add nsh-m3@0.3.3`（`cwd=nsh/migration/screenshots/group_kemono/`）→ `ADD_EXIT=0`
  - 写入 `group_kemono/nsh.json`（`"dependencies": { "nsh-m3": "0.3.3" }`）与 `group_kemono/nsh.lock`。
- `RUSTFLAGS="" nsh check --offline`（`PATH` 含 `/opt/homebrew/opt/rust/bin`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）→ `CHECK_EXIT=0`
  - `✓ Built the Rust crate nsh-m3 (3m 35s)`
  - `✓ No type errors in .`（生成 `.nsh/types/nsh-m3.d.ts` 90,719 bytes）
- `RUSTFLAGS="" nsh build --offline` → `BUILD_EXIT=0`
  - `✓ Built App.tsx into .nsh/out (56.0 KB js, 165.1 KB bytecode, 4 assets, 24ms)`（注：`App.tsx` 仍指向原 R1 `KemonoRealParity.tsx` 以保留基线证据；`KemonoM3SiteHome.tsx` 已通过 `nsh check --offline` 全量类型检查。）

## 本轮已替换项（`KemonoM3SiteHome.tsx`）

| 原通用 M3 手搓 / 占位 | 替换为 `nsh-m3@0.3.3` |
| --- | --- |
| 根色板容器 | `ThemeProvider`（`seed="#C05621"`、`scheme="expressive"`） |
| 桌面端左侧窄轨 | `NavigationRail` + `NavigationRailItem` |
| 顶栏标题栏 | `AppBar`（`variant="small"`） |
| 归档原型徽标 | `Badge`（`inline`） |
| 首页 4 项分段 Tab（最新/日榜/周榜/月榜） | `ButtonGroup`（`variant="connected"`、`size="extraSmall"`）+ `ButtonGroupItem` |
| 右侧操作条（搜索/日期/布局切换） | `Button`（`tonal` / `filled` / `outlined`、`size="extraSmall"`） |
| 日期筛选关闭胶囊 | `Chip`（`variant="input"`、`selected`、`closeable`） |
| 移动端底部悬浮 Dock | `NavigationBar`（`layout="horizontal"`）+ `NavigationBarItem` |

保留领域逻辑：`KEMONO_M3_PRESET`、`resolveSiteHomeTabs`、`resolveSiteDockLayout`、`PtiloSiteGlyph`、`PtiloOverlayArtworkCard`。

## 涉及改动文件（严格在写域内，未 git commit）

- `nsh/migration/screenshots/group_kemono/nsh.json`
- `nsh/migration/screenshots/group_kemono/nsh.lock`
- `nsh/migration/screenshots/group_kemono/KemonoM3SiteHome.tsx`
- `nsh/migration/screenshots/group_kemono/KemonoM3Parity.test.tsx`
- `nsh/migration/handoffs/20261228-1910_group-kemono-to-coordinator_nsh16-nsh-m3-replaced-r2.md`

## 未完成 / 阻塞项

- [ ] 本机无头截图仍受沙箱 `com.apple.hiservices-xpcservice` 拦截，需在非沙箱终端或恢复 Zeron IPC 后运行 `KemonoM3Parity.test.tsx` 采图。
- [ ] 真实 Kemono Flutter 基准截图尚未落盘（`nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`），缺证据不标 `VERIFIED`。
- [ ] 共享 `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 与 `site_archetype_config.ts` 未直接改动，待 `coordinator` 统一合入 `nsh-m3` 后复用。
