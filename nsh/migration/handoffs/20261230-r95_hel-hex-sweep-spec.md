# NSH-78 举一反三：动态主题色硬编码橄榄绿/青色 Hex 全量扫描与逐文件替换规格

- **Task ID**: `V29-R95-HEL-NSH78-SWEEP-HEX`
- **Date**: 2026-12-29 (handoff filename: `20261230-r95_hel-hex-sweep-spec.md`)
- **Mode**: Read-only scan & spec only（未修改任何源码、未执行 `git commit`、未写 `done_queue.jsonl`）
- **Input Handoff Check**:
  - 目标前置文件 `nsh/migration/handoffs/20261230-r91_hel-dynamic-hex-scan.md` **不存在**。
  - `nsh/migration/handoffs/*r91*` 仅存在：`20261230-r91_hel-nsh48-wire-test.md`、`20261230-r91_hel-nsh76b-siteswitch-ac1.md`、`20261230-r91_hel-git-commit.md`。
  - 按指令回退执行只读扫描：`nsh/packages/venire-ui/src/components/search_workspace/`（56 个 `.ts/.tsx` 文件），并进一步扩大至 `nsh/packages/venire-ui/src/` 与 `nsh/workbench/` 全量只读 HSV 色相扫描（橄榄绿/鼠尾草绿 `h=65°..115°`、绿 `h=115°..160°`、青色 `h=160°..205°`，饱和度 `s>=8%`）。

---

## 1. 严格避让清单（本次规格排除、禁止并发修改）

| 关联任务 | 排除文件 |
| --- | --- |
| **NSH-78** | `nsh/workbench/PtiloSearchBoardView.tsx` |
| **NSH-76** | `nsh/workbench/src/appBackendController.ts`, `nsh/workbench/src/AppWorkspacePages.tsx`, `nsh/workbench/pages/PtiloMePage.tsx`, `nsh/workbench/pages/ptilo_me_page_parts.tsx`, `nsh/workbench/pages/ptilo_me_page_sections.tsx`, `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx` |
| **NSH-77** | `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`, `nsh/workbench/pages/ptilo_following_page_header.tsx` |
| **NSH-79** | `nsh/workbench/pages/ptilo_following_page_sections.tsx` |
| **NSH-80** | `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`, `nsh/workbench/src/DesktopDetailSidebarHost.tsx`, `nsh/workbench/App.tsx` |
| **共享热点 / AGENTS.md** | `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/` |

---

## 2. `search_workspace/` 扫描结论（56 文件）

- **硬编码 `#Hex` 命中数：0**（56 个文件中无任何 `#RGB` / `#RRGGBB` / `0x...` 橄榄绿或青色背景字面量）。
- **29 个文件**已接入 `useVenireExpressiveTheme()`。
- **27 个文件**未调用 `useVenireExpressiveTheme()`，其中仅 2 个文件含 `rgba(...)` 字面量（均为中性半透明或蓝强调透明色，非橄榄绿/青色背景）：
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx`：L350–351、L404–405、L422–423（6 处 `rgba(255,255,255,0.06..0.10)` / `rgba(0,0,0,0.06..0.08)`）。
  - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`：L214–215（`rgba(49,134,255,0.22/0.14)` 蓝强调底色）、L221–222（`rgba(242,243,245,0.68)` / `rgba(24,26,31,0.64)` 次要文字）。

**结论**：`search_workspace/` 本身**无**未接入动态主题的硬编码橄榄绿/青色背景 Hex，无需作为 NSH-78 举一反三的 Hex 清除主战场；真正的克隆硬编码色板位于 `downloads/`、`me/` 与 `workbench/src/PtiloExpressiveSlimRail.tsx`。

---

## 3. 全量扫描优先级总表（非避让文件）

| 优先级 | 文件路径 | 是否已调 `useVenireExpressiveTheme()` | 橄榄/绿/青 Hex 命中 | 总 Hex 行/数 | 影响面（静态引用数） | 建议动作 |
| --- | --- | --- | --- | --- | --- | --- |
| **P0** | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx` | 否 | **43** | 35 行 / 56 个 | 3 文件（Lane G `App.tsx`, `LaneG.test.tsx`, `Nsh48StorageHelpers.test.ts`） | 接入 `useVenireExpressiveTheme()`，全部替换克隆橄榄绿 Hex（与 `PtiloSearchBoardView` 同源色板） |
| **P0** | `nsh/workbench/src/PtiloExpressiveSlimRail.tsx` | 否 | **11** | 7 行 / 14 个 | **0 外部引用**（仅自引用） | 若继续保留则接入 `useVenireExpressiveTheme()`；否则由总控确认清理废弃文件 |
| **P1** | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts` | 否（纯 Token 模块） | **22** | 37 行 / 37 个 | **21 文件**调用 `getDownloadScheme` | 保留类型与非配色逻辑，逐步将下游渲染组件迁往 `useVenireExpressiveTheme()`，将 `PTILO_DOWNLOAD_SCHEME_*` 收敛为纯 fallback |
| **P1** | `nsh/packages/venire-ui/src/components/me/me_tokens.ts` | 否（纯 Token 模块） | **28** | 91 行 / 91 个 | **13 文件**调用 `getMeScheme`（含避让中的 `PtiloMeAccountHeader.tsx`） | 与 NSH-76 协同完成后，将 `getMeScheme` 消费方迁至 `useVenireExpressiveTheme()`；`me_tokens.ts` 仅留作静态兜底 |
| **P1** | `nsh/packages/venire-ui/src/components/settings/settings_tokens.ts` | 否（纯 Token 模块） | **9** | 42 行 / 43 个 | 设置域 Token 模块 | 同步检查消费方是否已走 `useVenireExpressiveTheme()`，避免静态橄榄绿回退覆盖动态种子色 |
| **P2** | `nsh/packages/venire-ui/src/ptilo_cards.tsx` | 否 | **7** | 18 行 / 22 个 | 公共卡片组件 | 将硬编码深绿底/边框 Tailwind 任意 Hex 改为 `useVenireExpressiveTheme().colors.*` |
| **P2** | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` | **是** | **1**（L599） | — | 下载存储面板 | L599 `inverseSurface` 硬编码替换为 `theme().colors.onSurface`（或补齐 `inverseSurface` role）；顺手关注 L78–79 `errorContainer` |
| **P2** | `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx` | 否 | **2**（L6 注释, L131） | 2 行 / 2 个 | **7 文件**（含 `PtiloOverlayArtworkCard.tsx`、`ptilo_recommend_page_cards.tsx`） | 核实 `#81D4C2` 是否为刻意语义收藏色；若需随动态主题联动，新增可选 `color` prop 默认取 `colors.tertiary` |
| **P2** | `nsh/workbench/WulfperlSkwirTabView.tsx` | 否 | **3**（L130, L344） | 17 行 / 24 个 | 2 文件（含避让中的 `AppWorkspacePages.tsx` 调用） | 仅修改本文件 L130/L344 绿强调色，接入 `useVenireExpressiveTheme()` 或与 Skwir 主题契约统一 |
| **P3（保留/不盲改）** | `tokens/venire_theme.ts`, `expressive/expressive_theme.tsx`, `chrome/chrome_tokens.ts`, `expressive/VenireEnergyDecorators.tsx`, `energy/energy_math.ts`, `sidebar/VenireSidebarNavItem.tsx`, `detail/detail_tokens.ts`, `src/skwirOpenContract.ts`, `src/freyaSharedStore*.ts`, `src/ptiloBackend.ts`, `*Showcase.tsx`, `PtiloStackReviewPlaygroundAdapter.tsx`, `PtiloQuickReviewStageAdapter.tsx` | 混合 | 若干 | — | 设计系统真源 / EnergyUI 固定色对 / 演示样例与封面兜底色 | **严禁批量替换为 `primaryContainer`**，保持真源与示例数据语义完整 |

---

## 4. `useVenireExpressiveTheme()` 可用语义色契约（已核验）

源自 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` 的 `VenireResolvedColors`：
- 背景/容器：`surface`、`surfaceContainerLowest`、`surfaceContainerLow`、`surfaceContainer`、`surfaceContainerHigh`、`surfaceContainerHighest`
- 强调/胶囊：`primary`、`onPrimary`、`primaryContainer`、`onPrimaryContainer`、`secondary`、`onSecondary`、`secondaryContainer`、`onSecondaryContainer`、`tertiary`、`onTertiary`、`tertiaryContainer`、`onTertiaryContainer`
- 文字/边框：`onSurface`、`onSurfaceVariant`、`outline`、`outlineVariant`
- 其他：`error`、`onError`、`inverseOnSurface`、`scrim`
- **缺失角色提示**：当前 `VenireResolvedColors` 尚无 `errorContainer`、`onErrorContainer`、`inverseSurface`。下游若需使用，建议提交 `shared-file-request` 给总控补充，或临时按 `isDark` 保留 semantic error container / 复用 `onSurface` 作为 `inverseSurface`。

---

## 5. 逐文件精确替换规格

### 5.1 P0 — `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx`

该文件与 `PtiloSearchBoardView.tsx` 命中**完全相同**的橄榄绿克隆色值（`#2E3D21` / `#D6E8C4` / `#1E231B` / `#C6E5A6` / `#25490F` / `#161B13`）。

- **前置修改**：
  - 引入 `import { useVenireExpressiveTheme } from "../expressive";`（或经 `../expressive/expressive_theme`）。
  - 三个组件 `PtiloDownloadSelectableOptionTileAdapter`、`PtiloDownloadRootEntryTileAdapter`、`PtiloDownloadNomediaEntryTileAdapter` 内调用 `const theme = useVenireExpressiveTheme(); const c = () => theme().colors;`。
  - `props.isDark` 可暂留为可选兼容字段（避免破坏 `LaneG.test.tsx` 与 `Nsh48StorageHelpers.test.ts` 调用签名），内部优先取 `theme().colors`。

- **精确行号替换表**：

| 组件 | 行号 | 当前硬编码 Hex（dark / light） | 目标动态 Token |
| --- | --- | --- | --- |
| `PtiloDownloadSelectableOptionTileAdapter` | L63 | `"#2E3D21"` / `"#D6E8C4"`（selected bg） | `c().primaryContainer` |
| `PtiloDownloadSelectableOptionTileAdapter` | L65 | `"#1E231B"` / `"#EAEEE5"`（unselected bg） | `c().surfaceContainer` |
| `PtiloDownloadSelectableOptionTileAdapter` | L69 | `"#C6E5A6"` / `"#25490F"`（selected fg） | `c().onPrimaryContainer` |
| `PtiloDownloadSelectableOptionTileAdapter` | L71 | `"#EFF3EB"` / `"#161B13"`（unselected fg） | `c().onSurface` |
| `PtiloDownloadSelectableOptionTileAdapter` | L75 | `"#B0CE92"` / `"#385A21"`（selected subFg） | `c().onPrimaryContainer`（配 `opacity: 0.82` 或直接用 `onPrimaryContainer`） |
| `PtiloDownloadSelectableOptionTileAdapter` | L77 | `"#9DA696"` / `"#566050"`（unselected subFg） | `c().onSurfaceVariant` |
| `PtiloDownloadSelectableOptionTileAdapter` | L112–116 | selected `"#A7D37C"` / `"#3E6B1E"`；idle `"#788173"` / `"#737D6D"`（glyph） | selected `c().primary`；idle `c().outline` |
| `PtiloDownloadRootEntryTileAdapter` | L140 | `"#25341A"` / `"#E1F0D2"`（active cardBg） | `c().primaryContainer` |
| `PtiloDownloadRootEntryTileAdapter` | L142 | `"#1E231B"` / `"#EAEEE5"`（idle cardBg） | `c().surfaceContainer` |
| `PtiloDownloadRootEntryTileAdapter` | L144 | `"#EFF3EB"` / `"#161B13"`（textPrimary） | `c().onSurface` |
| `PtiloDownloadRootEntryTileAdapter` | L145 | `"#9DA696"` / `"#566050"`（textMuted） | `c().onSurfaceVariant` |
| `PtiloDownloadRootEntryTileAdapter` | L148 | emphasized `"#2E3D21"` / `"#D6E8C4"`（chipBg） | `c().primaryContainer` |
| `PtiloDownloadRootEntryTileAdapter` | L149 | normal `"#282F24"` / `"#DCE3D5"`（chipBg） | `c().surfaceContainerHigh` |
| `PtiloDownloadRootEntryTileAdapter` | L153 | emphasized `"#C6E5A6"` / `"#25490F"`（chipFg） | `c().onPrimaryContainer` |
| `PtiloDownloadRootEntryTileAdapter` | L213 | `"#3B4634"` / `"#B8C7AD"`（SAF verify border） | `c().outlineVariant` |
| `PtiloDownloadRootEntryTileAdapter` | L237 | `"#2E3D21"` / `"#D6E8C4"`（activate pill bg） | `c().primaryContainer` |
| `PtiloDownloadRootEntryTileAdapter` | L243 | `"#C6E5A6"` / `"#25490F"`（activate pill fg） | `c().onPrimaryContainer` |
| `PtiloDownloadNomediaEntryTileAdapter` | L290 | `"#1E231B"` / `"#EAEEE5"`（bg） | `c().surfaceContainer` |
| `PtiloDownloadNomediaEntryTileAdapter` | L291 | `"#EFF3EB"` / `"#161B13"`（textPrimary） | `c().onSurface` |
| `PtiloDownloadNomediaEntryTileAdapter` | L292 | `"#9DA696"` / `"#566050"`（textMuted） | `c().onSurfaceVariant` |
| `PtiloDownloadNomediaEntryTileAdapter` | L315–316 | `"#A7D37C"` / `"#3E6B1E"`（unlocked glyph） | `c().primary` |
| `PtiloDownloadNomediaEntryTileAdapter` | L343–351 | locked `"#2A3026"/"#D7DFD1"`；hidden `"#2E3D21"/"#D6E8C4"`；visible `"#282F24"/"#DCE3D5"` | locked `c().surfaceContainerHighest`；hidden `c().primaryContainer`；visible `c().surfaceContainerHigh` |
| `PtiloDownloadNomediaEntryTileAdapter` | L361–363 | `"#C6E5A6"` / `"#25490F"`（hidden pill fg） | `c().onPrimaryContainer` |

*注*：L147/L152 危险态 `danger`（`#5A1A1A`/`#FADBD8` 与 `#FFB4AB`/`#93000A`）属于错误语义红，暂保留或待 `VenireResolvedColors` 补齐 `errorContainer` / `onErrorContainer` 后替换。

### 5.2 P0 — `nsh/workbench/src/PtiloExpressiveSlimRail.tsx`

当前 **0 外部调用方**。建议二选一：
- **方案 A（推荐）**：由后续执行波次确认无动态/外部引用后直接删除或归档。
- **方案 B（保留迁移）**：接入 `useVenireExpressiveTheme()`，按以下逐行替换：

| 行号 | 当前常量与硬编码 Hex（dark / light） | 目标动态 Token |
| --- | --- | --- |
| L21 | `railBg`: `"#10130E"` / `"#EEF2E9"` | `c().surfaceContainerLow` |
| L22 | `railBorder`: `"#1F251C"` / `"#D6DFCF"` | `c().outlineVariant` |
| L23 | `pillBg`: `"#1F261B"` / `"#DFE8D7"` | `c().surfaceContainer` |
| L24 | `activeBg`: `"#2E3D21"` / `"#CBE3B2"` | `c().primaryContainer` |
| L25 | `accent`: `"#A7D37C"` / `"#2E5B12"` | `c().primary` |
| L26 | `iconIdle`: `"#9DA696"` / `"#4E5947"` | `c().onSurfaceVariant` |
| L27 | `iconActive`: `"#E8F5DA"` / `"#1B3B08"` | `c().onPrimaryContainer` |

### 5.3 P1 — 静态 Token 表收敛（`downloads/ptilo_download_models.ts`、`me/me_tokens.ts`、`settings/settings_tokens.ts`）

- 这些文件是无组件上下文的纯 TS Token 常量表，**不要**在模块顶层调用 `useVenireExpressiveTheme()`。
- 正确迁移策略：
  1. 在各自域的组件侧（排除 NSH-76 已认领的 `PtiloMeAccountHeader.tsx`）改为直接消费 `useVenireExpressiveTheme().colors`。
  2. `ptilo_download_models.ts`（L172–212 `PTILO_DOWNLOAD_SCHEME_DARK/LIGHT`）有 21 个引用点、`me_tokens.ts`（L44+）有 13 个引用点：全部消费方迁完后，静态表仅保留为 `tryResolveM3Theme` 不可用时的兜底或标记 `@deprecated`。

### 5.4 P2 — 零星残留组件精确替换

1. **`nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`**（已接入 `useVenireExpressiveTheme()`）：
   - L599：`const inverseSurface = () => (theme().isDark ? "#E2E3D8" : "#2E312A");`
   - 替换：`const inverseSurface = () => theme().colors.onSurface;`（或待 `VenireResolvedColors` 补齐 `inverseSurface` 后使用 `theme().colors.inverseSurface`）。
2. **`nsh/packages/venire-ui/src/ptilo_cards.tsx`**：
   - L72 `border-[#242A24]` → 动态 `style={{ borderColor: c().outlineVariant }}`
   - L76、L80 `bg-[#101410]` → `style={{ backgroundColor: c().surfaceContainerLowest }}`
   - L98 `bg-[#1E2520]` → `style={{ backgroundColor: c().surfaceContainer }}`
   - L111 `bg-[#222824]` → `style={{ backgroundColor: c().surfaceContainerHigh }}`
   - L122 `bg-[#1B2220]` → `style={{ backgroundColor: c().surfaceContainer }}`
3. **`nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`**：
   - L131 `ctx.fillStyle = "#81D4C2";` → 新增可选 `activeColor?: string` prop（未传时可读取 `useVenireExpressiveTheme().colors.tertiary` 或保留设计系统语义色确认后再切）。
4. **`nsh/workbench/WulfperlSkwirTabView.tsx`**：
   - L130 `const accent = () => (dark() ? "#3AD17A" : "#0B8A42");` → 核实是否须保持 Skwir 绿色识别色，否则切到 `useVenireExpressiveTheme().colors.primary`。
   - L344 `color: "#00B853"`（图像类型徽标）→ 若需语义固定色则保留，否则走 `tertiary` / `primary`。

---

## 6. 后续落地与单测约束

1. **并行分工建议**：
   - Wave A（立即可做、零冲突）：`PtiloDownloadStorageTilesAdapter.tsx`、`ptilo_download_storage_panel.tsx`（L599）、`PtiloExpressiveSlimRail.tsx`（迁移或清理确认）、`ptilo_cards.tsx`。
   - Wave B（等 NSH-76 合入后）：批量迁移 `me_tokens.ts` 的其余 12 个消费方。
   - Wave C（独立任务）：迁移 `getDownloadScheme` 其余下载子组件到 `useVenireExpressiveTheme()`。
2. **单测规范（严守 `AGENTS.md`）**：
   - **严禁**任何 `node:*` 导入（如 `node:fs` / `node:assert` / `node:test`），统一使用 `nsh/test`（`test` / `expect`）。
   - 验证在至少两种动态种子色（`ptiloSage` 苔青绿 + 蓝青色如 `#006A8E` 或 `fuyunjian`）及 `light` / `dark` 模式下，被替换组件背景/文字/边框均随 `VenireExpressiveThemeProvider` 切换而变化，不再出现 `#2E3D21` / `#D6E8C4` / `#10130E` 死色。
   - 完成后执行 `cd nsh/workbench && nsh check --offline`（exit 0）。
