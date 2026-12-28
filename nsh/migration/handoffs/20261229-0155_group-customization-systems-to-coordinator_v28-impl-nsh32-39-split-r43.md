# V28-IMPL-NSH32-39-SPLIT-R43 Handoff（`freyaSharedStore.ts` 按职责拆分）

- **时间**: 2026-12-29 01:55
- **任务包**: `V28-IMPL-NSH32-39-SPLIT-R43`（`NSH-32` / `NSH-39` 实作）
- **约束遵守**: 未执行 `git commit`；未修改 `App.tsx` 或其他热点共享文件；保留 100% 公开导出（6 个类型 + `createFreyaSharedStore` + 全部 65 个返回成员）与 `resolveMobileDockTabs(..., includeWulfperl = false)`。

## 1. 拆分结果

| 文件 | 改动前行数 | 改动后行数 | 职责 |
| --- | ---: | ---: | --- |
| `nsh/workbench/src/freyaSharedStore.ts` | 1,383 行 | 946 行 | 响应式信号、后端 RPC 水合/写回、`resolve*` / `set*` / `switchActiveWorkspace`（保持全部导出兼容） |
| `nsh/workbench/src/freyaSharedStoreHelpers.ts` | 新增 | 511 行 | 纯类型、导航目录/默认工作区常量、KV 编解码、ENUM/hex/clamp 纯函数、`parseCustomizersImportPayload` 迁移解析器 |

## 2. 补充单测：`nsh/workbench/FreyaSharedStore.test.tsx`

- 新增用例：`R43 freyaSharedStoreHelpers pure unit tests: KV helpers, clamping, hex normalization & import parser`（文件现 1059 行）。

## 3. 待宿主机 / Zeron 执行命令

```bash
nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx
```
