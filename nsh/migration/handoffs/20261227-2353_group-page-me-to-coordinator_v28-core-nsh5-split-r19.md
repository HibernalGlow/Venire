# Handoff: V28-CORE-NSH5-SPLIT-R19

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-5` (`backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`)
- **Status**: `In Progress` / `PARTIAL`（未获 `flutter_latest/ptilo/{desktop,mobile}/` 同尺寸 4-Panel `Match(<=12px) >= 95%` 前不标 `VERIFIED`）

## 拆分结果与行数核对

将 `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBoardAdapters.tsx`（原 1079 行）按职责拆分为 4 个同目录子模块，全部 `<= 700` 行，并保留全部 12 项原始导出名与类型签名不变：

| 文件 | 行数 | 硬编码色值 | 括号平衡 | 职责 |
| :--- | ---: | :--- | :--- | :--- |
| `PtiloSearchBoardGlyph.tsx` | 54 | `hex=0, rgba=0` | `0/0/0` | 共享矢量图标 `BoardGlyph` |
| `PtiloSearchPresetAdapters.tsx` | 657 | `hex=0, rgba=0` | `0/0/0` | 预设胶囊与预设卡片（含站点隔离、分类/时间线视图） |
| `PtiloSearchFavoriteTagsCardAdapter.tsx` | 196 | `hex=0, rgba=0` | `0/0/0` | 收藏标签卡片 |
| `PtiloSearchBoardAdapters.tsx` | 217 | `hex=0, rgba=0` | `0/0/0` | 活跃筛选条、搜索栏卡片及全部子模块重导出 |

## 导出核对（`PtiloSearchBoardAdapters.tsx`）

原始 12 项导出全部保留（`missing: []`）：
- `PtiloActiveFilterChipItem`、`PtiloActiveFilterChipsBarProps`、`PtiloActiveFilterChipsBar`
- `PtiloSearchBarWidgetCardAdapterProps`、`PtiloSearchBarWidgetCardAdapter`
- `PtiloSearchPresetItem`、`PtiloSearchPresetChipProps`、`PtiloSearchPresetChip`
- `PtiloSearchPresetCardAdapterProps`、`PtiloSearchPresetCardAdapter`
- `PtiloSearchFavoriteTagsCardAdapterProps`、`PtiloSearchFavoriteTagsCardAdapter`

## 改动边界核对

- 仅修改 `nsh/packages/venire-ui/src/components/search_workspace/`、`backlog/tasks/nsh-5 - ...md` 及本 handoff。
- 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 命令与退出码

- `python3` 静态校验（行数、色值、括号平衡、导出核对）：**exit 0**
  - `[OK] PtiloSearchBoardGlyph.tsx: lines=54, hex=0 [], rgba=0, d_brace=0, d_paren=0, d_bracket=0`
  - `[OK] PtiloSearchPresetAdapters.tsx: lines=657, hex=0 [], rgba=0, d_brace=0, d_paren=0, d_bracket=0`
  - `[OK] PtiloSearchFavoriteTagsCardAdapter.tsx: lines=196, hex=0 [], rgba=0, d_brace=0, d_paren=0, d_bracket=0`
  - `[OK] PtiloSearchBoardAdapters.tsx: lines=217, hex=0 [], rgba=0, d_brace=0, d_paren=0, d_bracket=0`
  - `Export check missing: []`

## 阻塞

- 沙盒环境缺少 `~/.cargo/bin/cargo`，未直接运行 `nsh check` / `nsh test`；请在宿主机执行 `cd nsh && nsh check` 复核类型检查。
