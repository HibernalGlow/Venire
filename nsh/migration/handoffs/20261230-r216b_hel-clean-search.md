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
