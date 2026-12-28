# Hand-off: `[V28-CORE-NSH9-LIBME-R18]` — `components/me/` 统一复用 `nsh-m3@0.3.3` 与 `VenireSuperellipseSurface`

- **From**: `@group-e`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:45:00-08:00`
- **Task**: `NSH-9`（`V28-CORE-NSH9-LIBME-R18`）
- **Status**: `PARTIAL`（`me/`、`MeShowcase.test.tsx` 与 `MeStripParityShowcase.test.tsx` 零 TS 错误；待非沙箱终端执行 `lanes/E/capture.sh` 与 4-Panel `>=95%` 验收）

## 1. 改动文件

仅修改 `me/`、`Me*Showcase.test.tsx` 与 `nsh-9` 卡，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`
   - `PtiloMeWidgetCardShell`：非 `borderless` / 非 `expressiveShape` 卡片统一改用 **`VenireSuperellipseSurface`**（`radius={24}`、连续曲率圆角、语义填充色与边框）。
   - `MeSelectablePill`：改用 `nsh-m3@0.3.3` **`<Chip variant="filter" />`**（保留 `dotColor` via `leadingIcon`、`testID`、`selected`、`onTap`/`onPress`）。
   - `MeSegmentedGroup`：改用 `nsh-m3@0.3.3` **`<ButtonGroup variant="connected" size="extraSmall">` + `<ButtonGroupItem>`**。
   - `MeMiniToggle`：改用 `nsh-m3@0.3.3` **`<Switch />`**。
   - 保留 `MeTinyBadge -> ./MeTinyBadge.gen` 兼容入口（严格满足 `NSH-9` AC #1）。
2. `nsh/workbench/MeStripParityShowcase.test.tsx`
   - 补充浅色态断言 `expect(app.texts()).toContain("晨雾中的白面鸮与玻璃花房 (3P)")`。
3. `nsh/workbench/MeShowcase.test.tsx`
   - 补充移动端浅色态断言 `expect(mobile.texts()).toContain("我的工作台")`。
4. `backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`
   - 追加 `V28-CORE-NSH9-LIBME-R18` 进展记录，保持 `status: In Progress`（未达 95% 实拍校验前不标 `VERIFIED`）。

## 2. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `nsh check --offline`（过滤 `components/me/\|MeShowcase\|MeStripParityShowcase`） | `nsh/workbench` | `1`（raw）/ `0`（过滤） | **`ZERO_ME_TS_ERRORS`**（整仓 raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`） |

## 3. 阻塞项

- 沙盒内无法启动 dev server / Zeron CLI 执行 `lanes/E/capture.sh` 采集 macOS 无头截图并完成对照 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 的 4-Panel `>=95%` 像素校验。
