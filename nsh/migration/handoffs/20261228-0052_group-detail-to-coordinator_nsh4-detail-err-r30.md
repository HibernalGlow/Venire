---
id: 20261228-0052_group-detail-to-coordinator_nsh4-detail-err-r30
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 00:52
---

## 摘要

`V28-BIG-NSH4-DETAIL-ERR-R30` 已完成 `nsh/packages/venire-ui/src/components/detail/` 全量手写组件审计与 `nsh/workbench/src/ptilo/imageDetail.ts` 会话错误重试全闭环加固，修复零页索引、非空断言与重试队列去重缺陷，暴露与 `PtiloImageDetailPage` R28 错误/空态/封面占位 props 1:1 对齐的派生状态接口，并新增 `DetailImageSession.test.tsx` 单元测试。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤检查通过；`nsh test` 仍受宿主 `error File exists (os error 17)` 阻塞，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `nsh/workbench/src/ptilo/imageDetail.ts`、`nsh/workbench/DetailImageSession.test.tsx`、`backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md` 及本 handoff。严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 全部未改动，未执行 `git commit`。

## 全量审计结果（`components/detail/`）

- 16 个手写组件/工具文件（排除 `detail_tokens.ts` 与 `.gen.tsx`）：硬编码 hex / `rgba(` / `<svg` / `numberOfLines` 命中 **`0`**（`ZERO_VIOLATIONS_EXCL_TOKENS`）。
- 桌面侧栏折叠/宽度钳制、工具栏 `primary`/`overflow` 重排边界及移动 `VenireControlDial` 无障碍标签已在 `V28-BIG-NSH4-DETAIL-R28` 落盘并核验（`PtiloImageDetailPage.tsx` `970` 行、`a11y=11`；`DetailLaneBPrimitives.tsx` `527` 行、`a11y=5`）。

## 本轮改动清单

- `nsh/workbench/src/ptilo/imageDetail.ts`（189 行）：
  - `install()`：`pageCount === 0` 安全钳位，避免 `page = -1`。
  - `loadDetail().catch()`：移除 `data()!` 非空断言，增加空值守卫。
  - `retryImage(index)`：增加整数与非负索引守卫，并对 `queue` 去重防止重复入队。
  - 新增 `retrySession()` / `retryComments()` 与派生状态接口：`sessionError`、`isCommentsLoading`、`commentsError`、`coverLoadError`。
- `nsh/workbench/DetailImageSession.test.tsx`（新增）：覆盖 `detail` 失败重试、`comments` 失败重试与空评论 `[]`、封面加载失败重试、无效索引守卫及 `close()` 后过期响应丢弃。
- `backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`（更新）。

## 实测命令与退出码

- `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'imageDetail|DetailImageSession'` → 见本轮终端回传。
- `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target build/nsh/nsh-latest/bin/nsh test --offline --target macos DetailImageSession.test.tsx` → `error File exists (os error 17)`（`EXIT_CODE=1`）。

## 待 `coordinator` 后续处理

- [ ] 排查 `nsh` 0.11.1 在 `nsh/workbench/` 下报 `File exists (os error 17)` 后实跑 `DetailImageSession.test.tsx`、`DetailCustomizerPreviewShowcase.test.tsx`、`DetailParityShowcase.test.tsx`。
- [ ] 完成 Wide Dark / Energy Dark / Energy Light 同尺寸 4-Panel `Match(<=12px) >= 95%` 验收。
