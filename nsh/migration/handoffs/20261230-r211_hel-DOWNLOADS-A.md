# R211B-HEL-DOWNLOADS-A 回执

- **任务**: 【V29-R211B-HEL-DOWNLOADS-A】NSH 禁用 API 清零（DOWNLOADS-A 分片，9 文件）
- **时间**: 2026-12-30
- **执行方式**: 仅在授权的 9 个文件范围内逐文件最小改动；未执行 `cargo`、未跑全仓测试、未执行 `git add` 或提交。
- **禁触检查**: 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

## 文件清单与改动情况

1. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter.tsx` — 已改（48 行 diff: `+`/`-`）
   - 2 处 `<Each>` → `.map()`（移除 `key=`，`opt()` / `emoji()` 改为直接值引用）
   - 3 处 `<If when={...}>` → 三元条件 `{cond ? (...) : null}`
2. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter.tsx` — 已改（66 行 diff）
   - 1 处 `<Each>` → `.map()`（移除 `key=`，`tok()` / `idx()` 改为直接值引用）
   - 2 处 `<If when={...}>` → 三元条件 `{cond ? (...) : null}`
3. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus.tsx` — 无需改动（已无禁用标签/属性）
4. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressParts.tsx` — 无需改动（已无禁用标签/属性）
5. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapterParts.tsx` — 已改（76 行 diff）
   - 1 处 `<Each>` → `.map()`（移除 `key=`，`root()` 改为直接值引用）
   - 4 处 `<If when={...}>` → 三元条件 `{cond ? (...) : null}`（含外层 `return props.open() ? (...) : null`）
6. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx` — 无需改动（已无禁用标签/属性）
7. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx` — 无需改动（已无禁用标签/属性；L72 `key` 为 JS 局部变量比较，非 JSX prop）
8. `nsh/packages/venire-ui/src/components/downloads/PtiloSaveWhileReadingAdapter.tsx` — 已改（104 行 diff）
   - 移除 `import { Each } from "nsh"`
   - 1 处 `<Each>` → `.map()`（移除 `key=`，`site()` 改为直接值引用）
9. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools.tsx` — 已改（127 行 diff）
   - 移除 `import { Each, Pressable } from "nsh"`
   - 2 处 `<Each>` → `.map()`（移除 `key=`）
   - 3 处 `<Pressable onPress={...}>` → `<View onClick={...} style={() => ({ cursor: "pointer", ... })}>`

`git diff --stat` 汇总：`5 files changed, 204 insertions(+), 217 deletions(-)`。

## 静态扫描前后对比（仅针对上述 9 个文件）

| 指标 | 改动前 | 改动后 | 说明 |
|---|---:|---:|---|
| `<Each>` / `</Each>` 标签 | 14 (7 对) | **0** | 全部改为 `.map()`（无 `key=`） |
| `<If>` / `</If>` 标签 | 18 (9 对) | **0** | 全部改为三元条件 |
| `<Pressable>` / `</Pressable>` 标签 | 6 (3 对) | **0** | 全部改为 `<View onClick=... style={{ cursor: "pointer", ... }}>` |
| `ScrollView` | 0 | **0** | — |
| `onCleanup` | 0 | **0** | — |
| `numberOfLines=` | 0 | **0** | — |
| JSX `key=` | 7 | **0** | 随 `<Each>` 移除；`PtiloDownloadThumbnailAdapter.tsx:L72` 为 JS 局部变量 |
| `fit=` | 0 | **0** | — |
| `accessibilityRole=` | 0 | **0** | — |
| `id=` | 0 | **0** | — |
| 裸写 `'tertiaryContainer'` / `'onTertiaryContainer'` 等 token 字符串 | 0 | **0** | — |
| 残留 `Each`/`If`/`Pressable` 导入 | — | **0** | — |
| 函数型 `accessibilityLabel` | 0 | **0** | 全部为字符串/模板字符串 |
| `errorContainer` / `onErrorContainer`（主题色字段属性） | 7 / 7 | 7 / 7 | 见下方说明，均来自 `getDownloadScheme()` / `theme().scheme`，非非法 JSX prop |
| `outline`（主题色字段属性） | 1 | 1 | `PtiloDownloadStorageTilesAdapter.tsx:L105` 的 `c().outline`，在 `useVenireExpressiveTheme().colors` 中合法定义 |

## 剩余风险与说明

1. **`errorContainer` / `onErrorContainer` / `outline` 属性保留说明**：
   - `ptilo_download_models.ts` 的 `PtiloDownloadColorScheme`（`getDownloadScheme()`）已明确定义 `errorContainer`、`onErrorContainer` 十六进制色值。
   - `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` 已明确定义 `readonly outline: string;`。
   - `theme().scheme.errorContainer` / `onErrorContainer` 为 `nsh-m3` 语义色值字段，而非裸字符串 token 或非法 JSX 属性，故未做破坏性删除。
2. **未执行运行时 / 截图对比验证**：
   - 按本分片要求“不跑 cargo、不跑全仓测试”，仅完成 9 文件静态扫描自检。
   - 调用 `/Users/glow/.local/zeron-cli/zeron status` 返回 `exit_code=126`（当前会话沙盒未授权 `/Users/glow/.local/zeron-cli`）。因此未将本分片标记为 `VERIFIED`。
3. **建议后续动作**：
   - 在具备 TypeScript / NSH workbench 环境的调度端做一次增量类型检查（`tsc --noEmit`）与 downloads 相关视图回归截图确认，尤其核对 `ptilo_download_center_tools.tsx` 中 `onClick` 交互及 `PtiloDownloadAutomationAdapter.tsx` / `PtiloDownloadPathPlannerAdapter.tsx` / `PtiloDownloadStorageAdapterParts.tsx` 中 `.map()` / 三元条件在运行时的响应式更新行为。
