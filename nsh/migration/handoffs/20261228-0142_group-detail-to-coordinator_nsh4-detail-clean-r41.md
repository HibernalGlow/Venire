# NSH-4 VenireDetailScheme Field Audit & Contrast Fix Handoff (R41)

- **Wave**: `V28-IMPL-NSH4-DETAIL-CLEAN-R41`
- **Task**: `NSH-4`（`components/detail/*.tsx` 对 `VenireDetailScheme` 字段引用全检、修复错误重试按钮同色不可读缺陷、补充 `DetailParityShowcase.test.tsx` 断言）
- **Status**: `PARTIAL`（`tsc --noEmit` 过滤零错误、`.onError` 全目录零引用、静态审计零违规；宿主机 `nsh test --offline` 因沙箱拦截 `/Users/glow/.nsh/` 仍报 `os error 17`，未做 4-Panel `Match(<=12px) >= 95%` 像素验收）
- **Forbidden Paths Touched**: 无（未改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）

## 核查发现与代码修复

1. **`VenireDetailScheme` 字段核查（`components/detail/*.tsx` 全目录）**
   - `VenireDetailScheme` 共导出 `26` 个字段，**不包含 `onError`**；错误相关有效字段为 `error`、`errorContainer`、`onErrorContainer`。
   - 全目录 `.tsx` 扫描确认 **`NO_ONERROR_REF`**（零 `.onError` 引用）；`VenireDetailTagChip.tsx` 的 `colors().bg / borderWidth / borderColor / fg` 属组件局部计算对象，非 `VenireDetailScheme`。

2. **`nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`**（`626` 行）
   - 核查发现 `LaneBStatusNotice` 的错误态重试按钮此前使用 `backgroundColor: props.scheme().error` 与 `color: props.scheme().error`，存在**背景与文字同色不可读**缺陷。
   - 已修复为高对比描边按钮：`borderWidth: isError() ? 1 : 0`、`borderColor: isError() ? props.scheme().error : "transparent"`、`backgroundColor: isError() ? props.scheme().surfaceContainerLowest : props.scheme().primaryContainer`、`color: isError() ? props.scheme().error : props.scheme().onPrimaryContainer`（全部为 `VenireDetailScheme` 合法字段，未引入 `onError`）。

3. **`nsh/workbench/DetailParityShowcase.test.tsx`**（`205` 行）
   - 新增 `test("R41 VenireDetailScheme exposes valid error tokens and omits undefined onError", ...)`：覆盖 Dark/Light × Energy/Calm 4 套主题，断言 `error` / `errorContainer` / `onErrorContainer` 非空、`onErrorContainer !== errorContainer` 且 `"onError" in scheme === false`。

## 验证结果

- **TypeScript 过滤校验** (`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`): `NO_R41_TSC_ERRORS`
- **`.onError` 全目录扫描** (`nsh/packages/venire-ui/src/components/detail/`): `NO_ONERROR_REF`
- **静态审计** (`#[0-9a-fA-F]{3,8}|rgba\(|<svg|numberOfLines` 扫描 `DetailLaneBPrimitives.tsx`): `ZERO_VIOLATIONS`
- **行数统计**:
  - `DetailLaneBPrimitives.tsx`: `626`
  - `DetailParityShowcase.test.tsx`: `205`

## 待办 / 阻塞项

- 在非沙箱宿主机终端（Zeron CLI）使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test --offline` 执行 `DetailParityShowcase.test.tsx`、`DetailImageSession.test.tsx` 与 `DetailCustomizerPreviewShowcase.test.tsx`。
- 补充修复后错误重试按钮截图并完成 4-Panel `Match(<=12px) >= 95%` 验收。
