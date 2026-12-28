# Handoff: V28-CORE-NSH5-SEARCH-R18

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-5` (`backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`)
- **Status**: `In Progress` / `PARTIAL`（未获 `flutter_latest/ptilo/{desktop,mobile}/` 同尺寸 4-Panel `Match(<=12px) >= 95%` 前不标 `VERIFIED`）

## 改动文件

1. `nsh/workbench/search/SearchResultsPane.tsx`（252 → 296 行）
   - 引入 `nsh-m3@0.3.3` `Card` 与 `Divider`。
   - 将错误态容器、画师结果卡、小说结果卡由手写 `<View>` 卡片升级为 `<Card variant="outlined">`，并在头部/搜索栏与结果区之间添加 `<Divider />`。
   - 为头部查询标题、直达路由提示、画师名/账号、小说标题/作者补充 `minWidth: 0` / `flexShrink: 1` / `textOverflow: "ellipsis"` 截断保护，关注态文字加 `flexShrink: 0`。
2. `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBoardAdapters.tsx`（1079 行）
   - 第 538 行「删除预设」文本颜色由硬编码 `#FF443B` 改为 `props.scheme().error`（清零该文件硬编码 hex）。
3. `backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`
   - 状态由 `To Do` 更新为 `In Progress`，追加 `V28-CORE-NSH5-SEARCH-R18` 审计与改造结论。
4. `nsh/migration/handoffs/20261228-1552_group-page-me-to-coordinator_v28-core-nsh5-search-r18.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 审计结论

- **`nsh/workbench/search/searchBackend.ts`（633 行）**：
  - 全部通过 `dispatchRpc` 直连 Rust 后端 `libptilo_uniffi.dylib`（`search.presets.list`、`search.history.{list,record,remove,pin_toggle,clear}`、`search.illustrations`、`search.users`、`search.novels`、`booru.{search,popular}`、`local_ranking.list`）。
  - 未发现 mock 数据回退或静默降级到无关推荐流；后端不可用或 Booru 不支持画师/小说检索时显式返回 `error` / `unsupported` / `note`。
- **`nsh/workbench/search/SearchFilterDialog.tsx`（134 行）**：已使用 `nsh-m3@0.3.3` `Dialog` / `Button` / `Chip`，`hex=0`。
- **其余非 `.gen.tsx` 适配器差距**：`PtiloSearchBar.tsx`、`PtiloSearchBoardAdapters.tsx`、`PtiloSearchHistoryAdapters.tsx`、`PtiloSearchSourceScopeStrip.tsx`、`PtiloSearchSourceScopeSheetAdapter.tsx`、`PtiloSearchControlsAdapters.tsx`、`SearchGroupingAdapters.tsx` 尚未接入 `nsh-m3@0.3.3`（其中 `PtiloSearchTypeSwitcher.tsx` 已接入），后续可分批迁移。

## 命令与退出码

- `python3` 静态校验（`SearchResultsPane.tsx`、`PtiloSearchBoardAdapters.tsx`）→ **exit 0**
  - `SearchResultsPane.tsx: lines=296, m3=True, hex=0 [], d_brace=0, d_paren=0, d_bracket=0`
  - `PtiloSearchBoardAdapters.tsx: lines=1079, m3=False, hex=0 [], d_brace=0, d_paren=0, d_bracket=0`

## 阻塞与宿主机待跑命令

- 沙盒环境缺少 `~/.cargo/bin/cargo`，无法直接运行 `nsh check` / `nsh test`（已知限制，未重复探测）。
- 请在宿主机补跑：
  - `cd nsh && nsh check`
  - 对照 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 中 `tab-search.png`、`search-edit.png`、`search-filter.png`、`search-local.png`、`search-visibility.png` 完成 4-Panel 对比验证。
