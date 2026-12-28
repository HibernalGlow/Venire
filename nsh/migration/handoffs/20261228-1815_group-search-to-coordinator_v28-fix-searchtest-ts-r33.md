# Handoff: group-search -> coordinator (`V28-FIX-SEARCHTEST-TS-R33`)

- **From**: `@group-search`
- **To**: `coordinator`
- **Task**: `NSH-5` / `search/SearchResultsPane.test.tsx` `TS2353` 修复与空错态/截断/hex 核查
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（已移除 `OpenOptions` 非法 `props` 字段并清零测试文件内 16 处硬编码 hex；`nsh check` 待宿主机复跑确认 0 errors）

## 1. 写域与边界合规
- 仅写：
  - `nsh/workbench/search/SearchResultsPaneTestHarness.tsx`（新增，无硬编码 hex）
  - `nsh/workbench/search/SearchResultsPane.test.tsx`（修复 `TS2353`）
  - 本 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 修复内容
1. **TS2353 根因**：`nsh/test` 的 `open(file, options)` `OpenOptions` 不含 `props` 字段，R32 中 `SearchResultsPane.test.tsx` 第 23、74 行误传了 `props`。
2. **修复方案**：
   - 新增 `nsh/workbench/search/SearchResultsPaneTestHarness.tsx`，通过 `VenireExpressiveThemeProvider` + `useVenireExpressiveTheme()` 注入动态主题色（**0 硬编码 hex**），提供 `empty_works` / `empty_artist` / `empty_novel` / `empty_local` / `error` / `long_titles` 6 态切换。
   - 改写 `nsh/workbench/search/SearchResultsPane.test.tsx` 为 `open("./SearchResultsPaneTestHarness.tsx", { platform: "macos", width: 720, height: 480 })`，同时移除原 R32 测试对象里的 **16 处硬编码 hex**，覆盖 `sourceToProviderId`、4 种空态、错误重试态与长标题截断渲染断言。

## 3. `nsh/workbench/search/` 全目录卫生核查
| 文件 | 行数 | 硬编码 hex | `numberOfLines` | 内联 `<svg>` | `textOverflow: "ellipsis"` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `SearchFilterDialog.tsx` | 134 | **0** | **0** | **0** | 0 |
| `SearchIcons.tsx` | 224 | **0** | **0** | **0** | 0 |
| `SearchResultsPane.tsx` | 358 | **0** | **0** | **0** | **6**（标题/画师/路由/小说均已截断保护） |
| `searchBackend.ts` | 633 | **0** | **0** | **0** | 0 |
| `SearchResultsPaneTestHarness.tsx` | 新增 | **0** | **0** | **0** | 0 |
| `SearchResultsPane.test.tsx` | 修复 | **0**（原 16） | **0** | **0** | 0 |

## 4. 后续复验
- 当前会话未挂载 `/Users/glow/.local/bin`（`nsh`）与 Zeron MCP 工具，请在宿主机终端执行：
  `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline`
  确认 `TS2353` 清零。
