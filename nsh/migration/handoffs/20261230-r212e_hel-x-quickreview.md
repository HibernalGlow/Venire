# V29-R212E-HEL-X-QUICKREVIEW Handoff Receipt

- **Task**: 【V29-R212E-HEL-X-QUICKREVIEW】NSH 禁用 API 清零（x+quick_review 分片，18 文件）
- **Date**: 2026-12-30
- **Status**: Static remediation complete (`cargo` / full-repo tests / screenshot parity skipped per task scope)
- **Git**: 未执行 `git add` 或 `git commit`

## 范围清单（18 文件）

已修改（11 文件）：
1. `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx`
2. `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx`
3. `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter.tsx`
4. `nsh/packages/venire-ui/src/components/quick_review/PtiloStackReviewPlaygroundAdapter.tsx`
5. `nsh/packages/venire-ui/src/components/quick_review/ptilo_stack_review_playground_pane.tsx`
6. `nsh/packages/venire-ui/src/components/x/XActionButton.tsx`
7. `nsh/packages/venire-ui/src/components/x/XDmMessageRow.tsx`
8. `nsh/packages/venire-ui/src/components/x/ptilo_x_optimistic_like.tsx`
9. `nsh/packages/venire-ui/src/components/x/ptilo_x_sections.tsx`
10. `nsh/packages/venire-ui/src/components/x/ptilo_x_work.tsx`
11. `nsh/packages/venire-ui/src/components/x/ui/x_post_media_gallery.tsx`

扫描无须修改（7 文件）：
12. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_chrome.tsx`
13. `nsh/packages/venire-ui/src/components/x/ptilo_x_feed.tsx`
14. `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx`
15. `nsh/packages/venire-ui/src/components/x/ptilo_x_video.tsx`
16. `nsh/packages/venire-ui/src/components/x/ui/x_article_sheet.tsx`
17. `nsh/packages/venire-ui/src/components/x/ui/x_compose_sheet.tsx`
18. `nsh/packages/venire-ui/src/components/x/ui/x_user_profile_view.tsx`

## 改动前后静态扫描计数

| 指标 | 改前 | 改后 | 说明 |
| --- | ---: | ---: | --- |
| `<Each>` 开闭标签 | 26 (13 对) | 0 | 全部改为 `.map()`，适配器内 `entry()`/`art()`/`relIdx()`/`tag()` 同步解包为值引用 |
| `<If>` 开闭标签 | 24 (12 对) | 0 | 全部改为三元条件 `{cond ? (...) : null}` |
| `<Pressable>` 开闭标签 | 2 (1 对) | 0 | `x_post_media_gallery.tsx` 改为 `<View role="button" onClick=... style={{ cursor: "pointer" }}>`，`<Image>` 补充 `style={{ objectFit: "cover" }}` |
| `key=` | 13 | 0 | 随 `<Each>` 移除 |
| `<ScrollView>` | 0 | 0 | 未命中 |
| `onCleanup` | 0 | 0 | 未命中 |
| `numberOfLines=` | 0 | 0 | 未命中 |
| `fit=` | 0 | 0 | 未命中 |
| `accessibilityRole` | 0 | 0 | 未命中 |
| `style` 裸写 token 颜色值 | 0 | 0 | 未命中 |
| `scheme().onErrorContainer` (`theme().colors`) | 2 | 0 | `ptilo_x_optimistic_like.tsx`、`ptilo_x_sections.tsx` 改为 `scheme().error`（`VenireResolvedColors` 无 `onErrorContainer` 字段） |
| `id=` 正则命中（误报） | 2 | 2 | 仅 `ptilo_x_page.tsx:118,121` 的 `item.id === "..."` 条件判断，非 JSX `id=` 属性 |
| `scheme().onErrorContainer` (`getDownloadScheme`) | 3 | 3 | 位于 `PtiloQuickReviewChromeAdapter.tsx` (2) 与 `PtiloQuickReviewStageAdapter.tsx` (1)，使用独立的 `getDownloadScheme(props.isDark())` |

## 主要变更

- 移除 `ptilo_stack_review_playground_pane.tsx`、`ptilo_x_sections.tsx`、`ptilo_x_work.tsx` 中不再使用的 `Each` 导入。
- 移除 `x_post_media_gallery.tsx` 中 `Each`、`If`、`Pressable` 导入，并改用 `View` + `onClick` + `cursor: "pointer"` 与 `<Image style={{ objectFit: "cover" }} />`。
- 保留全部组件名、导出名、props 与原有语义；未改动任何禁止路径。

## 环境与剩余风险

- `/Users/glow/.local/zeron-cli/zeron status` 返回退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- 本轮未执行 `cargo`、全仓测试与实机截图四联图对比，因此仅标为静态清零完成，不标为 `VERIFIED`。
- `nsh-m3` 组件的 `containerColor="errorContainer"` / `contentColor="onErrorContainer"` 字符串 prop 保留未改（仅 `theme().colors.onErrorContainer` 字段访问已修正）；后续联调编译时建议重点确认 `getDownloadScheme` 侧 `errorContainer`/`onErrorContainer` 字段及 `x_post_media_gallery.tsx` 的点击交互。
