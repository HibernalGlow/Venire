---
id: 20261231-0905_r237o_hel-to-coordinator_nsh56-search-closure
from: r237o_hel
to: coordinator
task: NSH-56
marker: V29-R237O-HEL-NSH-56
type: implementation
status: open
created: 2026-12-31 09:05
---

## 摘要

执行 `V29-R237O-HEL-NSH-56`（任务卡 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`），严格避让并行任务 `NSH-78`（未触碰 `PtiloSearchBoardView.tsx`、`nsh/theme.json`、`nsh/workbench/App.tsx` 等热点与动态主题色文件）。在 `r234_hel` 已合入闭环基础上，进一步发现并修复 `searchBackend.ts` 中 Booru `minBookmarks` 过滤与 `mapBooruPost` 收藏数口径不一致的真实 bug，补充契约单测，并产出本轮隔离四联图（`r237o_*`）。因沙盒限制（`nsh test` 触发 `os error 17` / dev server `Operation not permitted (os error 1)`）及缺浅色真实 Flutter 搜索基线，**严格保持非 `VERIFIED`（`PARTIAL / BLOCKED`）**。

## 1. 本轮实际修改（避让 `NSH-78`）

1. **`nsh/workbench/search/searchBackend.ts`（630 行，`<= 1000`）**：
   - 修复 Booru 搜索最小收藏过滤与展示口径漂移：原 `executeWorksSearch` Booru 分支仅判断 `Number(p.score ?? 0) >= minBm`，而 `mapBooruPost` 使用 `Number(raw.totalBookmarks ?? raw.score ?? 0)`，导致具备 `totalBookmarks` 的帖子被误滤。
   - 提取并导出纯函数 `resolveBooruBookmarkCount()` 与 `filterBooruPostsByMinBookmarks()`，`mapBooruPost` 与 `executeWorksSearch` 统一复用同一真源。
2. **`nsh/workbench/Nsh56SearchDialectContract.test.ts`（441 行，`<= 1000`）**：
   - 导入并新增 `resolveBooruBookmarkCount` 与 `filterBooruPostsByMinBookmarks` 契约断言（覆盖 `totalBookmarks` 优先于 `score`、回退 `score`、缺省 `0` 及 `minBookmarks <= 0` 不裁剪）。

**未触碰**：`PtiloSearchBoardView.tsx`（避让 `NSH-78`）、`nsh/workbench/App.tsx`（555 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 命令、退出码与阻塞

1. `client:connect_folders` 申请 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` → 全部 `NEWLY_CONNECTED`。
2. `/Users/glow/.local/zeron-cli/zeron status` → **`exit_code: 0`**（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
3. `cd nsh/workbench && HOME=/Users/glow ... CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline Nsh56SearchDialectContract.test.ts` → **`exit_code: 1`**（`error File exists (os error 17)`）。
4. `cd nsh/migration/screenshots/group_g_search_real && HOME=/Users/glow ... CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline SearchSuiteDesktop.test.tsx` → **`exit_code: 1`**：
   - `open("./SearchSuiteDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（沙盒禁止启动本地 dev server 监听端口）。
5. `python3 nsh/migration/tools/compare_parity.py ...`（桌面与移动暗色 `r237o_*`）→ **`exit_code: 0`**。
6. `wc -l` + `git diff --stat` → **`exit_code: 0`**（`2 files changed, 30 insertions(+), 4 deletions(-)`）。

## 3. 原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 原图 | NSH 原图 | 四联图（`r237o` 隔离输出） | MAE | Match(<=12) | 备注 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` (`2360×1520`) | `nsh/migration/screenshots/group_g_search_real/compare/r237o_search_desktop_dark_4panel.png` | `17.36` | `56.5%` | 复用既有暗色原图，非同原生尺寸 |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` (`780×1548`) | `nsh/migration/screenshots/group_g_search_real/compare/r237o_search_mobile_dark_4panel.png` | `17.65` | `68.8%` | 复用既有暗色原图，非同原生尺寸 |
| 桌面/移动浅色 | 缺失 | 缺失 | 未产出 | N/A | N/A | 不跨主题混比 |

## 4. 变更与新增文件清单

- 修改：`nsh/workbench/search/searchBackend.ts`（630 行）
- 修改：`nsh/workbench/Nsh56SearchDialectContract.test.ts`（441 行）
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r237o_search_desktop_dark_4panel.png`
- 新增：`nsh/migration/screenshots/group_g_search_real/compare/r237o_search_mobile_dark_4panel.png`
- 新增：`nsh/migration/handoffs/20261231-0905_r237o_hel-to-coordinator_nsh56-search-closure.md`

## 5. 宿主待执行验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh56SearchDialectContract.test.ts
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx
```
