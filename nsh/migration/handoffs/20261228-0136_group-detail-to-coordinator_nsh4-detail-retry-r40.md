# NSH-4 Detail Concurrent Switch / Comments Refresh / Dismissible Error Banner Handoff (R40)

- **Wave**: `V28-IMPL-NSH4-DETAIL-RETRY-R40`
- **Task**: `NSH-4`（并发快速切图取消/丢弃旧请求、评论刷新保留旧列表、错误横幅可关闭语义）
- **Status**: `PARTIAL`（`tsc --noEmit` 过滤零错误、静态审计零违规；宿主机 `nsh test --offline` 因沙箱拦截 `/Users/glow/.nsh/` 仍报 `os error 17`，未做 4-Panel `Match(<=12px) >= 95%` 像素验收）
- **Forbidden Paths Touched**: 无（未改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）

## 代码改动清单

1. **`nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`**（`624` 行，`9` 处 `accessibilityLabel`）
   - `LaneBStatusNotice` 新增可选 `dismissLabel?: () => string | null` 与 `onDismiss?: () => void`，并在标题行右侧渲染 `close` 图标关闭按钮（`role="button"`，宽 `24` × 高 `24`），标题行设置 `width: "100%"` 且标题 `<Text>` 增加 `flex: 1` 与既有 `textOverflow: "ellipsis"` / `flexShrink: 1` / `minWidth: 0`。
   - 新增导出 `formatLaneBDismissA11yLabel(dismissLabel = "关闭", contextTitle?)`，为错误/状态横幅关闭按钮生成语义化无障碍标签。
   - `LaneBFailedPagePlaceholder` 透传可选 `onDismiss`。

2. **`nsh/workbench/DetailImageSession.test.tsx`**（`338` 行，`0` 处 `accessibilityLabel`）
   - 新增 `test("R40 rapid artwork switch discards stale detail/comments/image responses", ...)`：模拟作品 A 未完成时快速切至作品 B，验证 A 的迟到 `detail` / `comments` 响应被丢弃、B 的数据与评论正常落地，以及 B 内快速切页（`1 -> 0 -> 1`）不污染当前页与缓存映射。
   - 新增 `test("R40 comments refresh preserves existing list on pending & failure, and error banner dismiss", ...)`：验证评论刷新处于 `pending` 及随后 `failed` 时均保留旧评论列表（`length === 1`），再次重试成功后更新为 `2` 条，并验证 `actionError` 写入与关闭清空（`sessionError()` 回归 `null` 且不清空评论）。

## 验证结果

- **TypeScript 过滤校验** (`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`): `NO_R40_TSC_ERRORS`
- **静态审计** (`#[0-9a-fA-F]{3,8}|rgba\(|<svg|numberOfLines` 扫描 `DetailLaneBPrimitives.tsx`): `ZERO_VIOLATIONS`
- **`accessibilityLabel` 统计**:
  - `DetailLaneBPrimitives.tsx`: `9`
  - `DetailImageSession.test.tsx`: `0`
- **行数统计**:
  - `DetailLaneBPrimitives.tsx`: `624`
  - `DetailImageSession.test.tsx`: `338`

## 待办 / 阻塞项

- 在非沙箱宿主机终端（Zeron CLI）使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test --offline` 执行 `DetailImageSession.test.tsx` 与 `DetailCustomizerPreviewShowcase.test.tsx`。
- 采集错误横幅（含关闭按钮）与多页失败占位截图，完成 4-Panel `Match(<=12px) >= 95%` 验收。
