# Handoff: `[V28-R64-NSH-CHECK-FULL-SWEEP]`

- **任务**: 运行全仓 `cd nsh/workbench && nsh check --offline` 并针对 R62/R63 新改动引发的任何 TS 报错当场清零至 `errors=0`
- **日期**: `2026-12-28`（本地 `glow-air`）
- **状态**: `PARTIAL`（**未标记为 `VERIFIED`** — 当前 `client:run_command` 沙箱对 `/Users/glow/.nsh/bin/nsh` 报 `Operation not permitted`（exit `126`），且 `zeron` IPC 未监听 `127.0.0.1:27654`，本地亦无全局或 `node_modules/.bin/tsc`；已完成全仓 759 个 TS/TSX 文件的 Bun Transpiler 语法扫描与 R62/R63/未提交 42 个 TS/TSX 文件的相对导入/命名导出静态核验，全部零报错）
- **Git 提交**: 未执行 `git commit`
- **红线核对**: 未改动 `vendor/`（保留既有 ` ? vendor/ptilo`）；`nsh/workbench/App.tsx` 为 `434` 行（`<= 600`）；未改动任何源码文件（静态与语法扫描未发现 R62/R63 引发的语法/导入/导出错误）

## 1. 验证命令与退出码

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh check --offline` | `126` | 阻塞：`/bin/sh: line 2: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `ls -la /Users/glow/.nsh /Users/glow/.nsh/bin /Users/glow/.local/bin` | `1` | 阻塞：`Operation not permitted`（沙箱限制读取/执行 `~/.nsh` 与 `~/.local/bin`） |
| `bun` (`1.4.5`) `Bun.Transpiler` 全仓语法扫描（`nsh/workbench`、`nsh/packages/venire-ui/src`、`nsh/packages/reader-kit/src`） | `0` | `SCANNED=759 OK=759 SYNTAX_ERRORS=0` |
| Python 相对导入与合并冲突标记扫描（R62/R63 提交 + 当前未提交，共 42 个 TS/TSX 文件） | `0` | `ISSUES FOUND: 0` |
| Python 相对路径命名导入/导出匹配核验（42 个 TS/TSX 文件） | `0` | `MISSING_OR_BROKEN=0` |
| `wc -l nsh/workbench/App.tsx` | `0` | `434 nsh/workbench/App.tsx`（符合 `<= 600`） |

## 2. 覆盖范围

- **R62/R63 已提交 TS/TSX 文件**（`2e0de607~5..HEAD`）：涵盖 `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts`、`nsh/packages/venire-ui/src/{components/detail,local_ranking,quick_review,settings,sidebar,web_media,x,i18n}/...`、`nsh/workbench/{Nsh42*,Nsh65*,Ptilo*,SyncSettingsParity*,XPageDataWire*,pages/*,search/*,src/*}` 等 34 个文件。
- **工作区当前未提交改动 TS/TSX 文件**：
  - `M nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`
  - `M nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
  - `M nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
  - `M nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`
  - `M nsh/workbench/NovelNshmPoc.test.tsx`
  - `M nsh/workbench/pages/PtiloLibraryPage.tsx`
  - `M nsh/workbench/pages/ptilo_library_page_fixtures.tsx`
  - `M nsh/workbench/pages/ptilo_library_page_sections.tsx`
  - `?? nsh/workbench/Nsh68NavMotion.test.tsx`
  - `?? nsh/workbench/PtiloLibraryRealData.test.tsx`

## 3. 剩余步骤（待宿主终端执行语义级 `tsc`）

1. 在宿主终端（非受限沙箱）执行真实全仓语义类型检查：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   ```
2. 若宿主终端 `nsh check --offline` 仍报出 R62/R63/R64 类型错误（如严格空值、泛型推断、prop 类型不兼容），在对应文件修复至 `errors=0` 并补充本交接记录。
3. 本任务未涉及 UI 视觉改动，未采集截图或生成四联图；若需关闭本卡，请在宿主终端确认 `nsh check --offline` 退出码为 `0`。
