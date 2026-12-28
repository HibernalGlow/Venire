# [V28-DETAIL-FIXTEST-R10] 修复 `DetailCustomizerPreviewShowcase.test.tsx` L83 断言

- **任务编号**：`V28-DETAIL-FIXTEST-R10`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`COMPLETE`
- **边界核查**：仅修改 `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（L83）；未修改 `detail_customizer_contract.ts`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 核查与改动
- 核对 `detail_customizer_contract.ts` 中 `normalizePtiloDetailZoneConfig`：当输入 `moduleOrder: ["tags", "identity", "comments"]` 且 `tabsMode: "module"` 时，规范化函数会**保留显式传入顺序**（首项为 `"tags"`），并从 `baseOrder` 补齐缺失的 `"tabs"`（追加在后）。
- 已将 `DetailCustomizerPreviewShowcase.test.tsx:83` 从：
  ```ts
  expect(custom.globalZone.moduleOrder[0]).toBe("tabs");
  ```
  修正为：
  ```ts
  expect(custom.globalZone.moduleOrder[0]).toBe("tags");
  expect(custom.globalZone.moduleOrder.includes("tabs")).toBe(true);
  ```

## 命令与退出码
- `client:replace_file_content`（1 处替换）：**success**
- 交由宿主环境复跑 `nsh test --offline --target macos --headless DetailCustomizerPreviewShowcase.test.tsx` 验证 `2/2` 全绿。
