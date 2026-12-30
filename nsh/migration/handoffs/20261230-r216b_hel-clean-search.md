# 【V29-R216B-HEL-CLEAN-SEARCH】搜索工作区禁用 NSH API 闭环清理 回执

- **日期**：2026-12-30
- **任务**：`V29-R216B-HEL-CLEAN-SEARCH`（搜索工作区禁用 NSH API 闭环清理，8 文件）
- **状态**：静态复核零残留（2 文件完成裸 token 替换，6 文件复核零残留），**未标记 VERIFIED**（`nsh test` 被环境错误阻塞，未跑 Flutter/NSH 四联图对比，未提交）
- **环境检查**：
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 存在（87,965,952 bytes）
  - `ls -la /Volumes/BOX/rossi-target` → `Operation not permitted`（沙盒无法读写外置 SSD 构建目录）

## 路径核对

- `nsh/workbench/pages/` 下不存在 `PtiloSearchPage.tsx` 或 `ptilo_search_*` 文件（仅存在 `rossi/RossiSearchPage.tsx`）。
- 实际 Ptilo 搜索工作区文件位于 `nsh/packages/venire-ui/src/components/search_workspace/` 与 `nsh/workbench/`。

## 本批 8 个互不冲突文件与处理结果

| 文件 | 处理 | 静态复核 |
| --- | --- | --- |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_artist_and_result_slivers.tsx` | 替换 2 处裸 token `"onSurfaceVariant"` → `theme().colors.onSurfaceVariant`（并在 `PtiloSearchTopTabsRow` 补 `useVenireExpressiveTheme()`） | CLEAN (0 hits) |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_grouping_widgets.tsx` | 替换 2 处 `<Icon>` 裸 token（`"primary"` / `"onSurfaceVariant"`）→ `theme().colors.primary` / `theme().colors.onSurfaceVariant` | CLEAN (0 hits) |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_view.tsx` | 只读复核，无改动 | CLEAN (0 hits) |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_header.tsx` | 只读复核，无改动 | CLEAN (0 hits) |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_super_board.tsx` | 只读复核，无改动 | CLEAN (0 hits) |
| `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_scope_controls.tsx` | 只读复核，无改动 | CLEAN (0 hits) |
| `nsh/workbench/PtiloSearchBoardView.tsx` | 只读复核，无改动 | CLEAN (0 hits) |
| `nsh/workbench/pages/rossi/RossiSearchPage.tsx` | 只读复核，无改动 | CLEAN (0 hits) |

### 复核项

`<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、`id=`、`errorContainer`、`onErrorContainer`、`outline`、`<Image fit=...>`、函数形式 `accessibilityLabel`、JSX/style 对象裸 color token 字符串。

**总计**：`TOTAL HITS ACROSS 8 FILES: 0`（退出码 `0`）。

## 已执行测试与阻塞

1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`（未传 `HOME=/Users/glow`）
   - 退出码：`1`
   - stderr：`error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` 及 DNS 错误（试图同步 rustup nightly）。
2. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`
   - 退出码：`1`
   - stderr：`error File exists (os error 17)`
3. 同参数分别运行 `search/SearchResultsPane.test.tsx`、`Nsh78SearchThemeContract.test.ts`：
   - 退出码：均为 `1`
   - stderr：均为 `error File exists (os error 17)`
4. `ls -la /Volumes/BOX/rossi-target`：
   - `ls: /Volumes/BOX/rossi-target: Operation not permitted`

## 边界核查

- 仅修改 `ptilo_search_artist_and_result_slivers.tsx`、`ptilo_search_grouping_widgets.tsx` 与本回执 `nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`。
- 未触碰并行任务正在修改的 `PtiloFollowingPage.tsx`、`PtiloSettingsPage.tsx`、`ptilo_following_page_sections_parts.tsx`、`ptilo_settings_page_*`。
- 未执行 `git commit`。

## 剩余步骤

- 在可读写 `/Volumes/BOX/rossi-target` 且无 `os error 17` 冲突的终端（或启用 Zeron IPC 后通过 `zeron`）重跑 `SearchWorkspaceShowcase.test.tsx`、`search/SearchResultsPane.test.tsx` 与 `Nsh78SearchThemeContract.test.ts`。
- 补充真实 Flutter 与 NSH 桌面/移动端四联图对比（`nsh/migration/tools/compare_parity.py`），达标后再更新为 `VERIFIED`。
- 顺带记录（未修改）：扫描时发现 `nsh/workbench/search/SearchResultsPane.tsx:282` 的 `<Shape containerColor={errInfo.isOffline ? "secondaryContainer" : "tertiaryContainer"} />` 及 `nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx` 的 `token("...")` 调用，后续可按需另卡核查。

## R217B 复核补充（2026-12-30）

- **任务**：`V29-R217B-HEL-CLEAN-SEARCH`（接续 `r216b` 闭环复核）
- **目录与环境检查**：
  - 已申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（`NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
  - `ls -ld /Volumes/BOX/rossi-target` → `Operation not permitted`；`build/nsh/nsh-latest/bin/nsh` 存在（87,965,952 bytes）。
- **静态复核**：
  - 对上述 8 个互不冲突文件重新执行 Python 全量正则扫描（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/`jsx_id_prop`/`errorContainer`/`onErrorContainer`/`outline_token`/`<Image fit=...>`/函数形式 `accessibilityLabel`/裸 color token 属性）：
  - `TOTAL HITS ACROSS 8 FILES: 0`（退出码 `0`）。
  - 已核实 `git diff` 仅含 `ptilo_search_artist_and_result_slivers.tsx`（2 处 `onSurfaceVariant` → `theme().colors.onSurfaceVariant`，补 `useVenireExpressiveTheme()`）与 `ptilo_search_grouping_widgets.tsx`（2 处 `primary`/`onSurfaceVariant` → `theme().colors.*`）。
  - 核实 `nsh/workbench/search/SearchResultsPane.tsx` 的 `containerColor` 属于 `nsh-m3` `<Shape>` 角色 token 属性规范（全仓库 `pages/` 与 `components/` 均传角色名字符串），未误改；`venire_shell_search_tail.tsx` 为 `token("...")` 调用，未触碰。
- **定向测试与退出码**：
  1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`（未传 `HOME=/Users/glow`）
     - `EXIT_CODE=1`（`cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` + DNS 无法解析）
  2. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`
     - `EXIT_CODE=1`（`error File exists (os error 17)`）
  3. 同参数运行 `search/SearchResultsPane.test.tsx`、`Nsh78SearchThemeContract.test.ts`：
     - `EXIT_CODE=1`（均为 `error File exists (os error 17)`）
- **状态与剩余步骤**：保持**未标记 VERIFIED**（未提交）；需在可读写 `/Volumes/BOX/rossi-target` 且无 `os error 17` 的终端（或启用 Zeron IPC 后）重跑上述 3 组定向测试并补齐真实 Flutter/NSH 桌面与移动端四联图对比（`compare_parity.py`）。

## R217E 复核补充（2026-12-30）

- **任务**：`V29-R217E-HEL-CLEAN-SEARCH`（接续 `r216b` / `r217b` 闭环复核）
- **目录与环境检查**：
  - 已申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 与 `/Volumes/BOX/rossi-target`（均 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
  - 连接后 `ls -ld /Volumes/BOX/rossi-target` → 退出码 `0`（`drwxrwxrwx@ 1 glow staff 8192 Dec 30 22:18 /Volumes/BOX/rossi-target`）。
- **静态复核**：
  - 重新运行 Python 全量正则扫描（`<Each>`/`<If>`/`<Pressable>`/`<ScrollView>`/`accessibilityRole`/`jsx_id_prop`/`errorContainer`/`onErrorContainer`/`outline_token`/`<Image fit=...>`/函数形式 `accessibilityLabel`/裸 color token 属性）：
  - `TOTAL HITS ACROSS 8 FILES: 0`（退出码 `0`）。
  - `git diff --stat` 对上述 8 个文件无新增未提交变更（`r216b` 的改动已在工作树/基线内）。
- **定向测试与退出码**：
  1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`（未传 `HOME=/Users/glow`）
     - `EXIT_CODE=1`（`cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml` + DNS 无法解析）
  2. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchWorkspaceShowcase.test.tsx`
     - `EXIT_CODE=1`（`error File exists (os error 17)`，连接 `/Volumes/BOX/rossi-target` 后仍复现）
  3. 同参数加 `-v` 分别运行 `SearchWorkspaceShowcase.test.tsx`、`Nsh78SearchThemeContract.test.ts`、`search/SearchResultsPane.test.tsx`：
     - `SearchWorkspaceShowcase.test.tsx`：`EXIT_CODE=1`（`offline: no vendored sources in ./.nsh/vendor, Cargo's caches only` + `error File exists (os error 17)`）
     - `Nsh78SearchThemeContract.test.ts`：`EXIT_CODE=1`（同上）
     - `search/SearchResultsPane.test.tsx`：`EXIT_CODE=1`（同上）
- **状态与剩余步骤**：
  - 保持**未标记 VERIFIED**（未提交）；8 个目标文件静态复核已零残留，源码无需进一步修改。
  - 阻塞点：`nsh test --target macos --offline` 在 `nsh/workbench` 下即使已关联 `/Volumes/BOX/rossi-target` 且传入真实 `HOME`/`RUSTUP_HOME`/`CARGO_HOME`，仍在创建缓存/构建目录阶段触发 `error File exists (os error 17)`（无 `./.nsh/vendor`），且 Zeron IPC 未监听 `127.0.0.1:27654`。
  - 剩余步骤：在无 `os error 17` 冲突的本机终端（或启用 Zeron IPC 后）重跑上述 3 组定向测试，并补齐真实 Flutter/NSH 桌面与移动端四联图对比（`nsh/migration/tools/compare_parity.py`）。

## R217I 复核补充（2026-12-30）

- **任务**：`V29-R217I-HEL-CLEAN-SEARCH`（接续 `r216b` / `r217b` / `r217e` 搜索工作区闭环复核）
- **目录与环境检查**：
  - 本轮已在 `glow-air` 主动申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **静态复核**：
  - 本批 8 个互不冲突文件（`ptilo_search_artist_and_result_slivers.tsx`、`ptilo_search_grouping_widgets.tsx`、`ptilo_search_view.tsx`、`ptilo_search_header.tsx`、`ptilo_search_super_board.tsx`、`ptilo_search_scope_controls.tsx`、`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/pages/rossi/RossiSearchPage.tsx`）全量正则复核：`TOTAL HITS ACROSS 8 FILES: 0`（退出码 `0`）。
  - 额外全量扫描 `nsh/packages/venire-ui/src/components/search_workspace/` 全部 58 个 `.ts`/`.tsx` 文件：`TOTAL HIT FILES IN search_workspace: 0`（退出码 `0`）。
  - `git status --short -- nsh/packages/venire-ui/src/components/search_workspace/ nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/pages/rossi/RossiSearchPage.tsx` → 退出码 `0`，无未提交改动。
  - 核实 `nsh/workbench/pages/` 下无 `PtiloSearchPage.tsx` 或 `ptilo_search_*` 文件（仅 `rossi/RossiSearchPage.tsx`）；`nsh/workbench/` 下其余 `search/` 与 `venire_shell_search_tail.tsx` 未见禁用标签/属性，仅含正常字符串型 `accessibilityLabel`、`outlineVariant`、`<Shape variant="outlined">` 与 `SearchTags id={scope.id}`。
- **定向测试与退出码**（工作目录 `nsh/workbench`）：
  1. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test -v --target macos --offline SearchWorkspaceShowcase.test.tsx` → `EXIT_CODE=1`（`offline: no vendored sources in ./.nsh/vendor, Cargo's caches only` + `error File exists (os error 17)`）。
  2. 同参数运行 `search/SearchResultsPane.test.tsx` → `EXIT_CODE=1`（同上）。
  3. 同参数运行 `Nsh78SearchThemeContract.test.ts` → `EXIT_CODE=1`（同上）。
- **状态与剩余步骤**：
  - 保持**未标记 VERIFIED**，未执行 `git commit`。
  - 仅追加更新本回执 `nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`。
  - 剩余步骤：在无 `os error 17` 冲突且具备可用 offline vendor/cache 的本机终端（或启用 Zeron IPC 后）重跑上述 3 组定向测试，并补齐真实 Flutter/NSH 桌面与移动端原图及 `nsh/migration/tools/compare_parity.py` 四联图对比证据。


## R217K 复核补充（2026-12-30）

- **任务**：`V29-R217K-HEL-CLEAN-SEARCH`（接续 `r216b` / `r217b` / `r217e` / `r217i` 搜索工作区闭环复核）
- **目录与环境检查**：
  - 本轮已在 `glow-air` 主动申请并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **静态复核**：
  - 本批 8 个互不冲突文件（`ptilo_search_artist_and_result_slivers.tsx`、`ptilo_search_grouping_widgets.tsx`、`ptilo_search_view.tsx`、`ptilo_search_header.tsx`、`ptilo_search_super_board.tsx`、`ptilo_search_scope_controls.tsx`、`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/pages/rossi/RossiSearchPage.tsx`）全量正则复核：`TOTAL HITS ACROSS 8 FILES: 0`（退出码 `0`）。
  - 核实 `git status --short -- nsh/packages/venire-ui/src/components/search_workspace/ nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/pages/rossi/RossiSearchPage.tsx` → 退出码 `0`，无未提交改动。
  - 核实 `nsh/workbench/pages/` 下无 `PtiloSearchPage.tsx` 或 `ptilo_search_*` 文件（仅 `rossi/RossiSearchPage.tsx`）。
- **定向测试与退出码**（工作目录 `nsh/workbench`）：
  1. `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test -v --target macos --offline SearchWorkspaceShowcase.test.tsx` → `EXIT_CODE=1`（`offline: no vendored sources in ./.nsh/vendor, Cargo's caches only` + `error File exists (os error 17)`）。
  2. 同参数运行 `search/SearchResultsPane.test.tsx` → `EXIT_CODE=1`（同上）。
  3. 同参数运行 `Nsh78SearchThemeContract.test.ts` → `EXIT_CODE=1`（同上）。
- **状态与剩余步骤**：
  - 保持**未标记 VERIFIED**，未执行 `git commit`。
  - 仅追加更新本回执 `nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`。
  - 剩余步骤：在无 `os error 17` 冲突且具备可用 offline vendor/cache 的本机终端（或启用 Zeron IPC 后）重跑上述 3 组定向测试，并补齐真实 Flutter/NSH 桌面与移动端原图及 `nsh/migration/tools/compare_parity.py` 四联图对比证据。
