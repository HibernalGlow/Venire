# V28-GEN-REWRITE-VENIRE-CORE-R45 Handoff

- **时间**：2026-12-28 19:08
- **任务**：`【V28-GEN-REWRITE-VENIRE-CORE-R45】` 原地重写 `nsh/packages/venire-ui/src/core/` 下全部 **9 个 `.gen.tsx` 文件**为真正可工作的强类型 NSH TSX 组件
- **状态**：`PARTIAL`（9 个文件全部重写并通过 Python 静态审计；沙盒离线未预装 `tsc` 且无 `nsh` CLI 权限，**宿主机需复验 `npx tsc --noEmit -p nsh/workbench/tsconfig.json` 与 `nsh check`**）
- **写域约束**：仅修改 `nsh/packages/venire-ui/src/core/*.gen.tsx` 与本 handoff；**未修改** `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；**未执行** `git commit`。

## 1. 全部 9 个重写文件前后对比矩阵

| 文件 | 重写前行数 | 重写后行数 | 消除 `props.scope` | 消除空 `<View />` | 导出函数数 | 静态校验 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| `ptilo_async_image.gen.tsx` | 84 | 226 | 23 | 20 | 7 | `OK` |
| `ptilo_glyph_icons.gen.tsx` | 12 | 28 | 3 | 2 | 1 | `OK` |
| `ptilo_native_drag.gen.tsx` | 37 | 78 | 5 | 6 | 3 | `OK` |
| `ptilo_p1_helpers.gen.tsx` | 10 | 24 | 0 | 1 | 1 | `OK` |
| `ptilo_performance.gen.tsx` | 16 | 25 | 0 | 2 | 2 | `OK` |
| `ptilo_retained_surface.gen.tsx` | 18 | 23 | 0 | 1 | 1 | `OK` |
| `ptilo_ui_strings_scope.gen.tsx` | 12 | 15 | 1 | 1 | 1 | `OK` |
| `ptilo_vector_icons.gen.tsx` | 18 | 73 | 3 | 4 | 2 | `OK` |
| `ptilo_viewport_checkpoint.gen.tsx` | 14 | 21 | 0 | 1 | 1 | `OK` |
| **合计** | **221** | **513** | **35** | **38** | **19** | **9/9 OK** |

## 2. 关键功能还原点（对照 `vendor/ptilo/flutter/lib/core/*.dart`）

- **`ptilo_async_image.gen.tsx`**：还原异步图片、失败回退（`BROKEN_IMAGE`）、缩略图垫层、淡入展示、揭示层与头像兜底（`PERSON`），接入 `useVenireExpressiveTheme()`。
- **`ptilo_glyph_icons.gen.tsx`**：复用 `nsh-m3` `<Icon>`，支持语义色兜底与装饰性/语义 `role`。
- **`ptilo_native_drag.gen.tsx`**：还原作品拖拽、下载拖拽与搜索拖放高亮遮罩。
- **`ptilo_p1_helpers.gen.tsx`**：`Tree__PtiloGestureHostState_build` 绑定 `Escape` 返回回调 `onBack`。
- **`ptilo_performance.gen.tsx`**：`Tree_PtiloPerformanceHost_efficientOf` 与性能宿主容器。
- **`ptilo_retained_surface.gen.tsx`**：按 `active` 信号切换 `display: "flex" | "none"` 保活表层。
- **`ptilo_ui_strings_scope.gen.tsx`**：语言环境作用域包装容器。
- **`ptilo_vector_icons.gen.tsx`**：复用 `nsh-m3` `<Icon>` 与品牌徽标（`Ptilo` 兜底徽标 + 标题省略）。
- **`ptilo_viewport_checkpoint.gen.tsx`**：视口检查点容器（透传 `testID` / `checkpointKey`）。

## 3. 校验结果与宿主机复验命令

- **Python 静态审计**（exit `0`）：9/9 文件全部 `gen=0, ph=0, scope=0, emptyView=0, keyIdx=0, hex=0, nol=0, svg=0, bal=True`，单文件最大 `226` 行。
- **TS / NSH 检查阻塞**：当前沙盒无本地 `tsc` 包（离线 `ENOTFOUND registry.npmjs.org`）且无 `~/.local/bin/nsh` 执行权限，**不标为 `VERIFIED`**。
- **宿主机复验命令**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire
  npx tsc --noEmit -p nsh/workbench/tsconfig.json 2>&1 | grep "src/core/"
  cd nsh/workbench && nsh check --offline
  ```
