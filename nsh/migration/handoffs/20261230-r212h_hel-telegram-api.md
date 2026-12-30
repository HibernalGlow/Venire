# Handoff: V29-R212H-HEL-TELEGRAM-API

- **Date**: 2026-12-30
- **Task**: `【V29-R212H-HEL-TELEGRAM-API】NSH 禁用 API 清零（venire-ui/telegram，5 文件）`
- **Status**: `STATIC_CLEAN`（未跑 cargo、未做截图对比，按本轮要求仅对限定 5 文件执行静态扫描自检）
- **Scope**:
  - `nsh/packages/venire-ui/src/components/telegram/TelegramChannelCard.tsx`
  - `nsh/packages/venire-ui/src/components/telegram/TelegramFeedMessageRow.tsx`
  - `nsh/packages/venire-ui/src/components/telegram/TelegramMediaGrid.tsx`
  - `nsh/packages/venire-ui/src/components/telegram/TelegramMessageImagePlaceholder.tsx`
  - `nsh/packages/venire-ui/src/components/telegram/telegram_formatters.ts`（改动前即为 0 命中，未改动）

## 禁用 / 过时 API 扫描计数（改动前 → 改动后）

| 文件 | `<Each>` | `</Each>` | `<If>` | `</If>` | `key=` | `containerColor="token"` | `contentColor="token"` | 其余禁用项 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `TelegramChannelCard.tsx` | 0 → 0 | 0 → 0 | 1 → 0 | 1 → 0 | 0 → 0 | 1 → 0 | 1 → 0 | 0 → 0 |
| `TelegramFeedMessageRow.tsx` | 2 → 0 | 2 → 0 | 9 → 0 | 9 → 0 | 2 → 0 | 3 → 0 | 0 → 0 | 0 → 0 |
| `TelegramMediaGrid.tsx` | 1 → 0 | 1 → 0 | 3 → 0 | 3 → 0 | 1 → 0 | 1 → 0 | 1 → 0 | 0 → 0 |
| `TelegramMessageImagePlaceholder.tsx` | 0 → 0 | 0 → 0 | 4 → 0 | 4 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| `telegram_formatters.ts` | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| **合计** | **3 → 0** | **3 → 0** | **17 → 0** | **17 → 0** | **3 → 0** | **5 → 0** | **2 → 0** | **0 → 0** |

其余扫描项（改动前后均为 `0`）：`<Pressable`、`<ScrollView`、`onCleanup`、`numberOfLines=`、`fit=`、`errorContainer`、`onErrorContainer`、`outline=`、`accessibilityRole`、`id=`。

## 关键改动摘要

1. `TelegramChannelCard.tsx`
   - `<If when={props.item.unread > 0}>` 改为三元条件 `{props.item.unread > 0 ? (...) : null}`。
   - `Card.containerColor` 改为 `props.selected ? props.scheme().secondaryContainer : props.scheme().surfaceContainer`。
   - `Badge` 颜色改为 `containerColor={props.scheme().primary}` 与 `contentColor={props.scheme().onPrimary}`。
2. `TelegramFeedMessageRow.tsx`
   - 9 处 `<If>` 全部改为三元条件；2 处 `<Each ... key=...>` 全部改为 `.map(...)`（无 `key=`）。
   - 3 处 `Card.containerColor` 裸 token 字符串改为 `props.scheme().surfaceLow` / `props.scheme().surfaceHigh`。
3. `TelegramMediaGrid.tsx`
   - 3 处 `<If>` 全部改为三元条件；`<Each of={visibleItems()} key={(item) => item.id}>` 改为 `visibleItems().map((m) => ...)`（无 `key=`）。
   - 溢出 `Badge` 颜色改为 `props.scheme().secondaryContainer` / `props.scheme().onSecondaryContainer`。
4. `TelegramMessageImagePlaceholder.tsx`
   - 4 处 `<If when={props.state() === ...}>` 全部改为三元条件。
5. `telegram_formatters.ts`
   - 无禁用 API，保持原样。

## 验证与环境状态

- **Zeron CLI** (`/Users/glow/.local/zeron-cli/zeron status`): 退出码 `0`（Engine running pid 695，IPC not listening on `127.0.0.1:27654`）。
- **静态扫描脚本**: 退出码 `0`，5 个目标文件禁用 API 计数全部归零。
- **未执行项 / 约束**:
  - 按任务要求不运行 `cargo`；未执行 `git add` 或提交；未触碰 `venire_telegram_ui`、`done_queue.jsonl`、共享热点文件。
  - 缺真实 Flutter/NSH 渲染与四联图（`compare_parity.py`）证据，因此本回执不标为 `VERIFIED`。
