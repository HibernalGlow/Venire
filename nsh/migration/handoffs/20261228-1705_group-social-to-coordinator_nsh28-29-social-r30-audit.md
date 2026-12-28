# [V28-BIG-NSH28-29-SOCIAL-R30] 社交源一致性核查（`telegram/` + `x/`）

- **时间**: 2026-12-28T00:52:00-08:00
- **任务**: `NSH-28`（Telegram）、`NSH-29`（X）社交源一致性核查与测试扩充
- **写域边界**: 仅修改 `nsh/workbench/TelegramShowcase.test.tsx`、`nsh/workbench/XSiteShowcase.test.tsx` 及新增本 handoff；未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 静态一致性核查结果（46 个文件）

扫描范围：
- `nsh/packages/venire-ui/src/components/telegram/`（16 个 `.ts/.tsx` 文件）
- `nsh/packages/venire-ui/src/components/x/`（26 个 `.ts/.tsx` 文件，含 `ui/` 与 `presenter/`）
- `nsh/workbench/{TelegramShowcase,XSiteShowcase}.tsx` 与对应 `.test.tsx`（4 个文件）

| 核查项 | 结果 | 详情 |
| --- | --- | --- |
| `<Each key="id">` / `<Each key="self">` | **0 处** | 全量清零 |
| 手写组件与 Showcase `<Each key=...>` | **6/6 函数键** | `TelegramFeedMessageRow.tsx` L83 (`(t) => t`) / L182 (`(item) => item.id`)、`TelegramMediaGrid.tsx` L86 (`(item) => item.id`)、`XNotificationRow.tsx` L204 (`(item) => item.id`)、`TelegramShowcase.tsx` L241 (`(f) => f.id`) / L255 (`(ch) => ch.id`) |
| `*.gen.tsx` `<Each key=...>` | **34 处 `key="index"`** | 由 `bulk_emit.py` 生成的 AST 骨架文件均为字符串字面量 `key="index"`，需在生成器规则层统一迁移为函数键（如 `(_, i) => i`），本轮不手工改写生成产物 |
| 未导出 `nsh` 组件（含 `Tooltip`） | **0 处** | 唯一 `nsh` 导入集合：`Canvas`、`Scroll`、`Text`、`View`、`computed`、`mount`、`signal`。`x/ui/x_post_card.gen.tsx:183` 的 `Tooltip` 仅存在于注释 `/* n105 L625 root:Tooltip */`，实际渲染为 `<View>`；`nsh-m3@0.3.3` 已导出 `Tooltip`，两目录暂未直接引用 |
| `nsh-m3` 导入集合 | 14 项 | `Avatar`, `Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `Divider`, `IconButton`, `LoadingIndicator`, `NavigationBar`, `NavigationBarItem`, `NavigationRail`, `NavigationRailItem` |
| 硬编码 hex（`#[0-9a-fA-F]{3,8}`） | **0 处** | 46 个文件全量清零 |
| `numberOfLines` 实际属性 | **0 处** | 3 处文本命中均为注释/演示文案：`telegram_formatters.ts:45`、`TelegramShowcase.tsx:77`、`TelegramShowcase.test.tsx:20` |
| `accessibilityLabel` | 手写全覆盖 | `telegram/` 手写 6 文件 23 处 + `TelegramShowcase.tsx` 7 处；`x/` 手写 5 文件 25 处 + `XSiteShowcase.tsx` 25 处；`*.gen.tsx` 骨架文件为 0 处（同属生成器后续补齐范围） |

## 2. `*.gen.tsx` `key="index"` 分布清单（34 处）

- `telegram/`（4 处）：`telegram_chat_layout.gen.tsx:61`、`telegram_chats.gen.tsx:20`、`telegram_thread.gen.tsx:193`、`telegram_work.gen.tsx:47`
- `x/`（30 处）：`ptilo_x_feed.gen.tsx`（L121/125/126/128）、`ptilo_x_flare_home.gen.tsx`（L62/175/176）、`ptilo_x_sections.gen.tsx`（L111/118/134/213/220/250/251）、`ui/x_article_sheet.gen.tsx`（L31/40）、`ui/x_compose_sheet.gen.tsx`（L52）、`ui/x_discover_and_tabs_sheet.gen.tsx`（L22/33/69/78）、`ui/x_post_card.gen.tsx`（L117/118）、`ui/x_post_detail_view.gen.tsx`（L35/46/52/53/126）、`ui/x_user_profile_view.gen.tsx`（L52）、`presenter/x_recommend_history_store.gen.tsx`（L64）

## 3. 测试断言扩充与自检

1. `nsh/workbench/TelegramShowcase.test.tsx`（`<= 1000` 行，括号平衡校验通过）：
   - 扩充 `tg_filter_direct` / `tg_filter_groups` / `tg_filter_all` 筛选边界、`tg_mode_chat` 组合视图、`telegram-channel-card--202` / `telegram-channel-card-303` 频道切换、亮/暗色与移动/桌面往返切换。
   - 新增 `"NSH-28 R30 Telegram formatter edge cases"`：覆盖 `formatTelegramByteSize`（`2.0 MB` / `512 B` / `null`）、`clampTelegramAspectRatio`（上界 `2.5`、`null` 回退 `16/9`）、`truncateTelegramText`（`null` 与 `maxChars=0`）。
2. `nsh/workbench/XSiteShowcase.test.tsx`（`<= 1000` 行，括号平衡校验通过）：
   - 扩充桌面 8 项 `NavigationRail` 切换、6 项首页时间线标签切换、`x-search-mode-users` 隐藏“热门”与切回 `posts`、Energy/常规与暗/亮往返、移动端 5 项 `NavigationBar` 切换。
   - 新增 `"NSH-29 R30 X formatter & token edge cases"`：覆盖 `formatXMediaDuration(0)`、`xErrorForCode` 未知码中英文回退与 `getXUiScheme(false, true)` Energy 亮色 token。

## 4. 验证状态与解锁命令

因并行任务占用共享 `nsh` 锁（`/Users/glow/.nsh/builds/af739273bd683145/.describe.lock`），本轮未强行中断其他进程，也未在 R30 重跑 `nsh test`（不标 `VERIFIED`）。锁释放后可执行：

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless TelegramShowcase.test.tsx XSiteShowcase.test.tsx
```
