# Handoff: group-search-ranking -> coordinator (`V28-BIG-NSH5-6-POLISH-R37`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索工作台）、`NSH-6`（本地榜单）最终上线门禁与行数瘦身汇总
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（静态门禁全绿：67 文件 / 9,826 行，全部 `<= 1000` 行，零非真源硬编码 hex、零 `numberOfLines`、零内联 `<svg>`；待宿主机复跑 `nsh check --offline` 与 `nsh test`）

## 1. 写域与边界合规
- 仅新增本 R37 handoff 文件；**未触碰**热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。
- **未执行**：`git commit`。

## 2. 最终静态门禁汇总（实测）
| 目录 | 文件数 | 总行数 | 最大文件 | `> 1000` 行 | 硬编码 hex | `numberOfLines` | 内联 `<svg>` |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| `nsh/packages/venire-ui/src/components/search_workspace/` | **55** | **7,571** | `PtiloSearchHistoryAdapters.tsx`（760 行） | **0** | 51（全部在 `search_tokens.ts` 真源） | **0** | **0** |
| `nsh/packages/venire-ui/src/components/local_ranking/` | **5** | **553**（较 R34 -16 行） | `PtiloLocalRankingRunControls.tsx`（197 行） | **0** | **0** | **0** | **0** |
| `nsh/workbench/search/` | **7** | **1,702** | `searchBackend.ts`（633 行） | **0** | **0** | **0** | **0** |
| **合计** | **67** | **9,826** | **760 行** | **0** | **0 非真源** | **0** | **0** |

## 3. R32–R37 累计交付闭环
- **R32**：盘点大文件与 `search_workspace/index.ts`（14 处重导出 0 断链），新增 `SearchResultsPane.test.tsx`。
- **R33**：修复 `TS2353`（移除 `OpenOptions` 非法 `props`），新增无硬编码 hex 的 `SearchResultsPaneTestHarness.tsx` 并清零测试文件 16 处 hex。
- **R34**：`LocalRankingShowcase.tsx` 接线可交互排序/周期循环状态并补齐边界断言。
- **R35**：`searchBackend.ts` 12 条 RPC 契约审计（确认零假数据兜底），新增纯函数契约单测 `searchBackend.test.ts`。
- **R36**：`local_ranking/` 两处手搓图标按钮替换为 `nsh-m3@0.3.3` `IconButton`（精简 16 行），扩充双方测试。
- **R37**：完成全量静态门禁复核与本上线核验 handoff。

## 4. 宿主机最终复验命令
本会话执行 `/Users/glow/.local/bin/nsh` 返回 `exit 126`（`Operation not permitted`），请在宿主机终端执行：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline
```
