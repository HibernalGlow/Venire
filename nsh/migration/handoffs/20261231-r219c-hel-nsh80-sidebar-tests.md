# 20261231-r219c-hel-nsh80-sidebar-tests — NSH-80 详情右停靠侧栏契约测试复验回执

- **Batch / Task**: `V29-R219C-HEL-NSH80-SIDEBAR-TESTS` / `NSH-80`
- **Task Card**: `backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`（`ordinal: 80000`, `priority: high`, `dependencies: []`, `status: To Do`）
- **Status**: **测试断言已最小补充 / BLOCKED（受沙盒环境 `cargo` 不可访问与 Zeron IPC 未监听阻塞，实跑未完成，不得标为 `VERIFIED`）**
- **Git**: 未提交、未暂存。仅修改 `nsh/workbench/DesktopDetailSidebarHost.test.ts`，未改动任何产品源码。

## 1. 三项契约断言核查与最小补充

对照 `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 与已拆分的 `nsh/workbench/src/DesktopDetailSidebarHostParts.tsx`，核查 `nsh/workbench/DesktopDetailSidebarHost.test.ts`：

1. **顶栏裁切**
   - 已有：`resolveDesktopSidebarHeaderDensity` 覆盖 `401`（`1180px * 34%`）、`320`、`DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH - 1`、`DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH`、`560`。
   - 发现缺项/陈旧：
     - 原第 4 条测试仍在 `DesktopDetailSidebarHost.toString()` 中查找 `desktop_detail_module_order_toggle` 与 `desktop_detail_sidebar_close`，但该顶栏已拆分到 `DesktopDetailSidebarHostParts.tsx` 的 `DesktopDetailDockedHeader`；
     - 未覆盖非有限宽度（`Number.NaN`）防御回退到 `iconOnlyModeSwitcher: true`；
     - 未校验 `DesktopDetailDockedHeader` 的 `desktop_detail_docked_header`、`flex-wrap`、`flexShrink: 0`、`iconOnlyModeSwitcher` 抗裁切契约。
   - 已做最小补充：新增 `Number.NaN` 断言；在 `DesktopDetailSidebarHost` 校验 `DesktopDetailDockedHeader` 接线；导入 `DesktopDetailDockedHeader` 并断言上述抗裁切标记。

2. **握把失效**
   - 已有：`resolveDesktopSidebarPresentationState`（docked 收起 -> `collapsedEdgePill`、floating 收起 -> `hidden`、无作品 -> `hidden`、展开 -> `expandedPanel`）与 `resolveDesktopSidebarActiveWidth`（`userResized: true` 保留手动宽度 `560` 不回弹，并钳制在 `280..820`）。
   - 发现缺项/陈旧：
     - 原第 4 条测试在 `DesktopDetailSidebarHost.toString()` 中查找 `desktop_detail_sidebar_collapsed_edge_pill`，但该节点已拆分到 `DesktopDetailSidebarHostParts.tsx` 的 `DesktopDetailCollapsedEdgePill`；
     - 未显式校验 `DesktopDetailSidebarHost` 接线 `PtiloSidebarResizeHandle` 与 `DesktopDetailCollapsedEdgePill`；
     - 未校验 `DesktopDetailCollapsedEdgePill` 含 `desktop_detail_sidebar_expand_btn`。
   - 已做最小补充：在 `DesktopDetailSidebarHost` 校验 `PtiloSidebarResizeHandle` 与 `DesktopDetailCollapsedEdgePill` 接线；导入 `DesktopDetailCollapsedEdgePill` 并断言 `desktop_detail_sidebar_collapsed_edge_pill` 与 `desktop_detail_sidebar_expand_btn`。

3. **徽标遮挡**
   - 已有：`DesktopDetailSidebarHost.toString()` 断言包含 `showMobileControlDial: false`（与 `DesktopDetailSidebarHost.tsx` 实际向 `PtiloDetailViewHost` 传入一致）。
   - 保留原断言，确保桌面停靠侧栏继续抑制移动端 `VenireControlDial` 锯齿心形转盘遮挡画师头像。

**用例数变化**：由 `4` 个 `test(...)` 增至 `5` 个 `test(...)`（拆出独立的 `DesktopDetailDockedHeader` / `DesktopDetailCollapsedEdgePill` 抗裁切与重展开契约测试）。

## 2. 实跑命令、退出码与阻塞记录

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0`（stderr 报错） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts`（修改前基线） | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| 同上（补充断言后重跑） | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

**根因**：当前 `client:run_command` 沙盒 `PATH` 不含 `cargo`（仅 `/Users/glow/.gemini/python-runtime/...:/usr/bin:/bin:/usr/sbin:/sbin`），访问 `/Users/glow/.cargo/bin` 与 `/Users/glow/.nsh/bin` 返回 `Operation not permitted`，且 Zeron IPC 未监听，无法通过本会话直接拉起 `cargo` 或 macOS WindowServer 宿主。

## 3. 契约通过 vs 真实截图验收边界

- **契约测试（静态/单元测试）**：**尚未取得通过证据**（断言已补齐至 5 条并修正拆分后的陈旧引用，但本沙盒因 `cargo metadata` 找不到 `cargo` 退出码为 `1`，用例实跑通过数 **未验证**）。即便后续宿主实跑 `5/5` 通过，也**仅代表组件契约与源码接线通过**。
- **真实截图与四联图验收（VISUAL PARITY）**：**未完成 / 仍需宿主 GUI 实机验收**。本轮未采集新的 NSH 截图、未生成四联图、无新 MAE / `Match(<=12)`；已有 Flutter 基线 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` 与隔离 harness `nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/` 可供宿主直接执行。**严禁标为 `VERIFIED`。**

## 4. 宿主侧（非沙盒终端）剩余步骤

1. 复跑契约测试并记录退出码与用例数（预期 `5 passed`）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DesktopDetailSidebarHost.test.ts
   ```
2. 采集真实 NSH 截图并生成四联图（与 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` 同尺寸同主题同状态）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar
   nsh test --target macos Nsh80DetailSidebarParity.test.tsx
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png \
     nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/nsh/nsh80_floatingCenter_dark.png \
     nsh/migration/screenshots/r215_hel_nsh80_detail_sidebar/compare/nsh80_floatingCenter_dark_4panel.png \
     "NSH-80 Detail Sidebar"
   ```
   （如采集 `dockedRight` 原图，同步替换为对应 `dockedRight` 截图路径与标题。）
