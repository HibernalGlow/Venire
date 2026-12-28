---
from: worker
to: coordinator
task: NSH-39
round: MOUNT-R10
status: MOUNT_ADDED_READY_FOR_TEST
date: 2026-12-27T21:45:00-08:00
---

# NSH-39 Showcase 补齐 `mount(...)` 交接（R10）

## 本轮改动（严格限定 2 个源码文件）

参考 `nsh/workbench/ExpressiveShowcase.tsx` 末尾的 `mount(ExpressiveShowcase);` 写法，已同时补齐：

1. **`nsh/workbench/DockCustomizerShowcase.tsx`**
   - 顶部导入 `mount`：`import { mount, Scroll, signal, Text, View } from "nsh";`
   - 末尾追加：`mount(DockCustomizerShowcase);`（L524）
2. **`nsh/workbench/TopBarMultiStateShowcase.tsx`**
   - 顶部导入 `mount`：`import { mount, Scroll, signal, Text, View } from "nsh";`
   - 末尾追加：`mount(TopBarMultiStateShowcase);`（L399）

## 校验与退出码

- `wc -l` / `tail -n 10` 确认行号：**退出码 `0`**。
- 本轮未在 sandbox 内重跑 `nsh test --offline`（待本机/Zeron 复跑 `DockCustomizerShowcase.test.tsx` 与 `TopBarMultiStateShowcase.test.tsx` 验证 UI 用例不再报错 `on screen: []`）。

## 边界确认

- 仅修改：`nsh/workbench/DockCustomizerShowcase.tsx`、`nsh/workbench/TopBarMultiStateShowcase.tsx` 及本只追加 handoff。
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行：`git commit`。
