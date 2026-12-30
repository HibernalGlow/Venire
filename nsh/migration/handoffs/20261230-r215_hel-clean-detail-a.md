# V29-R215-HEL-CLEAN-DETAIL-A 回执

- **日期**：2026-12-30
- **任务**：【V29-R215-HEL-CLEAN-DETAIL-A】详情页禁用 NSH API 清理批次 A（`nsh/packages/venire-ui/src/components/detail/` 前 8 个文件）
- **状态**：静态复核零残留，**未标记 VERIFIED**（未跑 `nsh test`、未跑 Flutter/NSH 截图四联图对比、未执行 git commit）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（Engine running `pid 695`，IPC `not listening on 127.0.0.1:27654`）

## 扫描范围与静态复核结果

按字典序选取 `nsh/packages/venire-ui/src/components/detail/` 前 8 个文件（不含目录）：

| # | 文件 | 行数 | 扫描前命中 | 本轮改动 | 扫描后残留 |
| ---: | --- | ---: | ---: | --- | ---: |
| 1 | `DetailGlyph.test.ts` | 82 | 0 | 无 | 0 |
| 2 | `DetailGlyph.tsx` | 41 | 0 | 无 | 0 |
| 3 | `DetailLaneBPrimitives.tsx` | 656 | 0 | 无 | 0 |
| 4 | `PtiloAiCompareViewer.test.tsx` | 138 | 0 | 无 | 0 |
| 5 | `PtiloArtistMangaSeriesSectionAdapter.tsx` | 221 | 0 | 无 | 0 |
| 6 | `PtiloArtistNovelSeriesSectionAdapter.tsx` | 483 | 0 | 无 | 0 |
| 7 | `PtiloArtistWorkspaceProfileAdapter.tsx` | 436 | 0 | 无 | 0 |
| 8 | `PtiloComicChaptersModule.tsx` | 189 | 0 | 无 | 0 |

### 检查项（全部 0 命中）

- `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `<Show>` / `onCleanup` / `numberOfLines`
- `accessibilityRole`
- `errorContainer` / `onErrorContainer` / `outline`（token，排除 `outlineVariant`）
- JSX `id=` / `source={{` / `<Image fit=` / `fit=`
- 非 `string` `accessibilityLabel`（函数形式 `() => ...` 等）

### 说明

- 先前同日回执 `nsh/migration/handoffs/20261230-r214_hel-clean-detail-a.md` 已完成 `DetailLaneBPrimitives.tsx`（`errorContainer`: 1, `onErrorContainer`: 3）与 `PtiloArtistWorkspaceProfileAdapter.tsx`（`outline`: 1）的清理，故本批 8 个文件当前已为零残留。
- 人工抽核动态表达式的 `accessibilityLabel`：
  - `DetailLaneBPrimitives.tsx`（L259 / L420 / L468 / L514 / L565 / L652）：均为 `string` / `string | undefined` 表达式
  - `PtiloArtistNovelSeriesSectionAdapter.tsx`（L165）：`isMulti() ? "跨系列合并下载" : "合并下载"`（`string`）
  - `PtiloArtistWorkspaceProfileAdapter.tsx`（L241）：`bioExpanded() ? "收起画师简介" : "展开画师简介"`（`string`）

## 已执行验证与阻塞

1. `zeron status`
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`
   - 输出要点：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
2. 静态正则复核（Python 脚本）
   - 退出码：`0`
   - 结果：8 个文件合计 **0 raw matches**
3. `git status --short -- nsh/packages/venire-ui/src/components/detail/`
   - 退出码：`0`（`which vitest` 未安装导致组合命令退出码为 `1`；详情页目录无本轮新增未提交源码改动）
4. `bun test` 试跑本批 2 个测试文件
   - 命令：`/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/components/detail/DetailGlyph.test.ts nsh/packages/venire-ui/src/components/detail/PtiloAiCompareViewer.test.tsx`
   - 退出码：`1`
   - 阻塞原因：`error: Cannot find module 'nsh/test'`（需使用 NSH 运行时测试命令执行，不能直接用 Bun 裸跑）

## 边界核查

- 仅新增本回执文件 `nsh/migration/handoffs/20261230-r215_hel-clean-detail-a.md`
- 未修改本批 8 个源文件（本已零残留）、未触碰其他批次、未执行 `git commit`

## 剩余步骤

- 需在具备 NSH 运行时与 IPC 的环境中执行本批测试及 Flutter/NSH 四联图（`compare_parity.py`）对比，缺视觉与单测通过证据前保持非 `VERIFIED` 状态。
- 若后续需要继续清理 `detail/` 后续批次，可从第 9 个文件起或针对不含 `.test.` 的后续文件（如 `PtiloDetailCommentsAndSwipe.tsx` 起）推进。
