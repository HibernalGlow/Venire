# 20261231-r219-hel-clean-search

- **任务卡**: `【V29-R219-HEL-CLEAN-SEARCH】搜索页禁用 NSH API 闭环清理（6–8 文件）`
- **日期**: 2026-12-31
- **状态**: `BLOCKED_TEST_ENV`（本批 8 文件静态复核本卡禁用 NSH API **0 残留**；`nsh test` 在当前沙盒返回 `error File exists (os error 17)`，未取得测试通过证据，**未标为 `VERIFIED`**）
- **提交状态**: 未提交（仅新增本回执，未修改源码及其他并行文件）

## 路径核对

- `nsh/workbench/pages/` 下不存在 `PtiloSearchPage.tsx` 或 `ptilo_search_*` 文件（仅存在 `rossi/RossiSearchPage.tsx`，静态扫描 `CLEAN`）。
- 实际 `ptilo_search_*` 文件位于 `nsh/packages/venire-ui/src/components/search_workspace/`。
- 为避免与 `r216b` 批次重叠，本轮选取该目录下 **8 个未在 `r216b` 批次内的互不冲突文件**进行静态复核。

## 本批 8 文件与静态复核结果

扫描规则：`<Each>`/`</Each>`、`<If>`/`</If>`、`<Show>`/`</Show>`、`<Pressable>`、`<ScrollView>`、`onCleanup`、`accessibilityRole`、JSX `id=`、JSX `key=`、`errorContainer`、`onErrorContainer`、`outline`、`<Image fit=...>`、`numberOfLines=`、函数形式 `accessibilityLabel`、裸 color token 字符串。

| # | 文件 | 行数 | 本卡禁用 API 命中 | `git status` | 备注 |
| --- | --- | ---: | ---: | --- | --- |
| 1 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_bar_and_controls.tsx` | 238 | 0 | 干净 | 另见 L93 `role="button"`（不在本卡禁用清单，保留未改） |
| 2 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_board_widgets.tsx` | 376 | 0 | 干净 | 另见 L123 / L265 / L276 `role="button"`（保留未改） |
| 3 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_compact_and_results.tsx` | 52 | 0 | 干净 | 全量零命中 |
| 4 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_controls_bar.tsx` | 168 | 0 | 干净 | 全量零命中 |
| 5 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_menus.tsx` | 255 | 0 | 干净 | 全量零命中 |
| 6 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_slivers.tsx` | 169 | 0 | 干净 | 另见 L121 `role="button"`（保留未改） |
| 7 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_local_and_trending_widgets.tsx` | 311 | 0 | 干净 | 另见 L75 / L255 `role="button"`（保留未改） |
| 8 | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_pawchive_catalog.tsx` | 113 | 0 | 干净 | 全量零命中 |

- **合计本卡禁用 API 与裸 token 命中**: `0`
- **额外观察（未改动）**: 4 个文件中共有 7 处 `<View role="button" ... onPress={...}>`；因 `role="button"` 不在本卡明确列举的禁用 API 清单中且当前 `nsh test` 受环境阻塞无法做运行时回归，未擅自改动。

## 顺带盘点（本批范围外，仅记录未修改）

- `nsh/workbench/search/SearchResultsPane.tsx`: L128/L282 `<Shape containerColor="secondaryContainer" | "tertiaryContainer" />`（`nsh-m3` `<Shape>` 的 `ColorRole` prop）；L303 `accessibilityLabel={errInfo.retryLabel}`（string 变量）。
- `nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx`: 含 `token("secondary")` / `token("primary")` 调用（非裸色值字符串）。
- `nsh/workbench/src/PtiloSearchBoardSections.tsx`: L497 `<SearchTags id={scope.id} ...>`（自定义组件业务 prop）。

## 命令、退出码与阻塞记录

1. **目录关联**:
   - `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 均为 `NEWLY_CONNECTED`
2. **Zeron CLI 状态**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
   - `/Users/glow/.local/zeron-cli/zeron tool list` → `exit_code: 1`（`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`）
3. **本批 8 文件静态扫描与 `git status`**:
   - Python 正则全量扫描 → `exit_code: 0`（本卡禁用 API 命中 `0`；`role=` 命中 `7`）
   - `git status --short -- <本批 8 文件>` → `exit_code: 0`（无未提交改动）
4. **定向 NSH 测试（`cwd: nsh/workbench`）**:
   - `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`
   - 同命令追加 `TMPDIR=/tmp/nsh-r219-hel-clean-search` 与 `-v`
     → `exit_code: 1`，stderr:
     `offline: no vendored sources in ./.nsh/vendor, Cargo's caches only`
     `error File exists (os error 17)`

## 截图与四联图

- 本卡为禁用 NSH API 静态闭环清理且定向 `nsh test` 受环境 `os error 17` 阻塞，未采集新截图，未调用 `compare_parity.py` 生成四联图（无 MAE / `Match(<=12)` 新数据）。

## 剩余步骤

- 在无 `os error 17` 冲突的宿主终端（或有效 Zeron agent 会话）补跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx
  ```
- 如协调者决定一并清理 `<View role="button">`，可另开/续轮处理本批中命中的 4 文件 7 处（并配定向测试验证）。
