# V29-R78-HEL-FIX-FREYASTORE-TESTS — FreyaSharedStore 测试 2 处真实失败修复

- **日期**: 2026-12-29
- **任务 ID**: `V29-R78-HEL-FIX-FREYASTORE-TESTS`
- **执行通道**: Helium (`--neon-limited`)
- **修改范围**: 仅 `nsh/workbench/FreyaSharedStore.test.tsx`（未执行 `git commit`，未触碰 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）

## 根因分析

### 1. 第 328 行：`expected "单站" to be "4K"`
- `nsh/workbench/src/ptiloBackend.ts`（第 884–886 行）中的 `normalizeWorkspaceRecord(raw)` **不透传**输入对象的 `raw.badgeText`，而是根据启用 provider 实例数确定性生成：
  ```ts
  const badgeText = isSingleSite
    ? (isStandaloneSite ? (id === "telegram" ? "消息" : "社交") : id === "ptilo" ? "Pixiv" : "单站")
    : `${enabledInstances.length}源`;
  ```
- 测试 fixture `buildDefaultWorkspaces()` 中 `wallhavenWs` 仅有 1 个启用的 provider（`instanceId: "wallhaven"`），因此 `isSingleSite === true`、`isStandaloneSite === false` 且 `id !== "ptilo"`，`normalizeWorkspaceRecord` 实际生成的 `badgeText` 恒为 `"单站"`（fixture 中传入的 `badgeText: "4K"` 被忽略）。
- `store.popoverWorkspaces()`（`nsh/workbench/src/freyaSharedStore.ts` 第 435–444 行）直接透传 `w.badgeText`。
- **修复**: 将测试断言从 `expect(popovers[0].badgeText).toBe("4K")` 修正为 `expect(popovers[0].badgeText).toBe("单站")`。

### 2. 第 962 行：`R42 legacy config key migration` 在 `--target` 下直调 `PtiloBackend.dispatchJson`
- 该用例第 961 行调用 `createFreyaSharedStore()` 时未传入 mock `adapter`，导致 `adapter` 回退至 `DEFAULT_ADAPTER`（`nsh/workbench/src/freyaSharedStoreTypes.ts`）。
- 执行 `store.importCustomizersSnapshot(...)` 时会调用 `adapter.saveSetting(...)`，进而触发 `ptiloBackend.ts` 的 `dispatchRpc` -> `PtiloBackend.dispatchJson`。
- 其余用例均通过 `createMockAdapter()` 注入内存 mock adapter。
- **修复**: 注入 `const { adapter } = createMockAdapter(); const store = createFreyaSharedStore(adapter);`。

## 前后 Diff（仅本任务修改的 2 处）

```diff
--- a/nsh/workbench/FreyaSharedStore.test.tsx
+++ b/nsh/workbench/FreyaSharedStore.test.tsx
@@ -325,7 +325,7 @@ test("multi-workspace switching, session round-trip & sidebar/popover metadata",
   // Sidebar & popover preserve orderedWorkspaces order and metadata
   expect(store.sidebarWorkspaces().map((w) => w.id)).toEqual(["wallhaven", "ptilo", "minimal"]);
   const popovers = store.popoverWorkspaces();
-  expect(popovers[0].badgeText).toBe("4K");
+  expect(popovers[0].badgeText).toBe("单站");
   expect(popovers[0].pinned).toBe(true);
   expect(popovers[2].pinned).toBe(false);
 
@@ -958,7 +958,8 @@ test("R39 freya_defaults alignment: IN_TOP_BAR bubble, cardAspectMode, fixedHero
 });
 
 test("R42 legacy config key migration: flat topBar, dock/shape/cards aliases & mobile wulfperl stays hidden", async () => {
-  const store = createFreyaSharedStore();
+  const { adapter } = createMockAdapter();
+  const store = createFreyaSharedStore(adapter);
   const res = await store.importCustomizersSnapshot({
     // No schemaVersion (legacy v0 payload)
     ptiloAccount: { token: "strip-legacy-token" },
```

> 说明：`git diff` 同时显示第 855 行存在工作区既有改动（`exported as unknown as Record<string, unknown>`），本任务未触碰该行。

## 验证状态

- **Zeron CLI 状态**（`/Users/glow/.local/zeron-cli/zeron status`）: Engine `running (pid 695)`，Mode `synced`，IPC `not listening on 127.0.0.1:27654`。
- **`nsh test` 实测**: 沙箱拦截 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted` / `client.permission_denied`，未在本会话关联 `~/.nsh/bin`）。
- **待宿主复跑命令**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  /Users/glow/.nsh/bin/nsh test --target macos --headless FreyaSharedStore.test.tsx
  ```
- **边界遵守**: 未执行 `git commit`，未修改 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`；未写入 `done_queue.jsonl`（按要求避免额外目录审批）。
