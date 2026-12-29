---
id: 20261229-r76_hel-nsh59-recheck
from: group-audit-r76-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R76-HEL / NSH-59 假完成全仓只读复盘（对照 R61）

- **任务编号**：`V29-R76-HEL-NSH59-FAKE-DONE-RECHECK`
- **基线报告**：`nsh/migration/handoffs/20261228-r61_nsh59-fake-done.md`（2026-12-28）
- **当前仓库 HEAD**：`f9509622`（`2026-12-29 22:30:48 +0800 docs(nsh): archive completed R74-R75 handoffs`）
- **扫描范围**：`nsh/` 全仓（排除 `node_modules`、`target`、`dist`、`build`、`.git`、`.cargo`、`.nsh`、`screenshots`、`handoffs`、`archive`、`migration/ptilo_ast`）
  - 源码文件：**848 个**（非测试文件含 Showcase/Harness：**740 个**，合计 **209,598 行**）
- **边界与约束**：只读复盘，未修改任何源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`，未执行 `git commit`。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `nsh/migration/handoffs/20261228-r61_nsh59-fake-done.md`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- **验收状态**：本轮为只读源码统计复盘，未修改 UI、未采集四联图，**不标为 `VERIFIED`**。

## 1. 量化对比总表（R61 vs R76）

| 指标 | R61 基线（2026-12-28） | R76 当前（`f9509622`） | 净变化 | 结论 |
| --- | ---: | ---: | ---: | --- |
| 最初 9 个死按钮（生产代码） | **9 处**（3 空回调 + 6 缺 `onPress`） | **0 处**（原 9 处全部修复） | **-9 (-100%)** | 原项清零；另新发现 1 处 `onDragDelta={() => {}}` |
| 静默 `.catch(() => {})`（生产代码） | **16 处**（6 个文件） | **1 处**（原 16 处全部清零，新定位 `AppWorkspacePages.tsx:154`） | **-15 (-93.8%)** | 仅剩 1 处回退分支待收口 |
| 遗留 `.gen.ts` RPC 绑定 | **2 个** | **2 个** | **0 (0%)** | `catalog.gen.ts` / `search.gen.ts` 均仍在位 |
| 遗留 `.gen.tsx` 文件 | 0 个 | **0 个** | 0 | 保持清零 |
| Rust `todo!()` / `unimplemented!()` | 0 处 | **0 处** | 0 | 保持清零 |
| >1000 行生产文件（非测试） | **5 个** | **0 个** | **-5 (-100%)** | 全部拆至 600 行以内 |
| `App.tsx` 行数（红线 `<= 600`） | 421 行 | **437 行** | +16 行 | 仍符合 `AGENTS.md` 红线 |
| >1000 行测试文件（记录项） | 1 个（1059 行） | **1 个**（`FreyaSharedStore.test.tsx`，1059 行） | 0 | 非生产红线 |

## 2. 逐项核验明细

### 2.1 最初 9 个死按钮：0/9 剩余

| # | R61 原始位置 | R76 核验结果 | 证据 |
| --- | --- | --- | --- |
| 1 | `PtiloQuickReviewPageAdapter.tsx:312` `onNextBatch={() => {}}` | **已修复** | 现第 402 行已绑定 `onNextBatch={handleNextBatch}` |
| 2 | `PtiloQuickReviewPageAdapter.tsx:313` `onPreviousBatch={() => {}}` | **已修复** | 现第 403 行已绑定 `onPreviousBatch={handlePreviousBatch}` |
| 3 | `PtiloQuickReviewPageAdapter.tsx:318` `onOpenSettings={() => {}}` | **已修复** | 现第 408 行已绑定 `onOpenSettings={handleOpenSettings}` |
| 4 | `PtiloLibraryPage.tsx:535` `railItems.map` `<IconButton>` | **已修复** | 现第 294 行 `testID={\`lib-rail-${it.id}\`}`，`disabled={!onPress} onPress={onPress}` |
| 5 | `PtiloLibraryPage.tsx:544` `"快捷设置"` `<IconButton>` | **已修复** | 现第 304 行 `testID="lib-rail-quick-settings"`，`disabled={!canOpenQuickSettings} onPress={handleQuickSettings}` |
| 6 | `PtiloLibraryPage.tsx:547` `"展开侧栏"` `<IconButton>` | **已修复** | 现第 307 行 `testID="lib-rail-expand-sidebar"`，`disabled={!props.onToggleSidebarExpanded} onPress={props.onToggleSidebarExpanded}` |
| 7 | `PtiloLibraryPage.tsx:602` `"设置"` `<IconButton>` | **已修复** | 现第 351 行 `testID="lib-header-settings-btn"`，`disabled={!canOpenSettings} onPress={canOpenSettings ? handleOpenSettings : undefined}` |
| 8 | `PtiloLibraryPage.tsx:605` `"多窗口"` `<IconButton>` | **已修复** | 现第 354 行 `testID="lib-header-multiwindow-btn"`，`disabled={!props.onOpenMultiWindow} onPress={props.onOpenMultiWindow}` |
| 9 | `PtiloDiscoverPage.tsx:365` `"更多"` `<IconButton>` | **已修复** | 拆分至 `ptilo_discover_page_shared.tsx:372-380`，`testID="discover-more-btn"`，`onPress={() => setMoreOpen(!isMoreOpen())}` 并挂载 `<Menu>` |

全仓新增/残余核查：
- **1 处新发现生产空回调**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx:227` — `<PtiloFloatingDragHeader onDragDelta={() => {}} ... />`（`fullFloating` 模式拖拽增量为空回调）。
- **正则误报说明**：扫描 `<IconButton>` 缺 `onPress` 另命中 2 处，人工复核均非死按钮：`packages/venire-ui/src/components/chrome/PtiloTopBar.tsx:371`（`<Menu trigger={...}>` 子节点，由外层 `onOpenChange` 接管）、`workbench/pages/ptilo_discover_page_shared.tsx:319`（注释行）。
- Showcase / TestHarness 内空回调共 **39 处**，属展示/测试代码，不计入生产死按钮。

### 2.2 静默 `.catch(() => {})`：原 16 处清零，全仓现存 1 处

- R61 原 6 个文件 16 处（`App.tsx:119,123,137,158`、`PtiloFollowingPage.tsx:735`、`PtiloQuickReviewShellPage.tsx:94,99,104,109`、`appBackendController.ts:190,252,267`、`appBubblesController.ts:146,261`、`ptiloBackend.ts:289,608`）**全部清零**。
- 全仓新检出 **1 处生产代码**：
  - `nsh/workbench/src/AppWorkspacePages.tsx:154`：`void props.sharedStore.setSidebarExpanded(!props.sharedStore.sidebarExpanded()).catch(() => {});`
- 另有 1 处注释（`workbench/pages/PtiloFollowingPage.tsx:11`）和 1 处 Showcase/Test 文件（非生产）。

### 2.3 2 个 `.gen.ts` RPC 绑定：2/2 仍在

| 文件 | 当前行数 | 当前外部引用数 | 引用位置 |
| --- | ---: | ---: | --- |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | 589 | 3 | `migration/ptilo_ast/rpc/contracts.ts`、`workbench/search/booruCrossSourceContract.test.ts`、`workbench/src/ptilo/search.gen.ts` |
| `nsh/workbench/src/ptilo/search.gen.ts` | 18 | 2 | `packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts`、`workbench/.nsh/types/venire-ptilo-native.d.ts` |

### 2.4 原 5 个 >1000 行生产文件：0/5 剩余

| 文件 | R61 行数 | R76 行数 | 变化 | 比例 |
| --- | ---: | ---: | ---: | ---: |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 2014 | **585** | -1429 | -71.0% |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | 1804 | **520** | -1284 | -71.2% |
| `nsh/workbench/pages/PtiloFollowingPage.tsx` | 1801 | **573** | -1228 | -68.2% |
| `nsh/workbench/pages/PtiloSettingsPage.tsx` | 1058 | **394** | -664 | -62.8% |
| `nsh/workbench/src/freyaSharedStore.ts` | 1057 | **558** | -499 | -47.2% |

另查全仓所有非测试 `.ts/.tsx/.js/.jsx/.rs` 文件，**无任何文件 >1000 行**。

### 2.5 附带快查：R61 P0-2「未接入 / 静态样例兜底」文本

- **已清零（当前匹配 0 行）**：`PtiloMePage.tsx`（`未接入`）、`ptilo_me_page_parts.tsx`（`未接入`）、`PtiloRecommendPage.tsx`（`未接入`）、`ptilo_x_flare_home.tsx`（`view stub`）。
- **仍有命中（待后续任务逐一评估是合法降级文案还是真缺口）**：
  - `PtiloLibraryPage.tsx`：`DEFAULT_BOOKMARKS` 命中行 `[59, 150, 184, 195]`
  - `PtiloSearchBoardView.tsx`：`未接入` 命中行 `[610]`
  - `PtiloNovelExternalOpenAdapter.tsx`：`未接入` 命中行 `[204, 323]`
  - `PtiloWebMediaAdapter.tsx`：`未接入` 命中行 `[58, 145]`
  - `ptilo_x_page.tsx`：`未接入` 命中行 `[407, 421, 426, 431]`

## 3. 建议后续收口（不越界执行）

1. 收掉最后 1 处静默吞错：`nsh/workbench/src/AppWorkspacePages.tsx:154`（改为错误上报或日志提示）。
2. 评估/接线 `nsh/workbench/src/DesktopDetailSidebarHost.tsx:227` 的 `onDragDelta={() => {}}`（`fullFloating` 拖拽位移）。
3. 推进下线 `catalog.gen.ts`（589 行）与 `search.gen.ts`（18 行）至官方 `nshm` 桥接（`NSH-60`）。
