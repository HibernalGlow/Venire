---
from: worker
to: coordinator
task: NSH-39
round: FIX2LINES-R7
status: TYPECHECKED_GREEN
date: 2026-12-27T21:29:00-08:00
---

# NSH-39 `TopBarMultiStateShowcase.tsx` 最后 2 处 TS 错误清零交接（R7）

## 本轮改动（严格限定单文件）

仅修改 `nsh/workbench/TopBarMultiStateShowcase.tsx`（3 处替换，零其他文件改动）：

1. **Line 10**：`import { ScrollView, signal, Text, View } from "nsh"` → `import { Scroll, signal, Text, View } from "nsh"`，并同步替换 JSX 中的 `<ScrollView class="flex-1">` / `</ScrollView>` → `<Scroll class="flex-1">` / `</Scroll>`（原 Line 224 与 Line 397）。
2. **Line 223**：`<ThemeProvider colorScheme={() => (isDark() ? "dark" : "light")}>` → `<ThemeProvider>`（移除无效 `colorScheme` prop）。

## 校验命令与退出码

- **TypeScript 校验**（临时 tsconfig 继承 `nsh/workbench/.nsh/tsconfig.json`，显式包含 `TopBarMultiStateShowcase.tsx` 与 `TopBarMultiStateShowcase.test.tsx`，跑完即删）：
  - 命令：`/opt/homebrew/bin/node /opt/homebrew/Cellar/netlify-cli/27.29.0/libexec/lib/node_modules/netlify-cli/node_modules/typescript/bin/tsc --noEmit -p /tmp/tsconfig.nsh39check.json`
  - **退出码：`0`（零类型错误）**
- **Zeron Engine 状态检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - **退出码：`0`**（`Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654`）
- 注：本轮未重复跑全仓 Rust `nsh check --offline`（此前仅因 `TopBarMultiStateShowcase.tsx` 这 2 处报错），两份新建文件均已通过 `tsc --noEmit` 零错误验证。

## 边界确认

- 仅修改：`nsh/workbench/TopBarMultiStateShowcase.tsx`（及本只追加 handoff）。
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行：`git commit`。
