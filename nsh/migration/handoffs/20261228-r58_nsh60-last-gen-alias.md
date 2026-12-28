# 【V28-R58-NSH60-LAST-GEN-ALIAS】全仓唯一剩余 `.gen.tsx` 引用盘点与安全 1-line 切换方案

- **日期**: 2026-12-28
- **状态**: DONE（只读盘点完成，已输出可合入的 1-line `index.ts` 安全切换 diff；未修改热点文件、源码或 `vendor/`，未执行 `git commit`）
- **目标文件**: `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen.tsx`（21 行，已于 R45 重写为手维护 NSH TSX，不含 `bulk_emit.py` 桩位）
- **对应任务卡备注**: 仓库内 `backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md` 为 `nshm` 桥接规范验证卡（`NSH-60`，`status: To Do`，依赖 `NSH-43`）；本轮任务为独立的 `*.gen.tsx` 尾项清零别名盘点，未修改 `NSH-60` 卡片。

## 1. 盘点摘要

- **全仓 `*.gen.tsx` 剩余数量**: **1** 个（`find nsh -name '*.gen.tsx' -not -path '*/node_modules/*' | sort`）
  - `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen.tsx`
- **目录检查**: `nsh/packages/venire-ui/src/components/shaft_rank_cards/index.ts` **不存在**；唯一对外 barrel 热点为 `nsh/packages/venire-ui/src/index.ts`（只读查看，未修改）。
- **`nsh/packages/venire-ui/src/components` 下 `*.tsx` 文件总数**: `484`（按总控口径目标为 `*.gen.tsx = 0/373`）。
- **全仓非 Markdown `PtiloShaftRankBadge` 命中行数**: **39** 行（含代码、注释、AST 脚本与测试）。

## 2. 全部引用点分类清单

### A. 直接引用 `.gen` / `.gen.tsx` 的源码文件（4 个文件 / 4 条导入导出 + 2 条注释）

| 文件 | 行号 | 类型 | 内容 |
| --- | ---: | --- | --- |
| `nsh/packages/venire-ui/src/index.ts` | 31 | 热点 re-export（只读） | `export * from "./components/shaft_rank_cards/PtiloShaftRankBadge.gen";` |
| `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.tsx` | 3 | wrapper import | `import { PtiloShaftRankBadge as GeneratedBadge } from "./PtiloShaftRankBadge.gen";` |
| `nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx` | 9（及注释 3, 36） | 适配器 import | `import { PtiloShaftRankBadge } from "../shaft_rank_cards/PtiloShaftRankBadge.gen";` |
| `nsh/migration/ptilo_ast/lanes/C/App.tsx` | 12 | Lane C showcase import | `import { PtiloShaftRankBadge } from "../../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen";` |

### B. 经 `nsh/packages/venire-ui/src/index.ts` 消费的调用方（不直接含 `.gen`）

- `nsh/migration/ptilo_ast/mirror/App.tsx:3,32`：同时导入 `PtiloShaftRankBadge`（响应式 `rank={rank} scheme={scheme}`）与 `LegacyRankBadge as LegacyBadge`（`rank={9} isDark={dark}`）。
- `nsh/migration/ptilo_ast/ui/App.tsx:3,88-91`：导入 `PtiloShaftRankBadge`（响应式 `rank={() => 1..4} scheme={scheme}`）。

### C. 旧版 wrapper（`PtiloShaftRankBadge.tsx`）调用方

- `nsh/packages/venire-ui/src/index.ts:32`：`export { PtiloShaftRankBadge as LegacyRankBadge } from "./components/shaft_rank_cards/PtiloShaftRankBadge";`
- `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx:7,53`：`<PtiloShaftRankBadge rank={props.item.rank} isDark={props.isDark} />`

### D. 其他非 `.gen` 路径引用（AST 工具 / Dart 参考测试 / 同名函数）

- `nsh/migration/ptilo_ast/check.dart:85`
- `nsh/migration/ptilo_ast/emit.dart:16,353`
- `nsh/migration/ptilo_ast/paths.dart:32`
- `nsh/migration/ptilo_ast/flutter_reference_test.dart:13,75`
- `nsh/migration/ptilo_ast/lanes/C/LaneC.test.tsx:21`（测试描述字符串）
- `nsh/packages/venire-ui/src/components/discover/ptilo_shaft_rank_cards.tsx:36,75,116`（`Tree_PtiloShaftRankBadge_build`）

### E. 历史文档引用（仅存档，无需改动）

- `nsh/migration/handoffs/20261228-r45_gen-rewrite-search-imported.md:11`
- `nsh/migration/handoffs/20261228-r51_gen-rename-clean.md:37-38`
- `nsh/migration/handoffs/20261228-r51_nsh59-fake-done-scan.md:106,126`
- `nsh/migration/handoffs/20261228-r53_neon-gen-final-settings.md:60`
- `nsh/migration/ptilo_ast/lanes/C/HANDOFF.md:11,21,49`
- `nsh/migration/ptilo_ast/lanes/C/shaft_rank_rules.md:26,36`

## 3. 签名兼容性风险（重要）

**不可直接将 `index.ts:31` 改为 `./components/shaft_rank_cards/PtiloShaftRankBadge`！** 两个同名文件的 Props 签名不兼容：

- `PtiloShaftRankBadge.gen.tsx`（响应式实现，被 `index.ts:31`、`PtiloShaftRankCardsAdapter.tsx`、`lanes/C/App.tsx`、`mirror/App.tsx`、`ui/App.tsx` 依赖）：
  ```ts
  export function PtiloShaftRankBadge(props: { rank: () => number; scheme: () => VenireDetailScheme })
  ```
- `PtiloShaftRankBadge.tsx`（Legacy wrapper，被 `index.ts:32`、`PtiloShaftTrendingArtistCard.tsx` 依赖）：
  ```ts
  export interface PtiloShaftRankBadgeProps {
    readonly rank: number;
    readonly isDark: () => boolean;
    readonly scheme?: () => VenireDetailScheme;
  }
  export function PtiloShaftRankBadge(props: PtiloShaftRankBadgeProps)
  ```

直接把 `index.ts:31` 指向 `./PtiloShaftRankBadge` 会导致 `mirror/App.tsx:32` 与 `ui/App.tsx:88-91` 传参失配（缺少 `isDark`、且 `rank` 类型从 `() => number` 变为 `number`）。

## 4. 推荐安全切换方案（达成 `*.gen.tsx = 0/373`）

先将 `PtiloShaftRankBadge.gen.tsx` 重命名为 `PtiloShaftRankBadgeReactive.tsx`（保留原有响应式签名与语义色，不触碰 `PtiloShaftRankBadge.tsx` wrapper 的对外 API），并同步以下 3 处非热点导入：

```diff
--- a/nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.tsx
+++ b/nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.tsx
@@ -1,5 +1,5 @@
 // Preserve the original card API. The AST rule owns rank colors and layout.
 import { getDetailScheme, type VenireDetailScheme } from "../detail/detail_tokens";
-import { PtiloShaftRankBadge as GeneratedBadge } from "./PtiloShaftRankBadge.gen";
+import { PtiloShaftRankBadge as GeneratedBadge } from "./PtiloShaftRankBadgeReactive";

--- a/nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx
+++ b/nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx
@@ -6,7 +6,7 @@
 import { Image, Scroll, Text, View } from "nsh";
 import type { VenireDetailScheme } from "../detail/detail_tokens";
-import { PtiloShaftRankBadge } from "../shaft_rank_cards/PtiloShaftRankBadge.gen";
+import { PtiloShaftRankBadge } from "../shaft_rank_cards/PtiloShaftRankBadgeReactive";

--- a/nsh/migration/ptilo_ast/lanes/C/App.tsx
+++ b/nsh/migration/ptilo_ast/lanes/C/App.tsx
@@ -9,7 +9,7 @@
   View,
 } from "nsh";
 import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
-import { PtiloShaftRankBadge } from "../../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen";
+import { PtiloShaftRankBadge } from "../../../../packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadgeReactive";
```

### 供总控合入的 1-line 热点文件 diff（`nsh/packages/venire-ui/src/index.ts`）

```diff
--- a/nsh/packages/venire-ui/src/index.ts
+++ b/nsh/packages/venire-ui/src/index.ts
@@ -28,7 +28,7 @@
 export * from "./components/sidebar/VenireSidebarFooterRow";
 export * from "./components/sidebar/VenireSidebar";
 export * from "./components/settings/PtiloMiniBadgePill";
-export * from "./components/shaft_rank_cards/PtiloShaftRankBadge.gen";
+export * from "./components/shaft_rank_cards/PtiloShaftRankBadgeReactive";
 export { PtiloShaftRankBadge as LegacyRankBadge } from "./components/shaft_rank_cards/PtiloShaftRankBadge";
 export type { Scope as PtiloScope, Frame as PtiloFrame } from "./ptiloBindings";
 export { MeTinyBadge } from "./components/me/PtiloMeWidgetShell";
```

合入后：
- `find nsh -name '*.gen.tsx' -not -path '*/node_modules/*' | wc -l` → **`0`**（`0/373`）
- `PtiloShaftRankBadge`（响应式）与 `LegacyRankBadge`（wrapper）均零破坏兼容。
- 无需修改 `mirror/App.tsx`、`ui/App.tsx`、`PtiloShaftTrendingArtistCard.tsx` 或 `index.ts:32`。

## 5. 验证记录

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: local only`、`Auth: signed out`、`Engine: not running`、`IPC: not listening on 127.0.0.1:27654`（提示 `cannot read the IPC token /Users/glow/.zeron/ipc-token: Operation not permitted`） |
| `find nsh -name '*.gen.tsx' -not -path '*/node_modules/*' \| sort` | `0` | 仅剩 1 个：`nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen.tsx` |
| `git grep -n "PtiloShaftRankBadge" -- ':!node_modules' ':!target' ':!*.md'` | `0` | 共 39 行命中，4 个文件直接含 `.gen` 导入/导出 |
| `git grep -n "LegacyRankBadge" -- ':!*.md'` | `0` | 2 行：`index.ts:32`、`mirror/App.tsx:3` |
| `git status --short nsh/packages/venire-ui/src/components/shaft_rank_cards/ nsh/packages/venire-ui/src/index.ts` | `0` | 空输出（未改动任何源码或热点文件） |

## 6. 边界与说明

- 本轮为只读引用盘点与 1-line 安全切换 diff 交付，未修改源码、未生成/变更 UI、未采集截图，因此未标记为 `VERIFIED`。
- 待总控合入上述 rename + 3 处非热点 import + 1-line `index.ts` diff 后，建议在宿主机补跑 `nsh check` / `LaneC.test.tsx` 验证最终 `0/373`。
