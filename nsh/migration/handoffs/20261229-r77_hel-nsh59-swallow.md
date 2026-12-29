---
id: 20261229-r77_hel-nsh59-swallow
from: group-fix-r77-hel
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-29
---

# V29-R77-HEL / NSH-59 最后 1 处静默吞错修复

- **任务编号**：`V29-R77-HEL-NSH59-SWALLOW-FIX`
- **对照基线**：`nsh/migration/handoffs/20261229-r76_hel-nsh59-recheck.md`（R76 复盘定位全仓最后 1 处生产代码静默 `.catch(() => {})`）
- **修改文件**：`nsh/workbench/src/AppWorkspacePages.tsx`（共 237 行，仅修改第 154 行回退分支）
- **边界核查**：
  - 未修改 `nsh/workbench/App.tsx`（当前 437 行，符合 `AGENTS.md` `<= 600` 行红线）
  - 未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`
  - 未执行 `git commit`
- **验收状态**：已完成代码最小 diff 修复与静态 grep 复核；因本机沙箱/环境 PATH 与 `~/.nsh/bin` 未找到 `nsh` 可执行文件，未跑单测与四联图，**不标为 `VERIFIED`（待宿主复跑）**。

## 1. 修改说明

`AppWorkspacePages.tsx:154` 的 `onToggleSidebarExpanded` 默认回退分支原先使用 `.catch(() => {})` 静默吞掉 `props.sharedStore.setSidebarExpanded(...)` 的异常。
对照仓库内 `appBackendController.ts` 与 `appBubblesController.ts` 的既有错误处理风格，改为捕获错误对象、格式化消息并通过 `console.warn` 明确记录（不新增必填 prop、不改动 `App.tsx` 或其他业务行为）。

## 2. 前后 Diff

```diff
diff --git a/nsh/workbench/src/AppWorkspacePages.tsx b/nsh/workbench/src/AppWorkspacePages.tsx
index 0bf9a245..fa754e28 100644
--- a/nsh/workbench/src/AppWorkspacePages.tsx
+++ b/nsh/workbench/src/AppWorkspacePages.tsx
@@ -151,7 +151,10 @@ export function AppWorkspacePages(props: AppWorkspacePagesProps) {
           onOpenSettings={() => props.onSelectNav("settings")}
           onOpenQuickSettings={props.onOpenTopBarCustomizer}
           onToggleSidebarExpanded={props.onToggleSidebarExpanded ?? (() => {
-            void props.sharedStore.setSidebarExpanded(!props.sharedStore.sidebarExpanded()).catch(() => {});
+            void props.sharedStore.setSidebarExpanded(!props.sharedStore.sidebarExpanded()).catch((err) => {
+              const msg = err instanceof Error ? err.message : String(err);
+              console.warn("[AppWorkspacePages] setSidebarExpanded failed:", msg);
+            });
           })}
           onOpenMultiWindow={props.onOpenMultiWindow}
         />
```

## 3. 自主验证与复核证据

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Mode: synced`；`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `grep -rnE "\.catch\(\(\) => \{\s*\}\)" nsh/ --exclude-dir={node_modules,target,dist,build,.git,.cargo,.nsh,screenshots,handoffs,archive,ptilo_ast}` | `0` | **生产代码 0 处命中**；仅余 2 处非生产匹配（见下方明细） |
| `grep -rnE "\.catch\(\s*(\(\s*\)|_[a-zA-Z0-9]*)\s*=>\s*\{\s*\}\s*\)" nsh/ --exclude-dir={node_modules,target,dist,build,.git,.cargo,.nsh,screenshots,handoffs,archive,ptilo_ast}` | `0` | **生产代码 0 处命中**；仅余同样 2 处非生产匹配 |
| `wc -l nsh/workbench/App.tsx nsh/workbench/src/AppWorkspacePages.tsx` | `0` | `App.tsx`: `437` 行；`AppWorkspacePages.tsx`: `237` 行 |
| `which nsh \|\| ls -la /Users/glow/.nsh/bin/nsh` | `0` | `nsh not found in PATH or ~/.nsh/bin`（`nsh test` / 构建待宿主复跑） |

### Grep 复核明细

```text
nsh/workbench/DiscoverShowcase.test.tsx:219:  expect(followingSrc).not.toContain(".catch(() => {})");
nsh/workbench/pages/PtiloFollowingPage.tsx:11: *   (no silent `.catch(() => {})` swallowing, retryable error card, real `<Image>` covers/previews,
```

## 4. 后续待办

- 宿主环境复跑 `nsh` 类型检查与 `PtiloLibraryButtons.test.tsx` 等相关测试。
- R76 遗留的其他非本任务项（`DesktopDetailSidebarHost.tsx:227` 的 `onDragDelta={() => {}}`、`catalog.gen.ts` / `search.gen.ts`）保持不动，由各自后续任务处理。
