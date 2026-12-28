# V28-BIG-NSH42-MOBILE-UX-R36 Handoff

- **Task**: `NSH-42` 移动端软键盘避让 / 长列表滚动 / 空态 / 横竖屏切换规范与断言（R36）
- **Date**: 2026-12-28
- **Status**: `PARTIAL`（页面审计、测试扩充与静态校验完成；当前沙盒 `which nsh` 缺失，未执行 `nsh check`/`nsh test`）
- **Boundaries Respected**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 五大移动端页面 + 设置页 + `VenireEnergyFloatingDock` 审计矩阵

| 文件 | 行数 | `safeAreaBottom` 接入 | 软键盘 / IME | 滚动容器 | 空态命中 | 响应式断点（390↔844） |
| --- | ---: | --- | --- | --- | ---: | --- |
| `PtiloDiscoverPage.tsx` | 1856 | 已接入（L1590，`resolveMobileBottomPadding`） | **0（待补）** | `<Scroll>` | 4 | `width() < 760`（L1512） |
| `PtiloFollowingPage.tsx` | 1814 | 已接入（L1094，`fallback: 108`） | **0（待补）** | `<Scroll>` | 9 | `width() < 600`（L606） |
| `PtiloLibraryPage.tsx` | 1705 | 已接入（L604，`fallback: 40`） | **0（待补）** | `<Scroll>` | 4 | `width() < 760`（L604）；列数 `2 / 4 / 5`（480 / 660 / 820） |
| `PtiloMePage.tsx` | 1520 | 已接入（L724，`base: 24, fallback: 48`） | **0（待补）** | **无 `<Scroll>`**（依赖外层壳） | 5 | 无独立 `isCompact` 断点 |
| `PtiloRecommendPage.tsx` | 1721 | 已接入（L1170，`resolveMobileBottomPadding`） | **0（待补）** | `<Scroll>` | 6 | `viewportWidth() < 760`（L841） |
| `PtiloSettingsPage.tsx` | 990 | **0（待补，L872/L878 硬编码 `paddingBottom: 20`）** | **0（待补）** | `<List>` / `<Scroll>` | 1 | `viewportWidth() < 640`（L223） |
| `VenireEnergyFloatingDock.tsx` | 236 | 已接入（`resolveMobileDockBottomOffset`） | **0（待补）** | N/A | N/A | `maxWidth: 340` 悬浮胶囊 |

### 关键发现与规范建议

1. **软键盘避让缺失（P1）**：`nsh/workbench/pages/` 与 `VenireEnergyFloatingDock.tsx` 当前均为 0 个 `keyboard`/`imeInset` 命中。建议壳层在 Android `keyboardHeight > 0` 时：隐藏悬浮 `VenireEnergyFloatingDock`，并将底部滚动留白切换为 `keyboardHeight + 24`（键盘收起后恢复 `resolveMobileBottomPadding(safeAreaBottom)`）。
2. **`PtiloSettingsPage.tsx` `safeArea` 缺口**：五大主页面均已接入 `resolveMobileBottomPadding`，但 `nsh/workbench/pages/PtiloSettingsPage.tsx` 尚未接收 `safeAreaBottom`（L872/L878 为固定 `paddingBottom: 20`），合入时需补齐透传。
3. **`PtiloMePage.tsx` 滚动容器**：该页无内建 `<Scroll>` 标签，依赖外层壳层滚动包裹；请确认 `App.tsx` 合入后在 `390x844` 与横屏 `844x390` 下均可完整滚到底部且不被 Dock 遮挡。
4. **390↔844 断点不一致提醒**：`Following`（`<600`）与 `Settings`（`<640`）比 `Discover`/`Library`/`Recommend`（`<760`）更早退出紧凑模式；在 `660px` 分屏/小平板宽度下属预期差异，但在 `390`（全紧凑）与 `844`（全宽屏，Library 5 列）两端保持一致。

## 2. 新增断言

1. `nsh/workbench/Nsh42SafeArea.test.tsx`（共 160 行，6 条测试；新增 2 条）
   - `dynamic safeAreaBottom transitions update Dock offset and all page padding profiles (NSH-42 R36)`：覆盖响应式 `signal` 在 `24 -> 16 -> 0 -> 34 -> -12` 动态变化下，Dock 偏移及 Default / Following / Library / Me 四组页面留白公式。
   - `soft keyboard IME height contract computes clearance without overlapping inputs (NSH-42 R36)`：覆盖竖屏 IME（`280px`）、横屏 IME（`180px`）、收起（`0`）与非法负数（`-10`）时的 Dock 显隐与底部留白契约。

2. `nsh/workbench/Nsh42ShellContract.test.tsx`（共 436 行，10 条测试；新增 2 条）
   - `Shell contract: 390<->844 portrait/landscape breakpoints & library columns (NSH-42 R36)`：覆盖 `390 / 660 / 844` 宽度下五页断点与 Library 网格列数（`2 / 2 / 5`）。
   - `Shell contract: soft keyboard IME hides floating dock and preserves mobile scroll clearance (NSH-42 R36)`：校验键盘弹起/收起对 Dock 显隐与滚动留白的壳层策略。

## 3. 静态校验结果（`exit 0`）

- `nsh/workbench/Nsh42SafeArea.test.tsx`: `lines=160, tests=6, brace_diff=0, paren_diff=0, code_hex=0`
- `nsh/workbench/Nsh42ShellContract.test.tsx`: `lines=436, tests=10, brace_diff=0, paren_diff=-4, code_hex=14`（`paren_diff=-4` 来自既有 R30 注释 `// 1)`..`// 4)`；`code_hex=14` 来自既有 R29 主题种子断言字面量）
- `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`: `lines=236, tests=0, brace_diff=0, paren_diff=0, code_hex=0`

## 4. 阻塞项与建议验证命令

- 当前沙盒环境 `which nsh` 返回 `nsh_not_on_path`，未伪造测试通过结果。
- 请在本地安装 `nsh` 的环境执行：

```bash
cd nsh/workbench && nsh check --offline && nsh test --offline Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx
```
