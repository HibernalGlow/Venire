---
id: 20270101-r243z_hel-verify-nsh77
from: r243z_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2027-01-01 20:22
---

# V29-R243Z-HEL-VERIFY-NSH77 交接复核与缺口收敛回执

- **状态**: `READONLY_AUDIT_COMPLETE / NOT_VERIFIED`（只读逐项复核既有同号交接、迁移规范与当前源码；未修改任何业务/测试代码、未触共享热点文件、未触发 Cargo/nsh 构建或截图采样；**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，priority `medium`，dependencies `[]`）
- **既有同号交接**:
  - `nsh/migration/handoffs/20270101-r242g_hel-verify-nsh77.md`
  - `nsh/migration/handoffs/20261231-r237m_hel-nsh77-connected-group.md`
  - `nsh/migration/handoffs/20261231-r237_hel-nsh77-topbar-verify.md`
  - 注：`20270101-r240g_hel-verify-nsh77.md` 与 `20261230-r213d_hel-nsh77-topbar-actions.md` 在当前会话 `view_file` 返回 `FileUploadError code=3`，其既有四联图指标仅援引 `r242g` 记录。

## 1. 环境与边界实测

1. **磁盘空间**（`df -h / /Users/glow/Base/Code/Freya/Venire`，exit `0`）：
   - `/`：`460Gi` 总量，`13Gi` 已用，**`22Gi` 可用**（37%）。
   - `/System/Volumes/Data`：`460Gi` 总量，`404Gi` 已用，**`22Gi` 可用**（95%）。
   - 虽高于任务提示的保守 `~5.1Gi` 阈值，本轮仍严格遵守「**严禁 Cargo/nsh 构建或截图采样**」约束，未执行任何构建/测试/截图。
2. **`zeron` 状态**：`/Users/glow/.local/zeron-cli/zeron status` 在当前沙箱返回 `/bin/sh: /Users/glow/.local/zeron-cli/zeron: Operation not permitted`。
3. **git 工作树状态**（仅查 NSH-77 范围）：
   - `M nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`（R242G 遗留未提交改动，且引入了重复 `);` 语法错误，见 §3.1）。
   - 其余 NSH-77 核心源码与测试文件当前干净无本地未提交改动。
4. **未触碰边界**：零代码修改、未触 `App.tsx` / `nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/` / `backlog/tasks/` / `vendor/` / Telegram / 远程浏览器 / Quill。

## 2. 已确认结论逐项复核（源码实测）

| 文件路径（已核正实际路径） | 行数 (`wc -l`) | 结论复核 |
|---|---|---|
| `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` | 583 | 顶栏 `RecommendHeaderBar` 使用 `ButtonGroup variant="connected"` + `TopBarConfiguredActions`（第 111、192、207 行），`controlSize = () => (isCompact() ? 34 : 36)`（第 106 行）。**零 `outlined` 按钮**；第 438、468 行 `variant="outlined"` 均为 `RecommendInlinePanels` 内 `<Card>`。 |
| `nsh/workbench/pages/ptilo_following_page_header.tsx` | 387 | 使用 `ButtonGroup variant="connected"`（`following-lens-group`，第 116-120 行）+ `TopBarConfiguredActions`（`following-compact-action-group` / `following-action-group`，第 200、234 行）。**零 `outlined` 按钮**。桌面/紧凑高度为 `34px / 32px`（第 29-30 行）。 |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx` | 已确认路径 | 路径更正（R242G 误记为 `nsh/workbench/pages/ptilo_search_header.tsx`）。经 `grep -rn "outlined\|ButtonGroup"` 核实：**零 `outlined`、零 `ButtonGroup`**。 |
| `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx` | 已确认路径 | 路径更正（R242G 误记为 `expressive/ConnectedButtonGroup.tsx`）。 |
| `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx` | 355 | `barHeight = () => (isMobile() ? 32 : 36)`，`tabHeight = () => (isMobile() ? 34 : 38)`（第 174-175 行）；**零 `outlined`**。 |
| `nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx` | 425 | `PtiloConnectedActionGroup` 复用 `nsh-m3` `Button`/`IconButton`/`ButtonGroup`/`Menu`（`filled`/`tonal`，`onPrimary`/`onSurfaceVariant`），**零 `outlined`**。 |
| `nsh/workbench/src/topBarZoneAdapter.tsx` | 已读全文 | `TopBarConfiguredActions` 复用 `VenireSuperellipseConnectedGroup` / `VenireSuperellipseConnectedItem` 与 `nsh-m3` `IconButton`/`Menu`/`Chip`。 |
| `nsh/workbench/App.tsx` | **711** | **AGENTS.md 超限告警**（超出 `<= 600` 行上限，需 coordinator 另行拆分，本卡不触碰）。 |

**OpenSpec / 迁移规范核对**：`openspec/` 已迁移至 `backlog/docs/specs/`（共 13 份长效规范）。`venire-design-system-tactile-expressive.md` 与 `navigation.md` 当前章节主要约束独立触感浮空底栏、桌面端原生交互手感与锚点浮层、粗分段滑块与非模态侧边抽屉、实体语义形状体系及主导航保活切换，**未对跨页顶栏动作按钮的 `36px` vs `34px` 给出字面数值**；因此数值契约以任务卡 `NSH-77` 与 Flutter 原版截图为准。

## 3. 剩余缺口与阻断清单

1. **P0（语法错误阻断）`RealTopBarShim.tsx:142-143` 重复 `);`**
   - R242G 为修复浅色模式右侧滞留深色底色包裹 `<ThemeProvider>` 时，在第 142-143 行留下了重复的 `  );`：
     ```tsx
         </ThemeProvider>
       );
       );
     }
     ```
   - 必须先移除多余 `);`，否则 `RealTopBarShim.test.tsx` 必然编译失败。
2. **P1（测试断言与现行源码严重滞后）**
   - `nsh/workbench/Nsh77TopbarUnify.test.ts`（178 行）：
     - 第 69-73 行断言源码字符串含 `recommend-action-group`、`size={36}`（现已改为 `TopBarConfiguredActions` 与 `controlSize = () => (isCompact() ? 34 : 36)`）。
     - 第 83-89 行断言硬编码中文标签（`"切换布局与密度"`、`"R-18 频道"`、`"推荐历史"` 等），现已全部迁移为 `tr("...")`。
     - 第 93-105 行断言 `props.<propName>() ? "filled" : "tonal"` 与 `props.<propName>() ? palette().onPrimary : palette().text`，已与 `TopBarConfiguredActions` 委托模式不符。
     - 第 154-155 行断言 `"errorContainer"` / `"onErrorContainer"`，而现行 `ptilo_recommend_page_sections.tsx:317-325` 使用 `"surfaceContainerHighest"` + `"error"`。
   - `nsh/workbench/Nsh79FollowingBar.test.ts`（321 行）：
     - 虽已在 R242G 更新 `ButtonGroup` 断言，但第 115-128 行仍断言 `rounded-full`、`primaryContainer`、`surfaceHigh` 与硬编码中文标签，需与 `tr(...)` 和 `ButtonGroup variant="connected"` 现行实现对齐。
3. **P1（跨页控件高度 2px 漂移）**
   - 桌面端：`PtiloTopBar` = `36px`、`RecommendHeaderBar` = `36px`，而 `FollowingHeaderBar` = `34px`（`DESKTOP_CONTROL_HEIGHT = 34`）。
   - 紧凑/移动端：`RecommendHeaderBar` = `34px`，而 `PtiloTopBar` = `32px`、`FollowingHeaderBar` = `32px`（`COMPACT_CONTROL_HEIGHT = 32`）。
4. **P1（Rust Core / `nshm` 下沉边界缺口）**
   - **已下沉部分**：`core/venire_state_core/src/domain/top_bar_config.rs`（已在 `core/venire_state_core/src/domain/mod.rs:61` 注册）已完整实现 Crux 风格单调递增状态机：`TopBarConfigEvent` → `TopBarConfigState` → `TopBarConfigEffect::PersistSettings` → `TopBarConfigView`（含 21 个页面作用域、`normalize_rules`、`partition_rules`、`is_slot_placeholder` 约束与单元测试）。
   - **未接线缺口**：`nsh/workbench/ext/venire-state-nshm/src/` 的 21 个文件中（`backup.rs`、`contracts.rs`、`detail_gesture.rs`、`detail_panel.rs`、`dev_launcher.rs`、`facade.rs`、`host.rs`、`reactions.rs`、`rossi.rs`、`rossi_pages.rs`、`scroll_chrome.rs`、`search_workspace.rs`、`sessions.rs`、`settings_core.rs`、`state.rs`、`titlebar_gesture.rs`、`widget_board.rs`、`wire.rs` 等）**完全没有 `top_bar_config` 桥接模块**；grep 显示 `TopBarConfigState` 仅存在于 `core/venire_state_core/src/` 内部。
   - **TSX 残留逻辑**：规则归一化与连续 `shaped` 分段切分目前仍同时存在于 JS/TSX 侧（`nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`、`nsh/workbench/src/topBarZoneAdapter.tsx`、`nsh/packages/venire-ui/src/components/chrome/PtiloTopBarParts.tsx`）。
5. **P2（视觉对照基线未达标，待重采）**
   - `nsh/migration/screenshots/group_c_topbar_real/compare/` 既有 4 张四联图：
     - `ptilo_real_topbar_recommend_4panel.png`（`2026-12-31 01:13`）
     - `r237_recommend_desktop_dark_4panel.png`（`MAE=62.59, Match(<=12)=22.7%`，源自 `r237`）
     - `r237_recommend_mobile_dark_4panel.png`（`MAE=68.39, Match(<=12)=25.4%`，源自 `r237`）
     - `r240g_topbar_mobile_4panel.png`（`MAE=80.21, Match(<=12)=31.4%`，源自 `r240g`）
   - 均未达 `Match(<=12) >= 95%` 验收线，且均为修复前旧图或整页对比。

## 4. 可直接派发的闭环任务清单

1. **[T1 · P0 · 修复 shim 语法错误]** 删除 `nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx:143` 多余的 `);`（保留 `ThemeProvider` 包裹），确保浅/深色切换时 `ButtonGroupItem` 同步切色。
2. **[T2 · P1 · 收敛跨页顶栏尺寸规范]** 统一决定桌面端（`36px` 或 `34px`）与紧凑端（`34px` 或 `32px`）单一常量，同步收敛 `ptilo_following_page_header.tsx:29-30`、`ptilo_recommend_page_sections.tsx:106` 与 `PtiloTopBar.tsx:174-175`，建议抽为共享 chrome token（不改 `nsh/theme.json`）。
3. **[T3 · P1 · 刷新过期源码断言测试]** 重写 `nsh/workbench/Nsh77TopbarUnify.test.ts` 与 `nsh/workbench/Nsh79FollowingBar.test.ts`，改为校验行为/渲染契约与 `tr(...)` / `TopBarConfiguredActions` / `surfaceContainerHighest`+`error` 现行结构，移除对重构前局部字面量的脆弱正则。
4. **[T4 · P1 · `top_bar_config` nshm 桥接与 TS 双轨收敛]** 在 `nsh/workbench/ext/venire-state-nshm/src/` 新增 `top_bar_config.rs` 桥接 `core/venire_state_core/src/domain/top_bar_config.rs`（事件/快照/持久化副作用），并将 `normalize_rules` / `partition_rules` / 连续 `shaped` 分段切分收敛至 Rust Core 单源，TSX 仅消费不可变快照绘制。
5. **[T5 · P2 · 补跑单测与同状态四联对照图]** 获准执行构建后（建议 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`），依次补跑：
   - `nsh test --target macos --offline Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts`
   - `nsh test --target macos --offline RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx`
   - 采集桌面 `1920×1209` 与移动 `585×1209`（dark + light）同尺寸同状态 `PtiloTopBar` / `tab-recommend` / `tab-following` 截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出新四联图与实测 `MAE` / `Match(<=12)`；达标后再更新 `backlog/tasks/nsh-77...md` 与 `nsh/migration/ledger/`。

## 5. 变更 / 交接 / 截图文件路径

- **新增交接**: `nsh/migration/handoffs/20270101-r243z_hel-verify-nsh77.md`
- **既有引用四联图**（本轮未新增/未重采）:
  - `nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_mobile_dark_4panel.png`
  - `nsh/migration/screenshots/group_c_topbar_real/compare/r240g_topbar_mobile_4panel.png`
- **代码变更**: 无（严格只读盘点）。

唯一标记：`[V29-R243Z-HEL-VERIFY-NSH77]`
