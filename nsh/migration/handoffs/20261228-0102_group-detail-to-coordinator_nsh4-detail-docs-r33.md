---
id: 20261228-0102_group-detail-to-coordinator_nsh4-detail-docs-r33
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 01:02
---

## 摘要

`V28-BIG-NSH4-DETAIL-DOCS-R33` 整理完成 `detail/` 全部核心组件、自定义契约与 `imageDetail.ts` 会话控制器的最终状态、已验证项、待采真实截图清单、`App.tsx` 只读接入点与一键回归脚本，并向 `DetailCustomizerPreviewShowcase.test.tsx` 补充 `DetailLaneBPrimitives` 令牌边界断言。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤检查全绿；宿主机 `nsh test --offline` 仍返回 `error File exists (os error 17)`，且 4-Panel `Match(<=12px) >= 95%` 尚未复测，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx` 与新增本 handoff。**严禁触碰的 `App.tsx` 未修改**，未执行 `git commit`。

## 1. 核心文件最终状态与已验证项

| 文件 | 行数 | 状态 | 已验证项 |
| --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` | 970 | 已升级 (R28) | 零 hex/`rgba(`/ `<svg` / `numberOfLines`；`a11y=11`；会话/评论/封面错误重试、空评论、桌面侧栏钳制、工具栏回流、移动 `VenireControlDial` 无障碍标签 |
| `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` | 527 | 已升级 (R28) | 零 hex/`rgba(`/ `<svg` / `numberOfLines`；`a11y=5`；`LaneBBentoSurface` + `LaneBStatusNotice` 双态原语 |
| `nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts` | 667 | 已升级 (R28) | 零运行时 JSX；`clampPtiloDetailSideDrawerWidth`（`220..440px`）、`resolvePtiloDetailToolbarOverflow`、编解码 round-trip |
| `nsh/workbench/src/ptilo/imageDetail.ts` | 189 | 已加固 (R30) | 修复 `pageCount === 0` 负页索引、移除 `data()!` 非空断言、`retryImage` 队列去重、暴露 `sessionError` / `isCommentsLoading` / `commentsError` / `coverLoadError` / `retrySession` / `retryComments` |
| `nsh/packages/venire-ui/src/components/detail/` 其余 13 个手写文件 | — | 已审计 (R30) | 排除 `detail_tokens.ts` 与 `.gen.tsx` 后全目录 **`ZERO_VIOLATIONS_EXCL_TOKENS`** |
| `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx` | — | 已扩充 (R32/R33) | 覆盖默认/钳位/round-trip、工具栏反转去重补齐、侧栏 `280..520` 输入、`VenireControlDial`、一键重置、Dark/Light/Energy 及 `DetailLaneBPrimitives` Bento 边界 |
| `nsh/workbench/DetailParityShowcase.test.tsx` | 176 | 已扩充 (R28/R32) | 覆盖 Dark/Light/Energy、桌面/移动双尺寸回流、工具栏 6 项置顶排列 round-trip |
| `nsh/workbench/DetailImageSession.test.tsx` | 新增 | 已新增 (R30) | 覆盖详情/评论/封面错误重试、空评论 `[]`、无效索引守卫及 `close()` 过期响应丢弃 |

## 2. `App.tsx` 只读接入点（未修改，供 Coordinator 统一合入）

- **导入**：`nsh/workbench/App.tsx:33-34`（`PtiloImageDetailPage`, `type PtiloArtworkDetailData`）、`L62-63`（`buildBaseDetailData`, `fetchArtworkDetail`）。
- **状态与打开逻辑**：`L379-382`（`activeDetailId`, `detailDataOverride`, `selectedDetailTags`）、`L424`（`activeDetailArtwork`）、`L618-627`（`openDetail`）、`L886-891`（`currentDetailData`）。
- **渲染挂载点**：`L905-922`（`<PtiloImageDetailPage ... />`）。
- **合入建议**：将 `createImageDetail()` 的 `sessionError`、`onRetrySession={session.retrySession}`、`isCommentsLoading`、`commentsError`、`onRetryComments={session.retryComments}`、`coverLoadError`、`onRetryCover={() => session.retryImage(session.page())}` 透传至 `App.tsx:907`；并按需持久化 `customizerConfig` / `onCustomizerChange` 至 `~/.freya/` 键 `detail.toolbarCustomization`。

## 3. 真实截图与待采清单

- **已有 Flutter 桌面基线（`nsh/migration/screenshots/flutter_latest/ptilo/desktop/`，12 张）**：
  - `detail-center.png`、`detail-comments.png`、`detail-customize.png`、`detail-dockedLeft.png`、`detail-dockedRight.png`、`detail-dome.png`、`detail-floatingLeft.png`、`detail-floatingRight.png`、`detail-following.png`、`detail-ranking.png`、`detail-recommend.png`、`detail-search.png`
- **已有 Flutter 移动基线（`nsh/migration/screenshots/flutter_latest/ptilo/mobile/`，2 张）**：
  - `detail-comments.png`、`detail-ranking.png`
- **待补采真实 Flutter 移动基线**：
  - `detail-center.png`、`detail-customize.png`、`detail-dockedLeft.png`（可选）、`detail-immersive.png`、`detail-error-retry.png`、`detail-empty-comments.png`
- **已有 NSH 截图（`nsh/migration/screenshots/nsh_latest/`）**：13 张 + `detail_real_isolated/` 3 张（待宿主机 `os error 17` 解除后用最新代码重采）。

## 4. 一键回归脚本（供宿主执行）

```bash
cd /Users/glow/Base/Code/Freya/Venire

# 1) TypeScript 类型校验（Detail 全量）
nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json 2>&1 \
  | grep -E 'PtiloImageDetailPage|DetailLaneBPrimitives|detail_customizer_contract|imageDetail|DetailImageSession|DetailCustomizerPreviewShowcase|DetailParityShowcase' \
  || echo "NO_DETAIL_TSC_ERRORS"

# 2) NSH 回归测试（需先解决 .nsh/os error 17）
cd nsh/workbench && \
  HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
  ../../build/nsh/nsh-latest/bin/nsh test --offline --target macos \
  DetailCustomizerPreviewShowcase.test.tsx DetailParityShowcase.test.tsx DetailImageSession.test.tsx

# 3) 4-Panel 对比验收（Match(<=12px) >= 95%）
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png \
  nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png \
  nsh/migration/screenshots/compare_detail_center_wide_dark.png \
  "NSH-4 Detail Center Wide Dark"
```
