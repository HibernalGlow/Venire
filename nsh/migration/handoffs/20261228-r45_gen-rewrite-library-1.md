# R45 Handoff — `library/` 前 12 个 `.gen.tsx` 原地重写

- **任务编号**：`V28-GEN-REWRITE-LIBRARY-1-R45`
- **日期**：2026-12-28
- **状态**：代码重写与静态/TS 校验通过（待真实 Flutter 基线与 4 联图视觉对比，**不**标为 `VERIFIED`）
- **写边界遵守**：
  - 仅修改 `nsh/packages/venire-ui/src/components/library/` 字母序前 12 个 `.gen.tsx` 文件
  - 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
  - 未执行 `git commit`

## 重写前后对照表

| 文件 | 原行数 | 新行数 | `⟦nX⟧` | `props.scope?.` | `key="index"` | `bulk_emit` | 硬编码 Hex | `missing` 导出 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `ptilo_bookmark_mirror_panel.gen.tsx` | 100 | 234 | 5 → 0 | 28 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_bookmark_organize_sheet.gen.tsx` | 188 | 446 | 36 → 0 | 74 → 0 | 7 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_curation_batch_add_dialog.gen.tsx` | 53 | 140 | 3 → 0 | 12 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_curation_folders_view.gen.tsx` | 237 | 416 | 15 → 0 | 59 → 0 | 4 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_following_filter_sheet.gen.tsx` | 153 | 273 | 3 → 0 | 37 → 0 | 2 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_following_layout_button.gen.tsx` | 23 | 63 | 1 → 0 | 7 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_following_quick_filter_strip.gen.tsx` | 72 | 310 | 1 → 0 | 23 → 0 | 3 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_following_user_rail.gen.tsx` | 70 | 333 | 4 → 0 | 17 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_following_view.gen.tsx` | 166 | 432 | 4 → 0 | 42 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_keep_view.gen.tsx` | 102 | 336 | 7 → 0 | 29 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_library_and_following_views.gen.tsx` | 181 | 404 | 7 → 0 | 64 → 0 | 2 → 0 | 1 → 0 | 0 | `[]` |
| `ptilo_library_filter_and_grid.gen.tsx` | 62 | 277 | 2 → 0 | 22 → 0 | 0 → 0 | 1 → 0 | 0 | `[]` |
| **合计** | **1,407** | **3,664** | **88 → 0** | **414 → 0** | **18 → 0** | **12 → 0** | **0** | **45/45 保留** |

## 关键功能还原点

- **主题与组件体系**：全部 12 个文件改用 `useVenireExpressiveTheme()`（`../expressive/expressive_theme`）动态语义色与 `nsh-m3@0.3.3`（`Button`、`Card`、`IconButton`），零硬编码 hex、零 `numberOfLines`、零内联 `<svg>`。
- **书签与策展（文件 1–4）**：`ptilo_bookmark_mirror_panel`、`ptilo_bookmark_organize_sheet`（Local/Agent/Audit 三标签页）、`ptilo_curation_batch_add_dialog`、`ptilo_curation_folders_view`（文件夹卡片、封面占位、新建/编辑/删除与详情弹窗）均替换为强类型 props 与真实回调。
- **关注流（文件 5–9）**：
  - `ptilo_following_filter_sheet` 与 `ptilo_following_layout_button`（瀑布流/信息流切换按钮）。
  - `ptilo_following_quick_filter_strip`：支持 `groupAndArtists` / `artistsOnly` / `restrictTabs` / `quickToggles` / `none` 五种模式、按画师分组/仅看未收藏/隐藏 AI 开关、全部/公开/悄悄筛选、画师头像徽标（`count > 1` 显示角标，`>99` 显示 `99+`）与自定义按钮。
  - `ptilo_following_user_rail`：横向画师筛选轨道（`按画师分组` + `全部 (N)` + 画师头像计数芯片）与 `PtiloGroupedArtistSocialCard` 画师近期作品横向预览卡。
  - `ptilo_following_view`：整合媒体透镜标签（全部/插画·漫画/小说）、筛选按钮、快捷条、布局切换、自定义横幅（随机换形/重置默认/完成）、空态/登录引导、分组画师卡片列表、复用 `discover/` 的瀑布流/信息流视图与底部加载更多按钮。
- **本地留存与书库（文件 10–12）**：
  - `ptilo_keep_view`：独立本地留存画廊，支持搜索与清空、排序（最新留存/最早留存/按热度/评分）、站点锁徽标、多选模式与批量选择条、全部下载按钮及空态引导。
  - `ptilo_library_and_following_views`：支持 0–9 分区切换、布局切换、搜索框、排序、标签筛选芯片、镜像同步回调与复用 `ptilo_library_filter_and_grid` 的选择条与网格区。
  - `ptilo_library_filter_and_grid`：多选切换按钮、批量选择栏（全选/清空/完成）与空态重置/瀑布流-信息流切换网格（支持可选移除角标回调）。

## 校验结果

1. **静态卫生审计**（`python3` 脚本扫描 12 个文件）：
   - 退出码：`0`
   - 输出：`TOTAL_LINES=3664 ALL_OK=True`（单文件最大 446 行 `<= 1000`，`ph=0`、`bulk=0`、`scope=0`、`keyIdx=0`、`hex=0`、`nl=0`、`svg=0`、`missing=[]`）
2. **TypeScript 类型检查**：
   - 命令：`npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 12 个目标文件）
   - 退出码：`0`
   - 输出：`ZERO_TS_ERRORS_IN_R45_FILES`

## 未完成与阻塞说明

- 真实 Flutter 基线截图与 `nsh/migration/tools/compare_parity.py` 4 联图对比尚未执行，需在具备真实 Flutter/NSH 同尺寸同主题同状态截图基线后补齐。
- 按规范未将本批组件标记为 `VERIFIED`。
