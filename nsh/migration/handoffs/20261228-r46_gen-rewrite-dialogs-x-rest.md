# R46 Handoff: 【V28-GEN-REWRITE-DIALOGS-X-REST-R46】

- **时间**：2026-12-28
- **状态**：`PARTIAL`（13/13 文件原地重写、重命名并完成静态校验 `OK`；离线沙盒无法运行 `tsc` / `nsh check`，需宿主机复跑验证）
- **范围**：
  - `nsh/packages/venire-ui/src/components/dialogs/` 字母序**后 6 个** `.gen.tsx` → `.tsx`
  - `nsh/packages/venire-ui/src/components/x/`（含子目录）字母序**后 7 个** `.gen.tsx` → `.tsx`
- **冲突与引用核查**：
  - 13 个目标文件同目录均无同名 `.tsx` 冲突；
  - `nsh/` 全仓搜索 `import`/`export` 引用结果：`0` 条命中（无需修改外部引用，未触碰任何 `*.gen.ts` Rust RPC 绑定）。
  - `dialogs/ptilo_stats_widgets.gen.tsx` 在 R45 已完成强类型重写，本轮保留其真实实现并重命名为 `ptilo_stats_widgets.tsx`。

## 重写与重命名明细（13/13 `[OK]`）

| 新文件路径（旧 `.gen.tsx` 已删除） | 行数（前 → 后） | 消除 `⟦nX⟧` | 消除 `props.scope` | 消除空 `<View />` | 消除 `key="index"` | 保留导出数 | 静态校验 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `dialogs/ptilo_stats_widgets.tsx` | 239 → 239 | 0 | 0 | 0 | 0 | 10 | OK（R45 已重写，仅重命名） |
| `dialogs/ptilo_tag_action_menu.tsx` | 14 → 97 | 0 | 1 | 0 | 0 | 1 | OK |
| `dialogs/ptilo_unified_collection_filter_content.tsx` | 228 → 202 | 20 | 67 | 25 | 3 | 3 | OK |
| `dialogs/ptilo_unified_collection_filter_sheet.tsx` | 44 → 81 | 1 | 7 | 3 | 2 | 2 | OK |
| `dialogs/ptilo_utility_views.tsx` | 122 → 179 | 10 | 36 | 16 | 3 | 4 | OK |
| `dialogs/ptilo_web_challenge_dialog.tsx` | 103 → 107 | 5 | 22 | 17 | 1 | 2 | OK |
| `x/ui/x_dm_view.tsx` | 122 → 204 | 3 | 30 | 14 | 0 | 3 | OK |
| `x/ui/x_lists_view.tsx` | 156 → 230 | 9 | 43 | 12 | 0 | 5 | OK |
| `x/ui/x_notifications_view.tsx` | 48 → 91 | 3 | 14 | 3 | 0 | 1 | OK |
| `x/ui/x_post_card.tsx` | 195 → 244 | 20 | 74 | 15 | 2 | 7 | OK |
| `x/ui/x_post_detail_view.tsx` | 189 → 209 | 19 | 55 | 20 | 5 | 6 | OK |
| `x/ui/x_post_media_gallery.tsx` | 113 → 72 | 2 | 15 | 14 | 0 | 3 | OK |
| `x/ui/x_user_profile_view.tsx` | 134 → 134 | 9 | 45 | 18 | 1 | 2 | OK |
| **合计** | **1,707 → 2,089** | **101** | **409** | **157** | **17** | **49** | **13/13 OK** |

## 静态审计与边界遵守

- Python 静态审计（退出码 `0`）：`ALL_OK=True`，单文件最大 `244` 行（`<= 1000`）。
- 全部 13 个文件：`gen=0`、`ph=0`、`scope=0`、`emptyView=0`、`keyIdx=0`、`hex=0`、`svg=0`、`oldGen=False`、`bal=True`。
- 全部使用 `nsh-m3` 原语（`Avatar`, `BottomSheet`, `Button`, `Card`, `Chip`, `Dialog`, `Divider`, `IconButton`, `LinearProgressIndicator`, `Menu`, `MenuItem`, `Switch`, `TextField`）及 `useVenireExpressiveTheme()` 动态语义色。
- 未执行 `git commit`；未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 宿主机复跑验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire
npx tsc --noEmit -p nsh/workbench/tsconfig.json 2>&1 | grep -E "components/(dialogs|x/ui)/"
cd nsh/workbench && nsh check --offline
```
