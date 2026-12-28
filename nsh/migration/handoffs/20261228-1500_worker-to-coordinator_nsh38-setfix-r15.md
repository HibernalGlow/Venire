# Handoff: NSH-38 Settings Parity Fix (R15)

- **Date**: 2026-12-28 15:00
- **Round**: `V28-NSH38-SETFIX-R15`
- **From**: worker (`group-customization-systems`)
- **To**: coordinator
- **Reference**: `nsh/migration/handoffs/20261228-1418_group-feed-masonry-parity-to-coordinator_nsh38-set-parity-r14.md`
- **Status**: READY_FOR_LOCAL_VERIFY（已按 R14 清单修改 `PtiloSettingsPage.tsx`，待本机 / Zeron 补跑 `nsh check --offline` 与四联图复拍）

## 改动文件清单

1. **修改** `nsh/workbench/pages/PtiloSettingsPage.tsx`（**972 行**，`<= 1000` 行；**零硬编码绿色**）
   - **P1（移动设置首页 `settings-index.png`）**：
     - 默认无搜索词时由等高双列改为**不等高双列 Bento 错落排版**（左列首卡 `cards` 启用 `heroTall`，内部微缩图高度升至 `116px`；右列 `theme` 下方紧贴 `reader`），搜索态仍保留整齐 2 列 wrap 网格，并抽出复用 `tile(...)` 函数保持代码精简。
     - 搜索框占位符由 `搜索设置（主题、画框、WebDAV、手势…）` 收紧为 `搜索设置：主题、画框、WebDAV、手势`，缓解窄屏末尾裁切。
   - **P2（桌面外观设置 `settings-appearance.png`）**：
     - 实时预览卡头部补齐 macOS 红黄绿交通灯圆点（`#FF5F57` / `#FEBC2E` / `#28C840`），预览高度 `116` → `126`。
     - 右侧 `详情布局与工具区` 补齐二级入口：`缩略图底栏`（Chip）与 `详情组件设置`（Pill → 跳转 `navigation`）；`垃圾评论过滤` 卡片补齐 `弹幕控制抽屉`（Pill）。
     - 桌面端详情头部在 `引线 / 画布 / 列表` 左侧补齐 `定制布局`（接 `onOpenTopBarCustomizer`）与 `换形`（切换 `appearance.shapeMorphEnabled`）胶囊按钮。
   - **零硬编码绿色清理（全部改为 `tc()` / `scheme()` 语义 token）**：
     - `browse` / `backup` 的 `accent: "#8FA382"` → `"primary"`
     - `permissions` 的 `cardBg: "#1F261B"` → `"primaryContainer"`
     - `BentoCardVisual` 中 `cards` 占位块 `withAlpha("#8FA87B", 0.55)` → `withAlpha(pri, 0.44)`
     - `renderCards` / `renderNavigation` 中 `#171916` / `#171B16` → `tc().surfaceContainerLow`
     - `renderDownload` / `renderNavigation` 中 `accent="#8FA382"` → `accent={tc().primary}`
     - `renderFushiMedia` 中 `#33362E` / `#DCE3D3` / `#E8F0DF` / `#BFC8B4` → `tc().surfaceContainerHigh` / `tc().onSurface` / `tc().onSurfaceVariant`

## 命令与退出码

- `nl -ba PtiloSettingsPage.tsx | grep -E ...` → `exit 0`
- Python 替换 + 行数与硬编码绿色校验 → **`exit 0`**（输出：`lines=972 remaining_hardcoded_greens=[]`）
- `date "+%Y%m%d-%H%M"` → `exit 0`（输出：`20261228-1500`）

## 阻塞与待办

- **阻塞**：本轮执行环境默认 `PATH` 无 `nsh` CLI，未在本地重跑 `nsh check --offline` 与 `group_page_settings` 四联图复拍。
- **下一步**：请 coordinator / 本机在 `nsh/workbench` 跑 `nsh check --offline` 与 Settings 截图对比，确认 `settings_appearance_desktop`（目标 MAE < 16.30）及 `settings_index_mobile`（目标 MAE < 37.44）改善幅度。

## 约束遵守确认

- 仅修改 `nsh/workbench/pages/PtiloSettingsPage.tsx` 与新增本只追加 handoff md。
- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
