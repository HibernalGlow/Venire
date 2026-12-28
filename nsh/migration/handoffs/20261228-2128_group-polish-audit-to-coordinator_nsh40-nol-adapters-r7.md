# Handoff: [V28-NSH40-NOL-ADAPTERS-R7] 清理 5 个适配器组件中的无效 `style={{ numberOfLines }}`

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-NOL-ADAPTERS-R7`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（5 个目标文件共 27 处无效 `style={{ numberOfLines }}` 已全部清除，`remaining=0`；未在本机重复跑已知受离线 `libc` 阻塞的 `nsh check --offline`）

## 1. 修改文件（严格遵守写域）
仅修改以下 5 个文件：
1. `nsh/packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter.tsx`：移除 **8** 处（原 L219, L258, L345, L374, L411, L579, L631, L751），剩余 `0`
2. `nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx`：移除 **6** 处（原 L112, L125, L237, L250, L454, L485），剩余 `0`
3. `nsh/packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter.tsx`：移除 **5** 处（原 L202, L277, L395, L443, L460），剩余 `0`
4. `nsh/packages/venire-ui/src/components/discover/PtiloShaftRankControls.tsx`：移除 **5** 处（原 L67, L136, L218, L338, L350），剩余 `0`
5. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`：移除 **3** 处（原 L341, L385, L481），剩余 `0`（注：该文件此前已有未提交改动，`git diff --stat` 显示总计 `+133/-63` 含先前变更，本轮仅删除上述 3 行）

新增只追加 handoff：
- `nsh/migration/handoffs/20261228-2128_group-polish-audit-to-coordinator_nsh40-nol-adapters-r7.md`

未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证命令与退出码
1. 定位与上下文扫描（Python `rglob`）：`exit_code = 0`（5 个文件均命中 1 次，共发现 27 处 `style={{ numberOfLines }}`）
2. 批量正则精准移除 + `remaining == 0` 断言 + `git diff --stat`：`exit_code = 0`（`TOTAL_REMOVED=27`）
   - `PtiloMangaSeriesWorkspaceAdapter.tsx`: `8 -`
   - `PtiloShaftRankCardsAdapter.tsx`: `6 -`
   - `PtiloArtistNovelSeriesSectionAdapter.tsx`: `5 -`
   - `PtiloShaftRankControls.tsx`: `5 -`
   - `PtiloOverlayArtworkCard.tsx`: `172 + / -`（含工作区已有未提交改动，本轮净删 3 行）

## 3. 剩余步骤
- 本机沙箱 `nsh check --offline` 仍已知受离线 `crates.io` 索引缺少 `libc` 阻塞（`venire-ptilo-native`），请在宿主环境统一复跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless` 验收。
