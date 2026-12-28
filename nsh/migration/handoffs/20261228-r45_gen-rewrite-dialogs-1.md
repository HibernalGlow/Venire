# V28-GEN-REWRITE-DIALOGS-1-R45 — `components/dialogs/` 前 12 个 `.gen.tsx` 原地重写

- **日期**: 2026-12-28
- **状态**: `In Progress` / `PARTIAL`（本机沙盒中 `/Users/glow/.local/bin/nsh` 不可用，Zeron IPC 未监听 `127.0.0.1:27654`，未采集运行态截图与四联图 MAE；已完成全部 12 个文件源码重写、静态审计与 `tsc --noEmit` 校验）
- **禁区核查**: 未执行 `git commit`，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`。

## 1. 重写清单（按字母序前 12 / 17）

| # | 文件 | 重写前 | 重写后 | 消除 `⟦nX⟧` | 保留导出数 |
|---:|---|---:|---:|---:|---:|
| 1 | `ptilo_booru_and_filter_dialogs.gen.tsx` | 88L | **255L** | 9 | 5 |
| 2 | `ptilo_booru_diag_and_tag_tools.gen.tsx` | 110L | **186L** | 9 | 4 |
| 3 | `ptilo_dock_customization_dialog.gen.tsx` | 74L | **115L** | 3 | 3 |
| 4 | `ptilo_expressive_datetime_range_dialog.gen.tsx` | 239L | **232L** | 15 | 9 |
| 5 | `ptilo_extra_dialogs.gen.tsx` | 231L | **348L** | 26 | 6 |
| 6 | `ptilo_extra_pages_and_panes.gen.tsx` | 246L | **179L** | 20 | 4 |
| 7 | `ptilo_feature_dialogs.gen.tsx` | 246L | **274L** | 39 | 5 |
| 8 | `ptilo_feed_density_popover.gen.tsx` | 194L | **189L** | 35 | 7 |
| 9 | `ptilo_layout_density_sheet.gen.tsx` | 58L | **49L** | 4 | 1 |
| 10 | `ptilo_mirror_filter_dialog.gen.tsx` | 40L | **82L** | 3 | 1 |
| 11 | `ptilo_multi_priority_sort_editor.gen.tsx` | 132L | **176L** | 7 | 5 |
| 12 | `ptilo_stats_widgets.gen.tsx` | 257L | **239L** | 19 | 10 |
| — | **合计** | **1,915L** | **2,324L** | **189** | **60** |

## 2. 校验结果

- **行数上限**：全部 12 文件严格 `<= 1,000` 行（最大 348L）。
- **静态规范扫描**：`⟦nX⟧`、`bulk_emit.py`、`key="index"`、`props.scope?`、`#hex`、`numberOfLines`、`<svg`、`data:image/svg`、`onErrorContainer`、`errorContainer`、`useContext`、`colors.scrim` → **`ZERO_VIOLATIONS`**。
- **TypeScript 校验**（`tsc --noEmit -p nsh/workbench/tsconfig.json`，过滤 `components/dialogs/` 及环境级 `nsh-m3/icons/rounded` paths 噪音）：**`ZERO_R45_TSC_ERRORS`**。
- **主题与组件规范**：全部 12 文件均使用 `nsh-m3` 语义组件与 `useVenireExpressiveTheme()` 动态语义色，无硬编码旧色值，完整保留原有 60 个 `Tree_*` 导出名。

## 3. 阻塞与后续步骤

- `zeron status`：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
- `dialogs/` 剩余 5 个 `.gen.tsx`（第 13–17 个）待下一轮重写。
- 待 IPC / 宿主机终端恢复后，补充独立 harness 并行采集 Flutter 与 NSH 同尺寸/同主题/同状态截图，使用 `nsh/migration/tools/compare_parity.py` 生成四联图并回填 MAE 与 `Match(<=12)`。
