---
id: 20261229-r78_hel-nsh59-stubs-search
from: group-nsh59-r78-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R78-HEL-NSH59-STUBS-SEARCH：`PtiloSearchBoardView.tsx:610` 离线降级文案最小对齐

- **任务编号**：`V29-R78-HEL-NSH59-STUBS-SEARCH`
- **基线判定**：`nsh/migration/handoffs/20261229-r77_hel-unwired-stubs.md`（§2.2）
- **当前仓库 HEAD**：`538eb6a1`（`2026-12-29 23:12:53 +0800 test(nsh-contracts): update bubble motion test and add R79 storage and rossi tests`）
- **改动边界**：仅修改 `nsh/workbench/PtiloSearchBoardView.tsx:610` 一行文案；未修改 `searchBackend*`、`searchErrorHelpers.ts`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`；未执行 `git commit`。
- **行数核验**：
  - `nsh/workbench/App.tsx`：`437` 行（符合 `AGENTS.md` `<= 600` 行红线）
  - `nsh/workbench/src/App.tsx`：`43` 行
  - `nsh/workbench/PtiloSearchBoardView.tsx`：`926` 行（符合 `<= 1000` 行硬上限）
- **验收状态**：本轮为单行离线横幅文案对齐，沙箱拦截 `/Users/glow/.nsh/bin/nsh` 未能跑通 NSH 测试，**不标为 `VERIFIED`**，待宿主复跑确认。

## 1. 变更内容

- 文件：`nsh/workbench/PtiloSearchBoardView.tsx:610`（位于 `{!backendStatus().ok ? (<Card testID="search-board-offline-banner">...) : null}` 内）
- 依据 R77 §2.2 判定，`PtiloSearchBoardView.tsx` 已完整接入 `searchBackend.ts` 真实检索接口，原提示属于 `!backendStatus().ok` 的合法离线降级横幅，并非未接线占位。将标题文案从「未接入」对齐为更贴合运行时连接状态的「暂不可用」：

```diff
--- a/nsh/workbench/PtiloSearchBoardView.tsx
+++ b/nsh/workbench/PtiloSearchBoardView.tsx
@@ -607,7 +607,7 @@ export function PtiloSearchBoardView(props: PtiloSearchBoardViewProps) {
                     <View class="flex-row items-center justify-between gap-[10px]">
                       <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
                         <Text class="text-[13px] font-bold" style={{ color: textPrimary() }}>
-                          离线降级提示 · Rust 后端未接入
+                          离线降级提示 · Rust 后端暂不可用
                         </Text>
                         <Text class="text-[11.5px]" style={{ color: textSecondary() }}>
                           {resolveBackendUnavailableMessage(backendStatus().error)}
```

## 2. 影响范围与引用核查

- `nsh/workbench/` 全量 TS/TSX 检索（`离线降级提示`、`Rust 后端未接入`、`search-board-offline-banner`）：
  - 修改前仅 `PtiloSearchBoardView.tsx:610` 命中 `离线降级提示 · Rust 后端未接入`，无任何单元测试断言该标题字符串。
  - `search/SearchResultsPane.test.tsx:51,72` 与 `search/searchFilterAndError.test.ts:93,98,101` 断言的是 `searchErrorHelpers.ts:83` 的 `"Rust 后端未接入（离线模式）"`，本次未改动 `searchBackend*` / `searchErrorHelpers.ts`，保持既有契约与测试兼容。
- `git status --short nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/search/`：`M nsh/workbench/PtiloSearchBoardView.tsx`。

## 3. 自主验证结果

- **项目 Skill**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 及 `AGENTS.md`。
- **目录关联**：已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）→ `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
- **Diff / 行数 / 状态核验**：通过（见上）。
- **待宿主复跑项**：沙箱拦截 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`），以下测试待宿主环境复跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  /Users/glow/.nsh/bin/nsh test search/searchFilterAndError.test.ts search/SearchResultsPane.test.tsx App.test.tsx
  ```

## 4. 后续建议（不越界）

- 若后续需统一整个搜索模块的离线措辞（含 `searchErrorHelpers.ts:83` 的 `"Rust 后端未接入（离线模式）"` 及对应测试断言），建议单开任务同步修改实现与测试。
