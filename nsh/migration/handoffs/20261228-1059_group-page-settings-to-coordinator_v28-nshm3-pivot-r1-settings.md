---
id: 20261228-1059_group-page-settings-to-coordinator_v28-nshm3-pivot-r1-settings
from: group-page-settings
to: coordinator
task: V28-NSHM3-PIVOT-R1-SETTINGS
type: handoff
status: open
created: 2026-12-28 10:59
---

## 摘要

已停止在 `PtiloSettingsPage.tsx` 内新增或扩写任何手搓通用 Material 3 基础组件；保留 R3 全部已有代码与 9 组验证证据（未提交、未修改 `App.tsx`/`theme.json`/`index.ts`/`vendor/`/`flutter/`/`ledger/`）。以下为基于 `docs.rs/nsh-m3/latest/nsh_m3/` 实测导出清单完成的 `PtiloSettingsPage` → `nsh-m3` 映射与阻塞报告。

> 说明：`docs.rs/nsh-m3/latest/nsh_m3/` 页面索引显示导出清单为 `0.1.0` 快照；正式接入时请以 `nsh add nsh-m3` 锁定 **`0.3.3`**（`nsh-core ^0.11.1`、`nsh-base ^0.11.1`）后的实际 `.d.ts` / Rust 导出为准复核 props 签名。

## 1. 可直接由 `nsh-m3` 替换 / 复用的组件矩阵

| 当前 `PtiloSettingsPage.tsx` 手搓/局部实现 | 目标 `nsh-m3` 组件 | 迁移策略 |
| --- | --- | --- |
| `renderCollapsedRail()` 窄轨（64px） | `NavigationRail` / `NavigationRailItem` | **替换**（`nsh-m3` 内置折叠 `80dp` / 展开 `240dp` 与弹簧高亮胶囊；注意与原版 `60px`/`64px` 宽度差异） |
| 顶部搜索框 (`<Input>`) | `SearchBar`（+ 可选 `SearchView`） | **替换** |
| 详情顶部 `引线 | 画布 | 列表` 视图模式切换 | `ButtonGroup` + `ButtonGroupItem` (`Connected`) | **替换** |
| `Pill`（单选互斥选项组） | `ButtonGroup` + `ButtonGroupItem` (`Connected`) | **替换** |
| `Chip`（布尔开关/过滤标签） | `Chip` (`Filter`) | **替换** |
| `Card`（设置区块容器） | `Card` (`CardVariant`) | **替换**（暗色 Calm M3E 卡片表面色 `#1F231A` 通过 `ThemeProvider` / `theme` 统一注入） |
| `Stepper`（圆角/列宽/间距/超时/并发步进） | `Slider`（含 5 种尺寸预设与浮动值提示）+ `IconButton` 微调 | **包裹**（`nsh-m3` 无内置 `Stepper`，用 `Slider` 或 `[IconButton(-), value, IconButton(+)]` 组合） |
| 列表行（`App API`、`OAuth`、5 张权限行） | `List` + `ListItem` (`Segmented`) | **替换**（自带 M3E 分段圆角形变） |
| 状态角标（`3P`、`AI`、`×3`、`无需申请`） | `Badge` | **替换** |
| `fushiMedia` 流媒体 URL 输入框 | `TextField` (`Outlined`) | **替换** |
| 主操作按钮（「加载并播放」「打开顶栏定制面板」） | `Button` / `IconButton` | **替换** |
| 详情页顶部栏 / 工具栏 | `AppBar` / `Toolbar` | **按需复用** |
| 分割线 | `Divider` | **替换** |
| 通用图标 | `Icon`（`md_icons` / `MaterialSymbol`） | **复用**（仅品牌/自定义矢量保留 `VenireGlyph`） |
| 主题切换过渡 | `ThemeReveal` / `ThemeToggleButton` | **复用**（由宿主统一接入） |

## 2. 必须保留的领域特有逻辑（不迁入 `nsh-m3`）

- `PTILO_SETTINGS_SECTIONS`（20 项 Ptilo 设置目录、中英文关键词搜索、与 Dart 真源一一对应的 `headerTitle`/`subtitle`/`badge`）。
- **`freyaSharedStore` 单一真源读写与重载恢复**（严禁另建第二套配置存储）。
- **`CalloutLeaderLines` `<Canvas>` 贝塞尔曲线引线与锚点**（Expressive Bento `callout` 专属能力，`nsh-m3` 无对应组件）。
- **`BentoCardVisual` 缩略预览**（`cards` 2×2 拼图、`theme` 三色圆簇、`reader` `Aa`+3×3 点阵、`navigation` Dock 预览、`gestureCommands` `<Canvas>` S 曲线）。
- **各分区实时预览舞台**（`appearance` 悬浮居中卡片、`cards` 作品卡预览、`network` 三态连接卡 + 橄榄绿横幅、`fushiMedia` 实时画面视口占位、`navigation` `Rossi / Ptilo` 切换与双色预览卡）。
- **Venire 双主题映射**：`Calm M3E`（`ptiloSage`，校准表面色 `#11140E` / `#1E211A` / `#1F231A` / `#33362E`）与 `Energy` 双主题需在宿主层统一映射进 `nsh-m3` `ThemeProvider` / `theme`。

## 3. 精确 API 缺失 / 兼容注意与阻塞

1. **当前阻塞**：`nsh-m3` 尚未声明/锁定在 `nsh/workbench/nsh.json`、`Cargo.toml` 及独立验证目录 `nsh/migration/screenshots/group_page_settings/nsh.json` 中（本地 `~/.cargo/registry/src` 亦无缓存）。需由 `coordinator`/集成步先执行 `nsh add nsh-m3` 锁定 `0.3.3`（或回退 `0.3.0`）并验证构建。
2. **已知组件缺口与最小适配层**：
   - **无 `Stepper` / 数值胶囊拖动条（`PtiloExpressiveScrubPill`）**：最小适配层 = 用 `nsh-m3` `Slider` 或轻量组合 `[IconButton, Text, IconButton]` 承载，不另造通用基础控件。
   - **无 `VenireSettingsLivePreview` / 引线叠加层**：保留 `CalloutLeaderLines` `<Canvas>` 作为领域组件包裹在 `nsh-m3` `Card` 外层。
   - **`NavigationRail` 折叠宽度为 `80dp`**：与原版 Ptilo/Flutter 实测 `60px` 外侧栏存在 `20dp` 宽度差；接入时需由宿主确认视觉对齐口径（使用标准 `80dp` 或薄覆写样式）。
   - **文档索引版本差**：`docs.rs/nsh-m3/latest/nsh_m3/` 索引当前展示 `0.1.0`，待锁入 `0.3.3` 后需复核 `ThemeProvider` / `theme` 与 `ButtonGroupItem` 的确切 props。

## 4. 下一步建议（解除阻塞后）

- 在 `nsh/workbench` 与 `group_page_settings` 统一锁入 `nsh-m3@0.3.3` 后，本组可将 `PtiloSettingsPage.tsx` 内的 `Pill`/`Chip`/`Card`/`ListItem`/`SearchBar`/`NavigationRail`/`Badge`/`TextField` 全部切到 `nsh-m3` 原生导出，仅保留上述领域预览舞台与 `CalloutLeaderLines`，并重跑 `nsh check/build/test` 与 9 组 `compare_parity.py`。
