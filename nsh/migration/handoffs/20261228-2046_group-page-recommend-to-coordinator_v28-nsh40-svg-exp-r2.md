# [V28-NSH40-SVG-EXP-R2] 5 个共享组件原始 `<svg>` 替换为 `nsh-m3/icons/rounded` URI 常量

- **发件组**：`group-page-recommend`
- **收件方**：`coordinator`
- **任务**：按 NSH-40 巡检报告，将 5 个共享组件中的全部 16 处原始 `<svg>` 字符串替换为 `nsh-m3/icons/rounded` URI 常量导入
- **时间**：`2026-12-28 20:46`

## 改动文件与映射清单（共 16 处原始 `<svg>` 全部清除）

| 文件 | 替换处数 | 原始常量 / 键 | `nsh-m3/icons/rounded` 导出名 | 仓内交叉核对状态 |
| --- | :---: | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx` | 2 | `DEFAULT_THUMB_ICON_SVG` → `DEFAULT_THUMB_ICON_URI` | `ADD_CIRCLE` | 待总控无沙箱环境复核 |
| | | `CLOSE_ICON_SVG` → `CLOSE_ICON_URI` | `CLOSE` | 已核对（`PtiloLibraryPage.tsx`） |
| `nsh/packages/venire-ui/src/components/expressive/VenireTriCheckbox.tsx` | 2 | `TRI_STATE_ICONS.include` | `CHECK` | 已核对（`PtiloLibraryPage.tsx` / `PtiloDiscoverPage.tsx` / `PtiloSearchTypeSwitcher.tsx`） |
| | | `TRI_STATE_ICONS.exclude` | `REMOVE` | 待总控无沙箱环境复核 |
| `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx` | 1 | `CHECK_ICON_SVG` | `CHECK` | 已核对 |
| `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx` | 1 | `CLOSE_ICON_SVG` | `CLOSE` | 已核对 |
| `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx` | 10 | `"⌂"` | `HOME` | 待总控无沙箱环境复核 |
| | | `"◇"` | `EXPLORE` | 已核对（`PtiloDiscoverPage.tsx`） |
| | | `"⌕"` | `SEARCH` | 已核对（`PtiloLibraryPage.tsx` / `PtiloRecommendPage.tsx` / `PtiloDiscoverPage.tsx`） |
| | | `"☺"` | `PERSON` | 已核对（`PtiloLibraryPage.tsx` / `PtiloMePage.tsx` / `PtiloDiscoverPage.tsx`） |
| | | `"⚙"` | `SETTINGS` | 已核对（`PtiloLibraryPage.tsx` / `PtiloMePage.tsx` / `PtiloDiscoverPage.tsx`） |
| | | `"⋯"` | `MORE_HORIZ` | 已核对（`PtiloRecommendPage.tsx`） |
| | | `"✓"` | `CHECK` | 已核对 |
| | | `"▤"` | `VIEW_AGENDA` | 已核对（`VenireWidgetInspector.tsx` / `ConnectedSettingsToolbar.tsx`） |
| | | `"▣"` | `DASHBOARD` | 已核对（`VenireWidgetInspector.tsx`） |
| | | `"□"` | `CROP_SQUARE` | 已核对（`VenireWidgetInspector.tsx` / `ConnectedSettingsToolbar.tsx`） |

说明：
- `ConnectedButtonGroup.tsx:86` 仅保留 `icon.trimStart().startsWith("<svg")` 运行时判断分支以兼容外部调用方传入 SVG 字符串，组件自身已无任何 `<svg>` 字面量。
- 5 个目标文件经 `grep -rn "<svg"` 确认零残留原始 `<svg>` 定义。

## 验证命令与退出码

1. **`grep` 核对 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`**：
   - `exit_code=0`，但 `stderr: grep: /Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts: Operation not permitted`（沙箱未放行 `~/.nsh` 目录）。
   - `client:grep_search` 访问同路径返回 `Access denied by sandbox`。
2. **临时将 5 个文件加入 `group_page_recommend/tsconfig.json` 运行 `nsh check --offline`**：
   - `exit_code=1`
   - **仅**出现 16 条 `TS2305: Module '"nsh-m3/icons/rounded"' has no exported member '...'`（包含仓内其他页面已稳定使用的 `CHECK`/`CLOSE`/`SEARCH`/`PERSON`/`SETTINGS` 等全部同样报 `TS2305`），根因是 `nsh/workbench/.nsh/types/nsh-m3/icons/rounded.d.ts` 通过 `export * from "/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded"` 重导出，沙箱内 `tsc` 无法读取该绝对路径。
   - **零其他类型错误**（无语法错误、无 prop 类型不匹配、无缺失其他模块）。
3. **还原 `group_page_recommend/tsconfig.json` 后重跑 `nsh check --offline`**：
   - `exit_code=0`（`✓ No type errors in .`）。

## 边界与阻塞

- **未修改**：`expressive/index.ts`、`App.tsx`、`pages/`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未提交**：未执行 `git commit`。
- **需总控在无沙箱环境复核一项**：请在可读取 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 的环境中跑一次类型检查，重点确认上述 3 个仓内尚未出现过的标准名 `ADD_CIRCLE`、`REMOVE`、`HOME` 是否原样导出（其余 10 个导出名已在仓内页面与组件中核对使用）。
