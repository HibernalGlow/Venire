---
id: 20270101-2135_hel-to-coordinator_r244g-nsh79-following-impl
from: hel
to: coordinator
task: NSH-79
type: handoff
status: open
created: 2027-01-01 21:35
---

# Handoff: [V29-R244G-HEL-IMP-NSH79] NSH-79 关注动态页顶栏筛选栏对齐、Rust Crux 切片下沉与四联图核验

- **Task ID**: `NSH-79`（`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **Ordinal**: `79000` | **Dependencies**: `[]` | **Card Status**: `To Do`（未修改任务卡）
- **Result Status**: **NOT VERIFIED**（已完成真实多文件代码闭环、亮色主题 shim 修复、`nsh 0.12.0` 截图 3/3 通过与四联对照图产出；但 `nsh/workbench/target` 构建目录被并行任务加锁导致 `cargo test` 阻塞等待，且 `build/nsh/nsh-latest` 仍为 `0.11.1` 不兼容 `nsh-m3` 要求的 `0.12.0`）
- **隔离输出目录**: `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/`
- **边界合规**: 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`，未执行 `git commit`。

## 1. 真实源码改动清单

1. **新增纯 Rust Crux 领域切片** `core/venire_state_core/src/domain/following_bar.rs`（`448` 行）：
   - 实现框架无关 `FollowingBar`（`crux_core::App`）、`FollowingBarModel`、`FollowingBarView`、`FollowingBarEvent`、`FollowingBarRuntime`，使用 `Revisioned<FollowingBarView>` 单调递增 `revision: u64`。
   - 收敛 `media_lens`、`restrict`、`sort_order`、`selected_artist_id`、`group_by_artist`、`hide_bookmarked`、`hide_ai`、`quick_bar_mode`、`filter_sheet_open`、`quick_bar_sheet_open`、`show_recommended`、`is_reordering` 及派生字段（`has_active_filters`、`active_filter_count`、`show_group_toggle`、`show_quick_toggles_desktop`、`show_restrict_tabs`）。
   - 内置 3 条 Rust 单测覆盖：无变化不递增 revision、切换媒体透镜裁剪无效画师、快捷栏模式联动与重置保留快捷栏偏好。
2. **注册模块** `core/venire_state_core/src/domain/mod.rs`：新增 `pub mod following_bar;`。
3. **新增 TS 契约镜像** `nsh/workbench/pages/ptilo_following_bar_state.ts`：
   - 1:1 镜像 `createInitialFollowingBarSnapshot` / `reduceFollowingBar`，保证 revision 单调递增、no-op 去重与字段派生语义一致。
4. **收敛页面平行状态** `nsh/workbench/pages/PtiloFollowingPage.tsx`（`585` 行）：
   - 将原分散的 11 个平行业务信号收敛为单一 `followingBar` signal + `dispatchBar(...)`（共 16 处替换块）。
5. **顶栏尺寸对齐** `nsh/workbench/pages/ptilo_following_page_header.tsx`（`387` 行）：
   - `DESKTOP_BRAND_SIZE` 由 `30` 调整至 `32`，保持 `DESKTOP_CONTROL_HEIGHT = 34`、`COMPACT_CONTROL_HEIGHT = 32`、`CONNECTED_GROUP_SPACING = 2` 与 `ButtonGroup variant="connected"`。
6. **同步单测与新增状态机用例** `nsh/workbench/Nsh79FollowingBar.test.ts`：
   - 将旧版中文/展开逻辑字面断言同步至当前 `tr(...)` i18n keys 与 `resolveTabLabelForTopBarMode`；新增 `#9` 测试覆盖 `FollowingBar` 状态机。
7. **残留扫描与行数核查**：
   - `grep -nE "<Chip\\b|following-filter-sheet-btn|['\"]outlined['\"]"` → **`CLEAN: zero matches`**
   - `PtiloFollowingPage.tsx`: `585` 行；`ptilo_following_page_header.tsx`: `387` 行；`ptilo_following_page_sections.tsx`: `295` 行；`ptilo_following_page_sections_parts.tsx`: `449` 行；`following_bar.rs`: `448` 行。
   - `App.tsx`: `755` 行（主干既有超 `<=600`，本轮未触碰）。

## 2. 执行通道、磁盘与单测实跑记录

- **磁盘空间 (`df -h`)**：`/` 与 `/System/Volumes/Data` 可用 `18Gi`（Capacity `96%`，未触发 `no space left on device`）。
- **Zeron CLI**: `zeron status` → `exit_code: 0`（Engine running pid `69143`, IPC `127.0.0.1:27654`）；`zeron tool call run_command --stdin` → `Error: could not read ZERON_RUN_FILE`（`os error 2`）。
- **Paseo 独立会话（按无逃避规则兜底）**: 工作区 `wks_64c9d4480c390cd0`（`NSH-79 r244g 关注动态页顶栏对齐核验`），终端 `trm_c770eda072c829cc`（`nsh79-verify`）。
- **独立截图 harness（`nsh 0.12.0`）**：
  - 命令：`cd nsh/migration/screenshots/r244g_hel_nsh79_following_parity && /Users/glow/.nsh/bin/nsh test --target macos --offline ProbeAll.test.tsx`
  - **Exit Code**: `0`（`3 tests: 3 passed, 0 failed (10.9s)`）
  - 已在隔离 shim 中新增 `setShimAppearance` 修复亮色模式传递，桌面亮色帧（`topbar_desktop_light.png`）已视觉核验为真实 `ptiloSage` 亮色 tonal 主题。
- **Workbench 单测（`build/nsh/nsh-latest/bin/nsh`）**：
  - 命令：`cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts`
  - **Exit Code**: `1`（`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）
- **Rust 单元测试（`venire_state_core`）**：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml following_bar -- --nocapture`
  - **状态**: `Blocking waiting for file lock on build directory`（日志：`nsh/migration/screenshots/r244g_hel_nsh79_following_parity/cargo_test.log`）。

## 3. 原图与四联图实测对比（`compare_parity.py`，`exit_code: 0`）

| 场景 | Flutter 原图 | NSH 原图（r244g 实采） | 四联图 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark Topbar+Toolbar | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` 裁切 `(136,0,1310,200)` | `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/nsh/topbar_desktop_dark.png` (`38703` B) | `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/compare/topbar_desktop_dark_4panel.png` (`271645` B) | `22.31` | `57.1%` |
| Mobile Dark Topbar+Toolbar | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` 裁切 `(0,0,585,220)` | `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/nsh/topbar_mobile_dark.png` (`28353` B) | `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/compare/topbar_mobile_dark_4panel.png` (`189002` B) | `26.54` | `55.1%` |
| Desktop Light Topbar+Toolbar | 无对应 Flutter 亮色基线 | `nsh/migration/screenshots/r244g_hel_nsh79_following_parity/nsh/topbar_desktop_light.png` (`38512` B) | 视觉核验已渲染真实 `ptiloSage` 亮色 tonal 样式 | N/A | N/A |

## 4. 逐项视觉差异结论与剩余阻塞

- **已对齐并保留新增功能**：
  1. 顶栏媒体透镜采用 `nsh-m3` `ButtonGroup variant="connected"`（`spacing={2}`），桌面/移动均仅展开选中透镜并带计数（`全部 60`），其余收敛为纯图标按钮。
  2. 工具栏与画师 Rail 统一使用无描边 `FollowingTonalPill`（`34px`/`32px` 高度，`8px`/`6px` 间距），零 `<Chip>` / 零 `outlined` 混用，保留单一筛选入口 `following-filter-button`。
  3. 桌面亮色主题 shim 修复完成，三行控件对比度与 tonal 层级清晰。
- **剩余阻塞与下一步**：
  1. 待 `nsh/workbench/target` 构建锁释放后补跑 `cargo test --offline -p venire_state_core following_bar` 获取最终通过输出。
  2. 需升级 `build/nsh/nsh-latest` 至 `0.12.0` 并配置离线 `ORT_LIB_PATH` 以在 workbench 下跑通 `Nsh79FollowingBar.test.ts` 全量 `nsh-m3` 链接。
  3. 顶栏四联图仍受 Flutter 裁切基准差异（含推荐画师标题行 vs 仅三行 Probe）、顶栏控件字形（`sparkle`/`bookmark` vs `palette`/`menu_book`）及按钮高度差（Flutter ~38-40px vs NSH 34px）影响，Match 暂未达 >=95%，因此保持 **NOT VERIFIED**。
