# V29-R212G-HEL-B-WEBMEDIA-CARDS 回执（2026-12-30）

## 任务范围
严格限定以下 13 个文件，未改动其它源码文件、未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`，未执行 `git add` 或提交：

1. `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
2. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
3. `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`
4. `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarouselShowcase.tsx`
5. `nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts`
6. `nsh/packages/venire-ui/src/components/media/media_player_extra_views_parts.tsx`
7. `nsh/packages/venire-ui/src/components/media/media_player_extra_views_shell_parts.tsx`
8. `nsh/packages/venire-ui/src/components/media/media_player_fushi_and_views_parity.tsx`
9. `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`
10. `nsh/packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter.tsx`
11. `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx`
12. `nsh/packages/venire-ui/src/components/web_media/ptilo_browser_bubble.tsx`
13. `nsh/packages/venire-ui/src/components/web_media/ptilo_web_media_models.tsx`

## 改动摘要（7 个文件，117 insertions / 122 deletions）
- `VenireGlobalCarouselShowcase.tsx`：`<ScrollView>` → `<Scroll>`（import 同步改为 `Scroll`）。
- `media_player_extra_views_parts.tsx`：3 处 `<ScrollView>`/`</ScrollView>` → `<Scroll>`/`</Scroll>`（import 同步改为 `Scroll`）。
- `media_player_extra_views_shell_parts.tsx`：`<ScrollView>`/`</ScrollView>` → `<Scroll>`/`</Scroll>`（import 同步改为 `Scroll`）。
- `media_player_fushi_and_views_parity.tsx`：3 处 `<Pressable>`/`</Pressable>` → `<View onClick={...} style={{ cursor: "pointer", ... }}>`（移除 `Pressable` 导入，保留进度条 `onLongPress`）。
- `PtiloBrowserBubbleAdapter.tsx`：`<If when={Boolean(toastMessage())}>` → `{toastMessage() ? (...) : null}`。
- `PtiloWebMediaAdapter.tsx`：2 处 `<If>` → 三元条件；`<Each of={...} key={...}>` → `.map()`（无 `key=`，回调内 `item()`/`idx()` 同步改为 `item`/`idx`）。
- `ptilo_web_media_models.tsx`：`<Each items={items} key={...}>` → `items.map(...)`（无 `key=`，移除未使用的 `Each` 导入）。

## 禁用 API 静态扫描计数（改动前 → 改动后）

| 规则 | 改动前 | 改动后 | 说明 |
| --- | ---: | ---: | --- |
| `<Each>` / `</Each>` | 4 | 0 | `PtiloWebMediaAdapter.tsx`(2)、`ptilo_web_media_models.tsx`(2) |
| `<If>` / `</If>` | 6 | 0 | `PtiloBrowserBubbleAdapter.tsx`(2)、`PtiloWebMediaAdapter.tsx`(4) |
| `Pressable` | 7 | 0 | `media_player_fushi_and_views_parity.tsx`(import 1 + 开闭标签 6) |
| `ScrollView` | 13 | 0 | `VenireGlobalCarouselShowcase.tsx`(3)、`media_player_extra_views_parts.tsx`(7)、`media_player_extra_views_shell_parts.tsx`(3) |
| `key=` | 2 | 0 | `PtiloWebMediaAdapter.tsx`(1)、`ptilo_web_media_models.tsx`(1) |
| `onCleanup` | 0 | 0 | — |
| `numberOfLines=` | 0 | 0 | — |
| `accessibilityRole=` | 0 | 0 | — |
| `fit=` | 0 | 0 | — |
| `outline=` | 0 | 0 | — |
| JSX `id=` | 0 | 0 | `media_player_extra_views_shell_parts.tsx` L283 为 `onSelect={(id) => ...}` 回调参数 |
| **合计（目标禁用 API）** | **32** | **0** | 全部清零 |

### 核实保留（非禁用 API）
- `accessibilityLabel`：各文件均为 `string`（`PtiloOverlayArtworkCard.tsx` L381 为 `string | undefined`，可选属性合法）。
- `nsh-m3` 类型化 `ColorRole` 属性（经只读核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts`：`CardProps.containerColor`、`BadgeProps.containerColor`/`contentColor`、`DividerProps.color`、`IconProps.color` 均合法接受 `ColorRole` 枚举，包含 `errorContainer`/`onErrorContainer`/`tertiaryContainer`/`onTertiaryContainer`/`outlineVariant` 等），并非裸写在 `style={{ color: ... }}` / `style={{ backgroundColor: ... }}` 中的字符串。为避免破坏 TS 类型契约，保留原值。
- `PtiloOverlayArtworkCard.tsx` 中 `errorContainer`/`onErrorContainer` 为局部函数变量（实际调用 `colors().error`/`colors().onError`）。
- `PtiloBrowserBubbleAdapter.tsx` 中 `scheme().errorContainer`/`scheme().onErrorContainer` 为 `getDownloadScheme()` 已定义字段。
- `media_player_controls_contract.ts` 中 `M3EMediaColorRole` 为纯 TS 类型镜像，非运行时颜色值。

## 自检与环境状态
- 静态扫描复检：13 文件目标禁用 API 计数 `TOTAL_FORBIDDEN_AFTER: 0`（退出码 `0`）。
- 未执行 `cargo`、未执行全仓测试（按任务要求）。
- Zeron CLI：`/Users/glow/.local/zeron-cli/zeron status` 返回 `exit_code=0`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。

## 剩余风险与待办
- 本轮仅完成禁用 API 静态清零，**未**运行 TypeScript 类型检查、`cargo`、独立 harness 截图或 `compare_parity.py` 四联图对比（且 Zeron IPC 当前未监听 `127.0.0.1:27654`），因此**不得标为 `VERIFIED`**。
- 若后续需要验证 `nsh-m3` `Badge` / `Card` 在真机运行时对 `ColorRole` 的渲染与 `onClick` 替代 `onPress` 在 `AnimationProgressBar` 的交互表现，建议在桌面与移动端独立 harness 中补跑验证并生成四联图。
