---
id: 20261229-r77_hel-unwired-stubs
from: group-audit-r77-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R77-HEL：R76 §2.5 五个文件剩余「未接入 / DEFAULT_BOOKMARKS」只读逐行复核

- **任务编号**：`V29-R77-HEL-UNWIRED-STUBS`
- **基线报告**：`nsh/migration/handoffs/20261229-r76_hel-nsh59-recheck.md`（§2.5）
- **当前仓库 HEAD**：`55b45d4f`（`2026-12-29 22:43:31 +0800 fix(nsh-android): add KEYSTORE_PATH fallback to rossi keystore`）
- **边界与约束**：只读复核，未修改任何源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`；未执行 `git commit`。
- **`App.tsx` 行数核验**：`437` 行（符合 `AGENTS.md` `<= 600` 行红线）。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - `git -C /Users/glow/Base/Code/Freya/Venire log -1 --format="%h %ci %s"`（exit `0`）：`55b45d4f 2026-12-29 22:43:31 +0800 fix(nsh-android): add KEYSTORE_PATH fallback to rossi keystore`。
- **验收状态**：本轮为只读源码逐行判定，未改动 UI、未跑构建/测试、未采集四联图，**不标为 `VERIFIED`**。

## 1. 复核汇总表

| 文件 | R76 命中行 | 逐行判定汇总 | 生产接线现状 | 是否需改本文件 |
| --- | --- | --- | --- | --- |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | `[59, 150, 184, 195]`（`DEFAULT_BOOKMARKS`） | 4/4 **合法降级/显式 Fixture 开关**（`useFixtures()` 默认 `false`） | `AppWorkspacePages.tsx:142` 已挂载，但**未传真实收藏/Keep/历史数据 props** | 否（真缺口在调用方 `AppWorkspacePages.tsx`） |
| `nsh/workbench/PtiloSearchBoardView.tsx` | `[610]`（`未接入`） | 1/1 **合法降级/占位文案**（仅 `!backendStatus().ok` 时显示离线横幅） | `AppWorkspacePages.tsx:94` 已挂载真实搜索后端 | 否（可选润色文案） |
| `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx` | `[204, 323]`（`未接入`） | L204 **真功能缺口**（缺 `ensureBody` 回调直接报错）；L323 **合法降级提示**（缺 `webLauncher` 防御） | 全仓 **0 个生产调用方**（仅本文件内部定义；另存同名 `ptilo_novel_external_open.tsx`） | 否（需在详情页统一并接线回调） |
| `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx` | `[58, 145]`（`未接入`） | 2/2 单文件属**合法降级文案**；端到端属**真功能缺口**（无宿主注入真实 `hostProbe`/`renderBrowser`） | 仅测试与 `PtiloBrowserBubbleAdapter.tsx` 引用，无生产宿主注入 `hostProbe` | 否（保留兜底，宿主待注入） |
| `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx` | `[407, 421, 426, 431]`（`未接入`） | 4/4 **合法降级/显式状态文案**（`isUnwired = props.dataSourceReady !== true`） | 仅 `XPageDataWireHarness.tsx` / `XPageDataWire.test.tsx` 引用，**无生产路由挂载** | 否（保留状态机，路由待接线） |

## 2. 逐文件逐行判定与最小修复方案

### 2.1 `nsh/workbench/pages/PtiloLibraryPage.tsx`（`DEFAULT_BOOKMARKS`）

| 行号 | 代码摘要 | 判定 | 说明 |
| --- | --- | --- | --- |
| `59` | `import { DEFAULT_BOOKMARKS, ... } from "./ptilo_library_page_fixtures";` | 合法降级/Fixture | 仅导入声明，供 `useFixtures() === true` 分支使用。 |
| `150` | `props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null)` | 合法降级/Fixture | L133 定义 `const useFixtures = () => props.useFixtures === true;`，默认 `false` 返回 `null`。 |
| `184` | `? (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : []))` | 合法降级/Fixture | 公开收藏分支；默认 `false` 返回 `[]`，不会静默展示假数据。 |
| `195` | `(props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])).filter(...)` | 合法降级/Fixture | Keep 分支；默认 `false` 返回 `[]`。 |

- **关联调用方发现**：`nsh/workbench/src/AppWorkspacePages.tsx:142-160` 挂载 `<PtiloLibraryPage>` 时未传入 `bookmarks`、`privateBookmarks`、`keepItems`、`curationFolders`、`historyItems`、`siteTags`、`mirrorStats`、`loadState`（线上不显示假数据，但会长期落入空态「暂无收藏作品」）。
- **最小修复方案**：
  - 保留 `PtiloLibraryPage.tsx` 中受 `useFixtures()` 门控的 4 处引用（`PtiloLibraryRealData.test.tsx` 与 `PtiloLibraryRealDataHarness.tsx` 依赖显式 `useFixtures={true}`）。
  - 后续在 `AppWorkspacePages.tsx:142-160` 补传真实后端收藏/Keep/历史数据 props（并同步 `loadState`）。

### 2.2 `nsh/workbench/PtiloSearchBoardView.tsx`（`未接入`）

| 行号 | 代码摘要 | 判定 | 说明 |
| --- | --- | --- | --- |
| `610` | `离线降级提示 · Rust 后端未接入` | 合法降级/占位文案 | 位于 `{!backendStatus().ok ? (<Card testID="search-board-offline-banner">...) : null}`（L594）内，紧跟错误详情与「重新检测后端」按钮（`onPress={recheckBackendAndRefresh}`）；文件本身已接入 `searchBackend.ts` 真实检索接口。 |

- **最小修复方案**：无需功能性改动；如需更贴合运行时语义，仅可将 L610 文案微调为「离线降级提示 · Rust 后端暂不可用」（非阻塞）。

### 2.3 `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx`（`未接入`）

| 行号 | 代码摘要 | 判定 | 说明 |
| --- | --- | --- | --- |
| `204` | `: { read: null, error: "未接入 novel.read" };` | **真功能缺口** | `openPtiloNovelWithSystem` 在无 `preloadedText` 且未注入 `ensureBody` 时直接返回失败。全仓 `nsh/` 搜索 `openPtiloNovelWithSystem` 与 `PtiloNovelExternalOpenAdapter` 均无生产调用方。 |
| `323` | `message: "未接入 webLauncher，请在宿主中提供网页打开回调"` | 合法降级提示（伴随宿主接线缺口） | 缺 `webLauncher` 时给出明确错误通知而非静默吞错；但组件本身目前尚未被详情页接入。 |

- **额外发现**：`packages/venire-ui/src/components/detail/ptilo_novel_external_open.tsx` 也导出了同名 `PtiloNovelExternalOpenButton`。
- **最小修复方案**：
  1. 先明确详情页统一采用 `PtiloNovelExternalOpenAdapter.tsx` 还是 `ptilo_novel_external_open.tsx`，避免双份实现分叉。
  2. 接入详情页时由宿主注入真实 `ensureBody`（对接 `novel.read`）、`fileLauncher` 与 `webLauncher` 回调；保留 L204/L323 作为防御性兜底提示。

### 2.4 `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx`（`未接入`）

| 行号 | 代码摘要 | 判定 | 说明 |
| --- | --- | --- | --- |
| `58` | `detail: "当前宿主尚未接入 Otoban WebView 扩展，可在已集成环境使用或通过系统浏览器打开。"` | 合法降级文案（端到端为真功能缺口） | 位于 `DEFAULT_OTOBAN_HOST_PROBE.probe()`，结构化返回 `reason: "extension_not_integrated"` 与 `supportsExternalOpen: true`。 |
| `145` | `"当前宿主尚未接入 Otoban WebView 扩展，可在桌面或已集成环境使用，或通过系统浏览器打开。"` | 合法降级文案（端到端为真功能缺口） | 位于 `resolveOtobanUnavailableCopy()` 的 `extension_not_integrated` 分支，已配套「重新检测」「系统浏览器打开」按钮。 |

- **调用核查**：全仓 `nsh/` 搜索 `hostProbe` 仅出现在本文件内部；尚无生产宿主注入真实 Otoban WebView 探测或 `renderBrowser`。
- **最小修复方案**：
  - 保留 `DEFAULT_OTOBAN_HOST_PROBE` 与 L145 降级文案（`PtiloWebMediaAdapter.test.tsx` 已验证）。
  - 待宿主集成 Otoban WebView 扩展时，在 `PtiloBrowserTabViewAdapter` 调用处注入真实 `hostProbe`、`renderBrowser` 与 `onOpenExternal` 回调。

### 2.5 `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx`（`未接入`）

| 行号 | 代码摘要 | 判定 | 说明 |
| --- | --- | --- | --- |
| `407` | `accessibilityLabel={props.emptyTitle ?? (isUnwired ? \`${currentTitle()}未接入数据源\` : \`${currentTitle()}暂无内容\`)}` | 合法降级/显式状态文案 | `isUnwired = props.dataSourceReady !== true`（L105），与真实空列表状态已区分。 |
| `421` | `label={isUnwired ? "待接入数据源" : "空列表"}` | 合法降级/显式状态文案 | `Badge` 显式区分未接线与空列表。 |
| `426` | `{props.emptyTitle ?? (isUnwired ? \`${currentTitle()}未接入数据源\` : \`${currentTitle()}暂无内容\`)}` | 合法降级/显式状态文案 | 空态卡片标题。 |
| `431` | `"当前分区尚未接入数据源，请通过 bodySlot 传入视图内容或接入后端数据源后刷新。"` | 合法降级/显式状态文案 | 空态卡片说明文案。 |

- **调用核查**：全仓 `nsh/` 搜索 `Tree__PtiloXPageState_build` 仅见 `workbench/XPageDataWireHarness.tsx` 与 `workbench/XPageDataWire.test.tsx`，尚无生产路由挂载。
- **最小修复方案**：
  - 保留 `ptilo_x_page.tsx` 中 `isUnwired` 4 行状态提示（`XPageDataWire.test.tsx` 已覆盖）。
  - 后续在生产路由挂接 X 工作区（`NSH-29`）时传入真实 `bodySlot` 或 `dataSourceReady={true}` 及刷新/切分区回调。

## 3. 建议优先序（不越界执行）

1. **高**：在 `AppWorkspacePages.tsx:142-160` 为 `<PtiloLibraryPage>` 接上真实收藏/Keep/历史数据 props（解决线上空态）。
2. **中**：确认并统一小说外部打开组件（`PtiloNovelExternalOpenAdapter.tsx` vs `ptilo_novel_external_open.tsx`），接通 `novel.read` 与 `webLauncher`。
3. **中/低**：随平台集成节奏分别为 `PtiloBrowserTabViewAdapter` 注入 Otoban WebView `hostProbe`/`renderBrowser`，为 `Tree__PtiloXPageState_build` 挂接生产路由与数据源。
