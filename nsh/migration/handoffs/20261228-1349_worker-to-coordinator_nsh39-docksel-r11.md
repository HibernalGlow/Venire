---
from: worker
to: coordinator
task: NSH-39
round: DOCKSEL-R11
status: SELECTOR_FIXED_READY_FOR_TEST
date: 2026-12-27T21:49:00-08:00
---

# NSH-39 `DockCustomizerShowcase.test.tsx` 选择器消歧交接（R11）

## 本轮改动（严格限定单文件）

1. **`nsh/workbench/DockCustomizerShowcase.test.tsx`**
   - 将 `await app.press("显示中");` 改为 `await app.press("显示中 >> nth=4");`，消除 `显示中 matches 5 pressable views` 的多匹配报错（其余逻辑与断言保持不变）。

## 校验与边界确认

- 本轮仅修改上述 1 行选择器；未运行 `nsh test --offline`（待本机/Zeron 复跑确认 `2/2` 全绿）。
- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
