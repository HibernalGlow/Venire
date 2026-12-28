# [V28-BIG-NSH28-29-TEST-R32] 社交源 `Telegram` + `X` 测试与边界深化

- **时间**: 2026-12-28T00:58:00-08:00
- **任务**: `NSH-28`（Telegram）、`NSH-29`（X）测试深化与 `nsh` 导入核验
- **写域边界**: 仅修改 `nsh/workbench/TelegramShowcase.test.tsx`、`nsh/workbench/XSiteShowcase.test.tsx` 及新增本 handoff；未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 测试与边界深化内容

1. **`nsh/workbench/TelegramShowcase.test.tsx`**（183 行，`diff{()[]}=(0, 0, 0)`）
   - 新增 `"NSH-28 R32 pagination, media fallback, whitespace truncation & Each key rendering"`：
     - **分页/溢出**：`computeTelegramMediaGridLayout(9, 4)` → `{ columns: 2, visibleCount: 4, overflowCount: 5 }`；`(12, 6)` → `{ columns: 2, visibleCount: 6, overflowCount: 6 }`。
     - **长文本截断**：空白字符归一化 + CJK 码点截断（`"   你好世界\n\t测试超长文本内容\r\n继续   "`, `7` → 不含 `\n`、以 `…` 结尾、长度 `<= 7`）。
     - **`<Each>` 函数键回归**：断言 `"全部"` / `"私聊"` / `"群组"` / `"频道"` / `"#m3"` 正常渲染且不含 `"=>"` 函数源码。
     - **媒体加载失败兜底**：进入 `tg_mode_media`，断言 `"图片加载失败 · 重试"` 并触发 `id:tg_grid_image_m4`。
     - **空列表**：切至 `telegram-channel-card-1`（收藏夹），断言 `"暂无消息"`。
2. **`nsh/workbench/XSiteShowcase.test.tsx`**（198 行，`diff{()[]}=(0, 0, 0)`）
   - 修正 2 处断言以严格匹配 `x_formatters.ts` 真源实现：
     - `formatXMediaDuration(0)` → `"0:00"`（原误写为 `""`）。
     - `extractXMediaEntries({ id: "p-blank", mediaUrls: ["", "   "] })` → `[]`（自动过滤空白 URL）。
   - 新增 `"NSH-29 R32 pagination overflow, empty/missing media fallback, truncation & 3-theme tokens"`：
     - **分页/多图溢出**：6 图输入 `entries.length === 6`，超出 4 格角标 `+2`。
     - **空列表与空白 URL 兜底**：验证返回 `[]`。
     - **计数格式化边界**：`999 → "999"`、`1000 → "1.0K"`、`10_500_000 → "10.5M"`。
     - **三主题 Token 隔离**：`getXUiScheme` Dark / Light / Energy Dark / Energy Light 的 `surface` 互不相同。

## 2. `nsh` 导入核验

- `TelegramShowcase.tsx`：`computed, mount, Scroll, signal, Text, View` from `"nsh"`
- `XSiteShowcase.tsx`：`mount, Scroll, signal, Text, View` from `"nsh"`
- `TelegramShowcase.test.tsx` / `XSiteShowcase.test.tsx`：`expect, open, test` from `"nsh/test"`
- `packages/venire-ui/src/components/telegram/` 与 `x/` 全目录异常 `nsh` 导入：**0 处**。

## 3. 验证状态与解锁命令

受并行任务共享 `nsh` 锁（`/Users/glow/.nsh/builds/af739273bd683145/.describe.lock`）竞争影响，本轮未强行中断其他进程，未在 R32 重跑 `nsh test`（不标 `VERIFIED`）。锁释放后可执行：

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless TelegramShowcase.test.tsx XSiteShowcase.test.tsx
```
