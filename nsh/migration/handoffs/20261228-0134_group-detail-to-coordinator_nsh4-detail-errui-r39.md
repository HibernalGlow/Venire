# NSH-4 Detail Error UI / A11y / Multi-Page Placeholder Handoff (R39)

- **Wave**: `V28-IMPL-NSH4-DETAIL-ERRUI-R39`
- **Task**: `NSH-4` (`PtiloImageDetailPage` / `DetailLaneBPrimitives` 网络失败重试无障碍、多页失败占位与窄屏截断实作)
- **Status**: `PARTIAL`（`tsc --noEmit` 过滤零错误、静态审计零违规；宿主机 `nsh test --offline` 因沙箱拦截 `/Users/glow/.nsh/` 仍报 `os error 17`，未做 4-Panel `Match(<=12px) >= 95%` 像素验收）
- **Forbidden Paths Touched**: 无（未改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）

## 代码改动清单

1. **`nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`**（`575` 行，`8` 处 `accessibilityLabel`）
   - `LaneBStatusNotice` 标题 `<Text>` 增加窄屏截断保护：`textOverflow: "ellipsis"`, `flexShrink: 1`, `minWidth: 0`（无 `numberOfLines`）。
   - `LaneBStatusNotice` 重试按钮 `accessibilityLabel` 接入 `formatLaneBRetryA11yLabel(props.actionLabel?.() ?? "重试", props.title())`。
   - 新增导出 `formatLaneBRetryA11yLabel(actionLabel, contextTitle?)` 与 `LaneBFailedPagePlaceholder`（多页图加载失败占位卡片，含页码越界保护 `safeTotal`/`safeIndex`、`第 X / Y 页加载失败` 文案与重试按钮无障碍标签）。
   - 注：复查发现此前补丁脚本将调用点插入在存在性守卫之前导致定义被跳过，已在本轮补齐并经 `tsc` 校验通过。

2. **`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`**（`989` 行，`<= 1000`，`16` 处 `accessibilityLabel`）
   - 封面/多页错误占位卡片支持多页文案区分（`第 X / Y 页加载失败` vs `封面加载失败`），增加窄屏截断保护（`textOverflow: "ellipsis"`, `maxWidth: "100%"`），并为重试按钮补充描述性 `accessibilityLabel`。
   - `commentsError` 重试按钮补充 `accessibilityLabel="重试加载评论列表"`。
   - `sessionError` 重试按钮补充 `accessibilityLabel="重试加载作品详情会话"`。

3. **`nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`**（`474` 行）
   - 引入 `formatLaneBRetryA11yLabel` 并新增 `test("R39 retry button a11y labels & multi-page failure text guards", ...)` 断言。

## 验证结果

- **TypeScript 过滤校验** (`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`): `NO_R39_TSC_ERRORS`
- **静态审计** (`#[0-9a-fA-F]{3,8}|rgba\(|<svg|numberOfLines` 扫描 `DetailLaneBPrimitives.tsx` 与 `PtiloImageDetailPage.tsx`): `ZERO_VIOLATIONS`
- **`accessibilityLabel` 统计**:
  - `DetailLaneBPrimitives.tsx`: `8`
  - `PtiloImageDetailPage.tsx`: `16`
  - `DetailCustomizerPreviewShowcase.test.tsx`: `0`
- **行数统计**:
  - `DetailLaneBPrimitives.tsx`: `575`
  - `PtiloImageDetailPage.tsx`: `989`（仍在 `<= 1000` 门禁内）
  - `DetailCustomizerPreviewShowcase.test.tsx`: `474`

## 待办 / 阻塞项

- 在非沙箱宿主机终端（Zeron CLI）使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test --offline` 验证 `DetailCustomizerPreviewShowcase.test.tsx` 与 `DetailImageSession.test.tsx`。
- 采集桌面/移动端错误重试态与多页失败占位截图并完成 4-Panel `Match(<=12px) >= 95%` 验收。
