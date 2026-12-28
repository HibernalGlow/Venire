# V28-IMPL-NSH5-6-SEARCH-CLEAN-R43 Handoff

- **Task**: `V28-IMPL-NSH5-6-SEARCH-CLEAN-R43`（清理 `search_workspace/` 与 `local_ranking/` 剩余硬编码色值与重复逻辑，补齐 `SearchWorkspaceShowcase.test.tsx` 与 `LocalRankingShowcase.test.tsx` 空/错/重连断言）
- **Date**: `2026-12-28`
- **Status**: `IMPL_COMPLETE`（静态卫生审计全通过；`nsh check` / `nsh test` 待宿主机执行）
- **Strict Constraints**: 未执行 `git commit`；未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 改动清单

1. **清理** `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`（224 行，`hex`: 51 → **0**）
   - 移除 `resolveSearchPalette()` 内全部 51 处重复硬编码 hex 色值。
   - `calm_m3e` 分支直接映射 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}`；`energy` 分支直接映射 `VENIRE_ENERGY_SURFACES.{dark,light}` 与 `VENIRE_ENERGY_HUE_PAIRS.blue`，辅以 `rgba(...)` 透明派生色，确保单源主题色与零重复定义。
2. **增强** `nsh/workbench/SearchWorkspaceShowcase.tsx`（204 行，`hex=0`）
   - 新增 `ConnectionState = "connected" | "empty" | "error"` 状态及 `0`（空态）/ `x`（断连错误态）/ `r`（重连恢复默认）快捷键。
   - 复用 `palette()` 语义色与 `nsh-m3` `Button` 渲染空态恢复条（`search-workspace-empty-banner` / `search-workspace-restore-btn`）及断连重连条（`search-workspace-error-banner` / `search-workspace-reconnect-btn`）。
3. **补齐断言** `nsh/workbench/SearchWorkspaceShowcase.test.tsx`（160 行，`hex=0`、`urls=0`、`net=0`）
   - 新增空态 (`已清空关键词与筛选条件` → 点击 `search-workspace-restore-btn` 恢复) 与断连重连 (`搜索服务连接已断开，请重试` → 点击 `search-workspace-reconnect-btn` 恢复并确认 `Pixiv` 正常显示) 断言。
4. **补齐断言** `nsh/workbench/LocalRankingShowcase.test.tsx`（184 行，`hex=0`、`urls=0`、`net=0`）
   - 新增 `local_ranking` 分页辅助纯函数断言（空列表/错误态隐藏，末页 `已显示全部 12 件`）。
   - 强化错误态点击 `local-ranking-error-retry-btn` 重连恢复后的反向断言（`expect(app.texts()).not.toContain("榜单加载失败")` 且恢复 `星海幻想`）。

## 静态审计结果（`exit 0`）

| 范围 / 文件 | 文件数 / 行数 | 硬编码 hex | `numberOfLines` | `<svg>` | `urls` | `net` |
| --- | --- | --- | --- | --- | --- | --- |
| `search_workspace/`（全目录） | 56 文件 | **0**（原 51） | — | — | — | — |
| `local_ranking/`（全目录） | 6 文件 | **0** | — | — | — | — |
| `search_workspace/search_tokens.ts` | 224 行 | 0 | 0 | 0 | 0 | 0 |
| `nsh/workbench/SearchWorkspaceShowcase.tsx` | 204 行 | 0 | 0 | 0 | 0 | 0 |
| `nsh/workbench/SearchWorkspaceShowcase.test.tsx` | 160 行 | 0 | 0 | 0 | 0 | 0 |
| `nsh/workbench/LocalRankingShowcase.test.tsx` | 184 行 | 0 | 0 | 0 | 0 | 0 |

## 宿主机核验命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline
```
