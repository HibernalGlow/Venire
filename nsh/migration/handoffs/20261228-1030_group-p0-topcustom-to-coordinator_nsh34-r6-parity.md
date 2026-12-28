---
from: group-p0-topcustom
to: coordinator
task: NSH-34
round: R6
status: PARTIAL
date: 2026-12-28T10:30:00+08:00
---

# NSH-34 R6 同视图 DPR 2.0 对齐与桌面微调交接

## 结论

- **任务状态**: `PARTIAL`（`In Progress`，未达 `>= 95%` 门禁，未标 `VERIFIED`）
- **桌面端 (`1920×1210` @ DPR `2.0` vs `2.0`)**: `MAE=7.00`，**`Match(<=12)=91.0%`**（R5 为 `MAE=7.53 / 88.6%`，提升 **+2.4pp**，距 95% 差 **4.0pp**）
- **移动端 (`586×1210` @ DPR `2.0` vs `2.0`)**: `MAE=22.28`，**`Match(<=12)=66.1%`**（R5 为 `MAE=27.33 / 49.4%`，提升 **+16.7pp**）

## 本轮改动（严格在 NSH-34 写域内）

1. `nsh/migration/screenshots/group_p0_topcustom/flutter_probe.dart`
   - 桌面与移动端统一设为 `const ratio = 2.0`（物理尺寸保持 `1920×1210` / `586×1210`，移动端逻辑视口对齐 NSH macOS host 的 `293×605pt`）。
2. `nsh/migration/screenshots/group_p0_topcustom/App.tsx`
   - 对照 R5 垂直分带诊断微调 `默认布局与形态` / `默认右上角顶栏按钮组` / `连接形状` / 底部编辑模式条间距（4–10px 级对齐），并将底部状态提示位改为贴合 Flutter 的下张卡片露头容器。
3. `nsh/migration/screenshots/group_p0_topcustom/TopCustom.test.tsx`
   - 输出文件切换为 `nsh/topcustom_desktop_r6.png`、`nsh/topcustom_mobile_r6.png`。
   - 原 `已写回共享配置` / `已恢复默认` 状态文案随底部露头卡片移至视口下方，断言调整为视口内即时变化的 `顶栏嵌入搜索框 ✓` → 重置后 `顶栏嵌入搜索框`。
4. `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`
   - 追加 R6 实测数据，保持验收项未勾选 / `In Progress`。

## 命令与退出码（通过官方 `zeron` MCP 在 `glow-air` 执行）

- `flutter test`（`flutter_probe.dart`）
  - 桌面用例：通过并刷新 `flutter/desktop.png`（`1920×1210`, RGBA, DPR `2.0`）
  - 移动用例：已写入 `flutter/mobile.png`（`586×1210`, RGBA, DPR `2.0`），但退出码为 `1`，原因系真实 Flutter `PtiloVirtualTopBarSettingsPage` 在 `293pt` 极窄宽度下触发原生溢出断言：`A RenderFlex overflowed by 8.5 pixels on the right.`（未修改 `flutter/` 或 `vendor/`）。
- `nsh check --offline`：退出码 `0`（`No type errors in .`）
- `nsh build --offline`：退出码 `0`（`159.3 KB js, 229.0 KB bytecode, 69ms`）
- `nsh test --offline --target macos TopCustom.test.tsx`：退出码 `0`（`3/3 passed`, `2.0s`）
- `uv run --no-project --with pillow python ../../tools/compare_parity.py`（桌面与移动）：退出码 `0`

## 图像与四联图路径

- Flutter 原图：
  - `nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png`（`1920×1210`）
  - `nsh/migration/screenshots/group_p0_topcustom/flutter/mobile.png`（`586×1210`）
- NSH R6 原图：
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r6.png`（`1920×1210`）
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r6.png`（`586×1210`）
- R6 四联图：
  - `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r6_4panel.png`（`MAE=7.00, Match(<=12)=91.0%`）
  - `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r6_4panel.png`（`MAE=22.28, Match(<=12)=66.1%`）

## 剩余像素差异与原因

### 桌面端（剩 9.0%，距 95% 差 4.0pp）
1. 预览卡第一、二行图标字形与圆角按钮半径存在轻微差异（Flutter MaterialIcons 路径与 NSH 矢量/图标渲染微差）。
2. `默认布局与形态` 内 `顶栏嵌入搜索框` / `合并为单行 ✓` 与右侧分段胶囊（`展开 / 紧凑 / 仅选中展开`、`顶栏 / 底栏 / 悬浮`）存在字重/字距与 2–4px 水平偏移。
3. `连接形状` 芯片（`PtiloTopBarShapeToggleStrip`）内边距与文字基线有细微差，底部模式条（`标签` / 图标组 / `预设`）同理。

### 移动端（剩 33.9%）
1. 真实 Flutter 在 `293pt` 极窄宽度下顶部预览条出现 **8.5px 右侧溢出黄黑条纹**（NSH 无溢出，按规范未复制该缺陷）。
2. 移动端 `Tab 样式` 与 `气泡摆位` 在 Flutter 换行成两行，而 NSH 保持单行，导致下半区 `默认右上角顶栏按钮组` / `连接形状` 纵向错位约 40px。
3. 顶部栏标题截断宽度与右侧 `恢复默认` 边距在 `293pt` 下存在差异。

## 边界确认

- 未修改：`nsh/workbench/App.tsx`（留 NSH-35）、NSH-33 写域、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- 未读取或输出 `/Users/glow/.zeron` 内私密文件。

## 建议后续（R7 / NSH-35）

1. 桌面冲刺 95%：仅需针对性微调桌面预览条图标/胶囊字距与 `PtiloTopBarShapeToggleStrip` 芯片内边距（预计可再补回 4–5pp）。
2. 移动端：`293pt` 下如需对齐视觉排布，可将 `Tab 样式` / `气泡摆位` 在 `< 340pt` 窄屏切换为纵向堆叠并收紧顶部标题右侧 `恢复默认` 留白（不复刻 Flutter 的 8.5px 溢出条纹）。
3. `nsh/workbench/App.tsx` 配置驱动接线仍按既定分工留给 `NSH-35` 串行合入。
