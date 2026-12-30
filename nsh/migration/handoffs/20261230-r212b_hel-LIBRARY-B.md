# 20261230-r212b_hel-LIBRARY-B

- **任务**: 【V29-R212B-HEL-LIBRARY-B】NSH 禁用 API 清零（LIBRARY-B 分片，8 文件）
- **状态**: STATIC_CLEAN（已按要求完成 8 文件禁用 API 替换与静态复检；未跑 cargo 与全仓测试，未采集截图，未标为 VERIFIED）
- **Zeron 状态**: `/Users/glow/.local/zeron-cli/zeron status` -> 退出码 `0`（Engine running pid 695，IPC not listening on `127.0.0.1:27654`）

## 文件清单

1. `nsh/packages/venire-ui/src/components/library/ptilo_pawchive_creators_view.tsx`
2. `nsh/packages/venire-ui/src/components/library/ptilo_recommended_artists_widget.tsx`
3. `nsh/packages/venire-ui/src/components/library/ptilo_similarity_page.tsx`
4. `nsh/packages/venire-ui/src/components/library/ptilo_site_tag_panel.tsx`
5. `nsh/packages/venire-ui/src/components/library/ptilo_site_tag_panel_parts.tsx`
6. `nsh/packages/venire-ui/src/components/library/ptilo_tag_conflict_dialog.tsx`
7. `nsh/packages/venire-ui/src/components/library/ptilo_tag_sync_dialog.tsx`
8. `nsh/packages/venire-ui/src/components/library/ptilo_watch_later_view.tsx`

## 改动前后禁用 API 计数（仅 8 文件）

| 规则 / API | 改动前 | 改动后 |
|---|---:|---:|
| `<Each>` / `</Each>`（含 import） | 12 对（12 处开 / 12 处闭） | 0 |
| `<If>` / `</If>` | 0 | 0 |
| `<Pressable>` / `</Pressable>` | 0 | 0 |
| `<ScrollView>` / `</ScrollView>`（含 import） | 3 对（3 处开 / 3 处闭） | 0 |
| `onCleanup` | 0 | 0 |
| `numberOfLines=` | 7 | 0 |
| `key=` | 12 | 0 |
| `fit=` | 0 | 0 |
| `errorContainer` / `onErrorContainer` | 0 | 0 |
| `outline` | 0 | 0 |
| `accessibilityRole` | 0 | 0 |
| JSX `id=`（注：初扫命中 1 处 `site().id ===` 为属性访问，非 JSX prop） | 0（有效 JSX prop） | 0 |
| 裸写 `"tertiaryContainer"` / `"onTertiaryContainer"` | 3 / 3 | 0 / 0 |
| 裸写 `"secondaryContainer"` / `"onSecondaryContainer"`（`Badge`） | 3 / 3 | 0 / 0 |
| 裸写 `"primaryContainer"` / `"onPrimaryContainer"`（`Badge`） | 1 / 1 | 0 / 0 |

## 主要改动说明

- 将全部 12 处 `<Each of={...} key={...}>` 替换为 `.map(...)`（无 `key=` 属性），并移除 `nsh` 的 `Each` 导入。
- 将 `ptilo_similarity_page.tsx`、`ptilo_tag_sync_dialog.tsx`、`ptilo_watch_later_view.tsx` 中 3 处 `<ScrollView>` 替换为从 `'nsh'` 导入的 `<Scroll>`。
- 将 `ptilo_similarity_page.tsx`（3 处）与 `ptilo_watch_later_view.tsx`（4 处）共 7 处 `numberOfLines={n}` 迁入 `style={{ maxLines: n, textOverflow: "ellipsis" }}`。
- 将 `ptilo_site_tag_panel_parts.tsx`、`ptilo_tag_conflict_dialog.tsx`、`ptilo_watch_later_view.tsx` 中的 `Badge` 裸 token 字符串 `"tertiaryContainer"` / `"onTertiaryContainer"` 改为 `c().tertiaryContainer` / `c().onTertiaryContainer`；同时将 `ptilo_pawchive_creators_view.tsx`、`ptilo_recommended_artists_widget.tsx`、`ptilo_tag_conflict_dialog.tsx`、`ptilo_tag_sync_dialog.tsx` 中 `Badge` 配套的 `"primaryContainer"` / `"onPrimaryContainer"` / `"secondaryContainer"` / `"onSecondaryContainer"` 一并改为 `c().*` 活跃主题语义色。
- 未改动任何组件名、导出名、props 签名及业务逻辑，未写入空壳或占位实现。

## 静态自检结果

- 执行 Python 正则静态复检（覆盖上表全部禁用 API、import 残留与裸 token 字符串），8 个文件中禁用项全部归零（退出码 `0`）。
- 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。
- 未执行 `git add` 或提交，未跑 `cargo` 或全仓测试。

## 剩余风险与后续待办

- **图片缩放属性残留**：`ptilo_similarity_page.tsx`（2 处 `resizeMode="contain"`）与 `ptilo_watch_later_view.tsx`（2 处 `resizeMode="cover"`）共 4 处仍使用 `resizeMode=`（本次规则仅点名替换 `fit=`，未改 `resizeMode=`），如后续 NSH 渲染层统一禁用 `resizeMode=` 需迁至 `style={{ objectFit }}`。
- **Card 容器 token 字符串**：8 文件内 `Card` 组件仍保留 `containerColor="surfaceContainer..."`（系全仓既有 `nsh-m3` `Card` 约定写法），未在本轮改动；若 `nsh-m3` 校验禁止传入 token 名需另行统一确认。
- **动态运行与视觉对照**：本轮按要求未跑 cargo、全仓测试与真机/NSH 截图四联图对比（且 `zeron status` 显示 IPC 未监听 `127.0.0.1:27654`），因此仅完成静态清零，**未标为 `VERIFIED`**。后续需在独立 harness 补齐 TypeScript 检查与 Flutter/NSH 截图四联图验收。
