# Handoff: `[V28-CORE-NSH9-MECARD-R24]` `me/` 全量扫描、15 处 `accessibilityLabel` 补齐与 `MeShowcase.test.tsx` 断言加固

- **From**: `@group-e`
- **To**: `@coordinator`
- **Task**: `NSH-9`（`backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`）
- **Status**: `In Progress` / `PARTIAL`（AC #5/#6 待宿主机 `lanes/E/capture.sh` 4-Panel 对账与父级编排接线）
- **Date**: 2026-12-28 00:15

## 1. 全量扫描汇总（`nsh/packages/venire-ui/src/components/me/`，19 文件）

| 指标 | 计数 | 说明 |
|---|---:|---|
| 内联 `<svg>` / `data:image/svg+xml` | **0** | 全目录清零 |
| 硬编码绿色 `#5D7A44`/`#ACD28B`/`#6B8E42` | **0** | 全目录清零 |
| `numberOfLines` | **1** | 仅自动生成 `MeTinyBadge.gen.tsx`（手写 **0**，不改生成物） |
| 非注释 `#hex` | `me_tokens.ts`: 91；`PtiloMeContentWidgets.tsx`: 9 | `me_tokens.ts` 为语义色表；`PtiloMeContentWidgets.tsx` 为 8 个 `DEFAULT_PREVIEW_COVERS` 封面示例色与 1 个暗遮罩 `#FFFFFF` 前景，保留 |

## 2. 改动文件（严格在白名单内）

- `nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`：补齐 **1 处** `accessibilityLabel`（`me_widget_header_open_${props.id}`）。
- `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`：补齐 **6 处** `accessibilityLabel`（头像、桌面端 设置/主页/登录、移动端 个人主页/登录）。
- `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgets.tsx`：补齐 **8 处** `accessibilityLabel`（`me_library_open_section_btn`、`me_library_preview_*`、`me_library_view_all_card`、`me_library_empty_open_btn`、`me_downloads_dir_btn`、`me_downloads_refresh_btn`、`me_downloads_primary_btn`、`me_quick_review_start_btn`）。
- `nsh/workbench/MeShowcase.test.tsx`：补充桌面亮色态与移动端暗/亮色态、折叠态（`Dock 与导航 · 收起`）断言。
- `backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`：追加 R24 记录，保持 `In Progress` / `PARTIAL`。
- `nsh/migration/handoffs/20261228-0015_group-e-to-coordinator_nsh9-mecard-r24.md`（本文件，只追加）。

## 3. 复扫验证与命令退出码

- `python3` 全目录扫描脚本（19 文件）：**Exit code `0`**
- `python3` `role="button"` 行号定位脚本：**Exit code `0`**
- `python3` 复扫验证脚本（4 个手写组件）：**Exit code `0`**
  - `PtiloMeWidgetShell.tsx`: `svg=0 nol=0 green=0 btn=1 a11y=1`
  - `PtiloMeAccountHeader.tsx`: `svg=0 nol=0 green=0 btn=6 a11y=6`
  - `PtiloMeContentWidgets.tsx`: `svg=0 nol=0 green=0 btn=8 a11y=8`
  - `PtiloDownloadActiveStrip.tsx`: `svg=0 nol=0 green=0 btn=3 a11y=2`（仅剩 1 处外层可核对，未做越界改动）
- 沙盒 `nsh test --offline` 受既有 `cargo metadata: No such file or directory (os error 2)` 阻塞，需宿主机终端复跑 `MeShowcase.test.tsx` 与 `lanes/E/capture.sh`。

## 4. 约束核查

- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
