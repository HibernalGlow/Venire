# NSH-4 PtiloImageDetailPage Split Handoff (R43)

- **Wave**: `V28-IMPL-NSH4-SPLIT-999-R43`
- **Task**: `NSH-4`（将触碰 1000 行红线的 `PtiloImageDetailPage.tsx`（999 行）按职责拆分为 `<= 650` 行的同目录子模块，保持全部导出名与类型签名不变）
- **Status**: `PARTIAL`（拆分完成、两文件均 `<= 650` 行、`tsc --noEmit` 过滤零错误、静态审计零违规；宿主机 `nsh test --offline` 因沙箱拦截 `/Users/glow/.nsh/` 仍报 `os error 17`，未做 4-Panel `Match(<=12px) >= 95%` 像素验收）
- **Forbidden Paths Touched**: 无（未改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）

## 拆分结果与行数

| 文件 | 拆分前 | 拆分后 | 职责 |
|---|---:|---:|---|
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` | `999` | **`594`** | 状态编排、自定义配置/工具栏重排、桌面 `VenireNonModalSideDrawer` / 移动 `VenireControlDial` 响应式壳层与对外导出 |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx` | 新增 | **`447`** | `formatCompactCount`、`PtiloDetailCommentsList`、`PtiloDetailModuleCard`（`identity` / `tags` / `comments` / `stats`）、`PtiloDetailMediaStage`（画廊卡片、缺失/失败封面占位、双击缩放、缩略图 Dock） |

## 导出签名保留确认

- `PtiloImageDetailPage.tsx` 完整保留既有导出，名称与类型签名零变更：
  - `export interface PtiloImageDetailPageProps`
  - `export function PtiloImageDetailPage(props: PtiloImageDetailPageProps)`
- 新增子模块 `PtiloDetailMediaModules.tsx` 导出（无循环依赖）：
  - `formatCompactCount`
  - `PtiloDetailCommentsListProps` / `PtiloDetailCommentsList`
  - `PtiloDetailModuleCardProps` / `PtiloDetailModuleCard`
  - `PtiloDetailMediaStageProps` / `PtiloDetailMediaStage`

## 验证结果

- **TypeScript 过滤校验** (`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`): `NO_R43_TSC_ERRORS`
- **静态审计** (`#[0-9a-fA-F]{3,8}|rgba\(|<svg|numberOfLines|\.onError\b` 扫描两文件): `ZERO_VIOLATIONS`
- **行数门禁**（目标均 `<= 650`）: `594` + `447`（全部达标）

## 待办 / 阻塞项

- 在非沙箱宿主机终端（Zeron CLI）使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test --offline` 执行 `DetailParityShowcase.test.tsx`、`DetailCustomizerPreviewShowcase.test.tsx` 与 `DetailImageSession.test.tsx`。
- 补充拆分后双端截图并完成 4-Panel `Match(<=12px) >= 95%` 验收。
