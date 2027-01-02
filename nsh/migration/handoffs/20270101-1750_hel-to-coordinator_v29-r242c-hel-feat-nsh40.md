# Handoff — NSH-40 跨页小细节缺陷巡检与修复（R242C）

- **任务标记**：`[V29-R242C-HEL-FEAT-NSH40]`
- **From**：`hel`（`group-polish-audit`）
- **To**：`coordinator`
- **关联卡片**：`NSH-40`（`ordinal: 40000`，`status: In Progress`，`assignee: group-polish-audit`）
- **状态**：`PARTIAL`（5 个 `venire-ui` 目标组件完成静态缺陷巡检与最小修复；实测捕获并修复 `ptilo_search_preset_fields.tsx` 两处真实运行时崩溃（`nsh` 无 `TextInput` 导出、`Array.map` 中 `idx()` 误作函数调用）及 `PtiloShaftMetricPill.tsx` 省略号裁切缺陷；已在独立 Paseo 终端跑通 `nsh test --target macos --offline` `2/2 passed` 并产出 4 张 macOS Retina 原图与 4 张四联对照图；因独立组件聚合展示页 vs Flutter 整页基准存在构图差异，未达到整页 `>=95%` 门禁，严禁标为 `VERIFIED`）
- **日期**：`2027-01-01`（`glow-air` 本地时间 `2027-01-02 09:50`）

## 1. 全仓巡检基线（830 个 `.ts/.tsx` 文件）

扫描范围：`nsh/packages/venire-ui/src/components` 与 `nsh/workbench/pages`。

- **内联 `<svg>` / `data:image/svg+xml`**：0 实际资产（11 处命中中 10 处为测试断言 `not.toContain("<svg")`，1 处为 `ConnectedButtonGroup.tsx:94` 守卫判断）
- **JSX `numberOfLines={...}` 错误写法**：**0**
- **`style.numberOfLines`**：手写 **57** 处、`.gen.tsx` **0** 处
- **Unicode 伪图标与硬编码色值**：定位并选取 5 个干净且无并发冲突的 `venire-ui` 文件完成本轮修复

## 2. 本轮修改的 5 个 `venire-ui` 文件

1. `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftMetricPill.tsx`
   - 将 8 处硬编码色值（`#1E3A5F` / `#D3E3FD` / `#2B303A` / `#E6E9EF` / `#041E49` / `#A3A8B2` / `#5B606B`）全部替换为 `useVenireExpressiveTheme()` 语义令牌（`primaryContainer` / `onPrimaryContainer`、`surfaceContainerHighest` / `onSurfaceVariant`）。
   - 补齐 `borderCurve: "continuous"`。
   - **视觉核验二次修复**：在 pill `<Text>` 补齐 `flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis"`，修复长指标文本在 `row` flex 内直接贴边截断而未显示 `...` 的问题（复拍截图确认已正确显示 `"超长指标文本单行省略..."`）。

2. `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`
   - 为 `zh` 与 `jp` 两个 `<Text>` 补齐 `numberOfLines: 1`（与其 docstring `"1 line ellipsis"` 契约一致）。
   - 实测截图确认长标题正确单行省略：`"原创风景・超长标签名截断验..."`。

3. `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_pixiv_toolbar.tsx`
   - 引入 `Icon` / `IconSource` 及 `nsh-m3/icons/rounded`（`CLOSE`、`FILTER_ALT`、`KEYBOARD_ARROW_DOWN`、`SORT`）。
   - `Tree__PixivResultToolbar__ribbonPill` 补齐 `icon?: IconSource`、`borderCurve: "continuous"`、label `numberOfLines: 1, textOverflow: "ellipsis"`，下拉 `▾` 替换为 `<Icon source={KEYBOARD_ARROW_DOWN} size={14} color={fg()} />`。
   - 筛选胶囊 `iconGlyph="≡"` 替换为 `icon={FILTER_ALT}`；排序胶囊 `iconGlyph="⇅"` 替换为 `icon={SORT}`。
   - `activeMediaLabel` 与可移除 `chips` 的字面 `×` 替换为 `trailingIcon={<Icon source={CLOSE} size={14} ... />}`；结果计数标题补齐 `numberOfLines: 1, textOverflow: "ellipsis"`。

4. `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_preset_fields.tsx`
   - 引入 `Icon` / `IconSource` / `TextField`（来自 `nsh-m3`）及 `CLOSE` / `EDIT`（来自 `nsh-m3/icons/rounded`）。
   - `leadingGlyph="✎"` 替换为 `leadingIcon={EDIT}`；清空按钮、标签 chip、附加站点 pill 的字面 `×` 全部替换为 `<Icon source={CLOSE} ... />`；标签 chip 文本补齐 `numberOfLines: 1, textOverflow: "ellipsis"`。
   - **实测捕获并修复真实崩溃 Bug #1**：原第 8 行 `import { ..., TextInput, ... } from "nsh"` 在 NSH 0.11.1 编译报错 `` `nsh` has no export `TextInput` ``，已改为 `nsh-m3` 的 `TextField`（`onValueChange`）。
   - **实测捕获并修复真实崩溃 Bug #2**：原 `tags().map((tag, idx) => ...)` 中误将 `idx` 写作 `idx()`，运行时抛出 `not a function`，已修复为 `idx`。

5. `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_menus.tsx`
   - 引入 `Icon` 与 `CHECK`（来自 `nsh-m3/icons/rounded`）。
   - `sortMenu` 与 `ratingMenu` 选中项的字面 `✓ ` 前缀替换为 `leadingIcon={checked() ? <Icon source={CHECK} size={14} color={theme().colors.onSecondaryContainer} /> : undefined}`。

## 3. 执行通道与验证命令

- **Zeron CLI 检查**：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`）。
- **Zeron `run_command` 阻塞**：`zeron tool call run_command --stdin` 返回 `exit 1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）。
- **沙箱直跑阻塞**：`nsh test --target macos --offline` 无网络时报错 `cannot start a dev server: Operation not permitted`；带本地网络时受 GUI XPC 隔离阻塞（`IORegisterForSystemPower failed / com.apple.hiservices-xpcservice Connection Invalid`）。
- **Paseo 专用会话回退验证（成功）**：按 `user:paseo-cli` 创建独立会话 **NSH-40 R242C Polish Verification**（终端 `nsh40-r242c`），执行：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh40R242cPolishParity.test.tsx
  ```
- **实测结果**：`R242C_FINAL_EXIT=0`
  - `R242C_DESKTOP_TEXTS_COUNT: 57`
  - `R242C_DESKTOP_ERRORS: []`
  - `NSH-40 R242C Desktop 1280x800: Dark & Light polish screenshots`（`927ms`）✓
  - `NSH-40 R242C Mobile 390x844: Dark & Light polish screenshots`（`728ms`）✓
  - `2 tests: 2 passed, 0 failed (1.7s)`

## 4. 独立 Harness 与原始截图

Harness 目录：`nsh/migration/screenshots/r242c_hel_nsh40/`
- `App.tsx`
- `nsh.json`
- `nsh-m3.shim.tsx`（含响应式 `Button` / `TextField` / `Icon` `edit` 绘制）
- `nsh-m3-icons.shim.ts`（含 `EDIT`）
- `Nsh40R242cPolishParity.tsx`
- `Nsh40R242cPolishParity.test.tsx`

原始截图（macOS Retina 实测采集）：
- `nsh/migration/screenshots/r242c_hel_nsh40/nsh/desktop_dark_1280x800.png`
- `nsh/migration/screenshots/r242c_hel_nsh40/nsh/desktop_light_1280x800.png`（注：本地 shim 内 `TextField` 文本色在浅色切暗后受 `nsh` 静态求值限制仍偏浅，非生产 `nsh-m3` 问题）
- `nsh/migration/screenshots/r242c_hel_nsh40/nsh/mobile_dark_390x844.png`
- `nsh/migration/screenshots/r242c_hel_nsh40/nsh/mobile_light_390x844.png`

## 5. 四联对照图与实测 MAE / Match(<=12)

命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`

| 对照项 | 四联图路径 | 退出码 | MAE | Match(<=12) | 备注 |
| --- | --- | ---: | ---: | ---: | --- |
| Desktop Dark vs `search-filter.png` | `nsh/migration/screenshots/r242c_hel_nsh40/compare/desktop_dark_vs_search_filter.png` | `0` | `20.96` | `59.0%` | 组件聚合展示页 vs 整页基准 |
| Desktop Dark vs `search-edit.png` | `nsh/migration/screenshots/r242c_hel_nsh40/compare/desktop_dark_vs_search_edit.png` | `0` | `22.65` | `49.6%` | 组件聚合展示页 vs 整页基准 |
| Desktop Dark vs `discover-recommend.png` | `nsh/migration/screenshots/r242c_hel_nsh40/compare/desktop_dark_vs_discover_recommend.png` | `0` | `86.55` | `17.2%` | 组件聚合展示页 vs 整页基准 |
| Mobile Dark vs `search-edit.png` | `nsh/migration/screenshots/r242c_hel_nsh40/compare/mobile_dark_vs_search_edit.png` | `0` | `35.71` | `44.5%` | 组件聚合展示页 vs 整页基准 |

## 6. 环境状态与合规核验

- **磁盘空间**：`/System/Volumes/Data` 可用 `4.0Gi`（未触发 `no space left on device`）。
- **边界遵守**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.lock`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰并行任务脏文件、Telegram 或 Quill 会话。
- **剩余待办**：待协调者在 `nsh/workbench` 统一对齐 `nsh` 与 `nsh-m3` 版本后，补跑整页级 `>=95%` 像素对照；并在后续轮次继续清理剩余 17 个硬编码色值较密集文件及 Unicode 伪图标候选。

`[V29-R242C-HEL-FEAT-NSH40]`
