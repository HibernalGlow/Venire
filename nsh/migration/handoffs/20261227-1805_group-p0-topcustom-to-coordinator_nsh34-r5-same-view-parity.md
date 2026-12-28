---
id: 20261227-1805_group-p0-topcustom-to-coordinator_nsh34-r5-same-view-parity
from: group-p0-topcustom
to: coordinator
task: NSH-34
type: handoff
status: open
created: 2026-12-27 18:05
---

## 摘要

已完成 `NSH-34` **R5 同视图 1:1 验收**（通过官方 `zeron mcp` `run_command` 在 `glow-air` 无沙盒执行）：将独立 NSH harness（`nsh/migration/screenshots/group_p0_topcustom/App.tsx`）对齐到真实 Flutter `PtiloVirtualTopBarSettingsPage`（「虚拟顶部功能区（全局默认）」），对齐真实采样背景色 `#0C0F09`，复用 `PtiloTopBarShapeToggleStrip` 与 `ptilo_top_bar_config.ts` 共享配置链路。桌面端从 R4 的 `Match(<=12)=57.1% / MAE=18.10` 大幅提升至 **`Match(<=12)=88.6% / MAE=7.53`**（+31.5pp）；移动端为 **`Match(<=12)=49.4% / MAE=27.33`**（已定位根因为 DPR 1.5 vs DPR 2.0 逻辑视口不一致）。因双端均未达 `>= 95%`，**继续保持 `PARTIAL / In Progress`，不标 `VERIFIED`**。

## 实测命令与退出码

通过 `/Users/glow/.local/zeron-cli/zeron mcp` 调用 `run_command`（`cwd=/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_topcustom`，`PATH=.../build/nsh/nsh-latest/bin:$PATH`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：

1. `/Users/glow/.local/zeron-cli/zeron status`（允许本地端口探测）→ exit `0`
   - `Engine: running (pid 47117)`、`IPC: listening on 127.0.0.1:27654`
2. `nsh check --offline` → exit `0`（`✓ No type errors in .`）
3. `nsh build --offline` → exit `0`（`✓ Built App.tsx into .nsh/out (159.1 KB js, 229.1 KB bytecode, 52ms)`）
4. `nsh test --offline --target macos TopCustom.test.tsx` → exit `0`
   - `✓ 3 tests: 3 passed, 0 failed (2.0s)`
   - 覆盖：规则归一化与气泡虚位禁止进入溢出菜单、默认值/页面级覆盖与共享 store 持久化往返恢复、桌面/移动截图与交互写回即时生效。
5. `uv run --no-project --with pillow python ../../tools/compare_parity.py flutter/desktop.png nsh/topcustom_desktop_r5.png compare/topcustom_desktop_r5_4panel.png 'NSH-34 R5 Desktop (PtiloVirtualTopBarSettingsPage)'` → exit `0`
   - **`MAE=7.53, Match(<=12)=88.6%`**
6. `uv run --no-project --with pillow python ../../tools/compare_parity.py flutter/mobile.png nsh/topcustom_mobile_r5.png compare/topcustom_mobile_r5_4panel.png 'NSH-34 R5 Mobile (PtiloVirtualTopBarSettingsPage)'` → exit `0`
   - **`MAE=27.33, Match(<=12)=49.4%`**

## 原图与四联图路径

- Flutter 真实基线（沿用 R4 已有 `PingFang SC` + `MaterialIcons-Regular.otf` 探针图，无方块字）：
  - `nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png`（`1920×1210`，DPR `2.0`）
  - `nsh/migration/screenshots/group_p0_topcustom/flutter/mobile.png`（`586×1210`，DPR `1.5`）
- NSH R5 同视图原图：
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r5.png`（`1920×1210`，DPR `2.0`）
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r5.png`（`586×1210`，DPR `2.0`）
- R5 正式四联图：
  - `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r5_4panel.png`（`MAE=7.53`, `Match(<=12)=88.6%`）
  - `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r5_4panel.png`（`MAE=27.33`, `Match(<=12)=49.4%`）

## 剩余差异归因

1. **Desktop（差 6.4pp 达 95%）**：整体布局、卡片位置与背景色（`#0C0F09` / `#1E211A`）已基本像素级对齐（预览卡片顶边均为 `y=128px`、底边 `410px vs 412px`）；剩余差异主要来自 NSH Canvas 几何图标与 Flutter `MaterialIcons-Regular.otf` 字形差异、macOS PingFang 抗锯齿微差，以及卡片内文字/标签纵向 4–10px 间距微差。
2. **Mobile（49.4%）**：R4 的 `flutter_probe.dart` 使用了 `devicePixelRatio = 1.5`（逻辑视口 `390.67×806.67pt`），而 NSH macOS host 固定为 `devicePixelRatio = 2.0`（`292.5×604.5pt` 逻辑视口），导致移动端字号/控件尺寸/卡片高度整体相差 1.33×，顶部切换标签换行并下移后续卡片。

## 涉及改动文件

- `nsh/migration/screenshots/group_p0_topcustom/App.tsx`（对齐 `PtiloVirtualTopBarSettingsPage` 同视图、采样背景色 `#0C0F09`、修复移动端切换 `testID="topcustom-title"`）
- `nsh/migration/screenshots/group_p0_topcustom/TopCustom.test.tsx`（R5 截图路径与交互测试断言）
- `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r5.png`（新增）
- `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r5.png`（新增）
- `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r5_4panel.png`（新增）
- `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r5_4panel.png`（新增）
- `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`（更新 R5 指标，保持 `In Progress`）
- `nsh/migration/handoffs/20261227-1805_group-p0-topcustom-to-coordinator_nsh34-r5-same-view-parity.md`（本文件）

## 边界确认与后续步骤

- 未修改：`nsh/workbench/App.tsx`（留 NSH-35 串行合入）、NSH-33 写域、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
- 下一步若继续冲刺 `>= 95%`：
  1. 将 `flutter_probe.dart` 移动端改为同 DPR `2.0`（或与 NSH 同逻辑尺寸 `782×1614` @ `2.0`）重采基线，消除 1.33× 比例错配；
  2. 微调桌面端 `默认布局与形态` 与 `连接形状` 卡片内行高/字号间距；
  3. 真实页面接线（`App.tsx`）继续由 NSH-35 单一 owner 串行合入。
