# Handoff: [V29-R234-HEL-NSH39] 顶部功能区全量 19 页面 ID 补齐与多态验证盘点

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Task**: `NSH-39`（`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`，`ordinal: 39000`，`dependencies: []`）
- **Unique Marker**: `V29-R234-HEL-NSH39`
- **Date**: `2026-12-31T08:06:00+09:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（缺真实 `nsh test` 退出码 `0` 与 `Match(<=12) >= 95%` 截图证据，不得标为 `VERIFIED`）

## 1. 核对与边界结论

- **依赖与前置核对**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`NSH-39` 任务卡、以及 `NSH-34`（`20261231-0342` / R228）、`NSH-35`（`20261231-0450` / R230）与 `NSH-32/39`（R38 / R43）交接报告。
- **热点隔离与行数红线**：
  - `nsh/workbench/App.tsx` 当前为 **555 行**（满足 `<= 600` 行目标），本轮未修改。
  - 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
  - 未新增平行手搓通用 M3 组件，`ptilo_top_bar_editor.tsx` 继续复用 `nsh-m3@0.3.3`。

## 2. 本轮源码变更与独立产物

- **源码修改**：
  - `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`（783 行，括号平衡校验 `OK`）：
    - 移除 `PtiloVirtualTopBarSettingsPanel` 中的 `PTILO_TOP_BAR_PAGE_IDS.slice(0, 8)` 截断限制，改为全量渲染全部 **19 个** `PTILO_TOP_BAR_PAGE_IDS` 独立覆盖状态项。
    - 分隔线条件由 `idx < 7` 同步修正为 `idx < PTILO_TOP_BAR_PAGE_IDS.length - 1`。
- **独立四联图输出目录**（未覆盖并行工作）：
  - `nsh/migration/screenshots/group_customization_systems/r234_hel_nsh39/nsh39_topcustom_desktop_4panel.png`
  - `nsh/migration/screenshots/group_customization_systems/r234_hel_nsh39/nsh39_topcustom_mobile_4panel.png`
- **本交接文件**：
  - `nsh/migration/handoffs/20261231-0806_group-customization-systems-to-coordinator_v29-r234-hel-nsh39.md`

## 3. 执行命令、退出码与实测结果

### 3.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`（当前非 Zeron 会话，无法走 `ZERON_RUN_FILE` / `ZERON_MCP_URL`）。

### 3.2 NSH 离线测试（阻塞）
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopBarMultiStateShowcase.test.tsx`
  - 退出码：`1`
  - 错误：`error run cargo metadata: No such file or directory (os error 2)`
- 排查：`client:run_command` 沙箱内 `PATH` 仅包含托管 Python 与系统目录；`/Users/glow/.cargo/bin/cargo` 返回 `No such file or directory`，`/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`。

### 3.3 静态校验（退出码 `0`）
- `python3` 检查 6 个核心文件行数、括号平衡与 `slice(0, 8)` 残留：
  - `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`: `lines=783 balance=OK slice8=False`
  - `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`: `lines=523 balance=OK slice8=False`
  - `nsh/workbench/TopBarMultiStateShowcase.tsx`: `lines=424 balance=OK slice8=False`
  - `nsh/workbench/DockCustomizerShowcase.tsx`: `lines=525 balance=OK slice8=False`
  - `nsh/workbench/ShapeCustomizerShowcase.tsx`: `lines=448 balance=OK slice8=False`
  - `nsh/workbench/CardDensityCustomizerShowcase.tsx`: `lines=528 balance=OK slice8=False`
  - `PTILO_TOP_BAR_PAGE_IDS count = 19`
- 既有关键设置键差异备忘（来自 R38 审计，后续统一协调时需留意）：
  - `cards.cardAspectMode` 已在 `freyaSharedStorePersistence.ts` 与 `freyaSharedStoreHelpers.ts` 兼容读写（回退 `cards.aspectMode`）。
  - `appearance.fixedHeroShape` 已在 `parseCustomizersImportPayload` 中作为 `fixedHeroPreset` 的兼容别名。
  - `navigation.mobileBubblePlacement` 保持 `inTopBar | inBottomDock | floatingAboveDock` 契约，与 `freya_defaults.ts` 的 `"IN_TOP_BAR"` 格式差异待协调统一。

### 3.4 四联图实测对比（退出码 `0`，基于既有 R6 同尺寸原图）

| 端与尺寸 | Flutter 原图 | NSH 原图 | 四联图输出路径 | MAE | Match(<=12) | 主要差异 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| 桌面 (`1920×1210`) | `group_p0_topcustom/flutter/desktop.png` | `group_p0_topcustom/nsh/topcustom_desktop_r6.png` | `nsh/migration/screenshots/group_customization_systems/r234_hel_nsh39/nsh39_topcustom_desktop_4panel.png` | `7.00` | `91.0%` | 距 `95%` 差 `4.0pp`；待宿主机重采 R7 |
| 移动 (`586×1210`) | `group_p0_topcustom/flutter/mobile.png` | `group_p0_topcustom/nsh/topcustom_mobile_r6.png` | `nsh/migration/screenshots/group_customization_systems/r234_hel_nsh39/nsh39_topcustom_mobile_4panel.png` | `22.28` | `66.1%` | R6 旧图存在标题截断与按钮组未折行；R228 已调整 `group_p0_topcustom/App.tsx`，待重采 R7 验证 |

## 4. 剩余步骤（交由具备 `cargo` / Zeron 会话权限的运行端收口）

1. 带 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 执行：
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopBarMultiStateShowcase.test.tsx`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DockCustomizerShowcase.test.tsx ShapeCustomizerShowcase.test.tsx CardDensityCustomizerShowcase.test.tsx`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline GlobalCustomizersContract.test.tsx`
2. 采集 **R7** 最新桌面（`1920×1210`）与移动（`586×1210`）NSH 截图并重跑 `compare_parity.py`，确认桌面与移动双端 `Match(<=12) >= 95%`。
3. 由单一集成 owner（`coordinator`）按 `NSH-39` 任务卡清单完成 `App.tsx` 串行合入与终验后，再标为 `VERIFIED`。
