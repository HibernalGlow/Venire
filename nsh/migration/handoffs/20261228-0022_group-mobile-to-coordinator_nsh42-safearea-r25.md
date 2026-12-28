# Hand-off: `[V28-MOB-NSH42-SAFEAREA-R25]` 移动端 Safe Area 审计与响应化接入

- **任务**: `NSH-42` (`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`)
- **状态**: `In Progress` / `PARTIAL`（未触碰 `App.tsx`，未运行真机/headless 构建校验，不虚标 `VERIFIED`）
- **时间**: 2026-12-28 00:22 -08:00
- **边界遵守**: 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 审计结果与改动汇总（7 个文件）

| 文件 | 原硬编码底部避让 | R25 改动（新增 `readonly safeAreaBottom?: number \| (() => number)`） | 默认回退（未传或 `0`） |
| --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx` | `bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX` | L50 声明，L100-106 `bottomPad()`: `safeBottom() > 0 ? safeBottom() + 8 : (props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX)` | 保留原 `bottomInset` / 默认值 |
| `nsh/packages/venire-ui/src/components/expressive/VenireFloatingDock.tsx` | 无 safe area 内边距 | L52 声明，L60-63/L73 `paddingBottom: safeBottom() > 0 ? safeBottom() : undefined` | `undefined` |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | 移动端固定 `104` / 桌面 `28` | L97 声明，L1171 `isCompact() ? (sa > 0 ? 84 + sa : 104) : 28` | 移动端 `104` / 桌面 `28` |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | 移动端固定 `104` / 桌面 `28` | L143 声明，L1591 `isCompact() ? (sa > 0 ? 84 + sa : 104) : 28` | 移动端 `104` / 桌面 `28` |
| `nsh/workbench/pages/PtiloFollowingPage.tsx` | `paddingBottom: isCompact() ? 108 : 88` | L107 声明，L606-609 `safeBottom()`，L1097-1098 `isCompact() ? (safeBottom() > 0 ? 84 + safeBottom() : 108) : 88` | 移动端 `108` / 桌面 `88` |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | 4 处 `paddingBottom: 40`（L1293/L1330/L1442/L1555） | L177 声明，L591-596 `contentPadBottom()`：`isCompact() ? (safeBottom() > 0 ? 84 + safeBottom() : 40) : 40`，4 处全部替换 | `40` |
| `nsh/workbench/pages/PtiloMePage.tsx` | `paddingBottom: isPhone() ? 48 : 12` | L144 声明，L532-535 `safeBottom()`，L717-718 `isPhone() ? (safeBottom() > 0 ? 24 + safeBottom() : 48) : 12` | 移动端 `48` / 桌面 `12` |

> 备注：
> - `nsh/packages/venire-ui/src/components/mobile/` 下无 `PtiloMobileBottomDock.tsx`，实际移动端浮动 Dock 为 `VenireEnergyFloatingDock.tsx`（已改）。
> - `PtiloFollowingPage.tsx` 中 `BottomSheet` 内部 `<View class="p-[16px] pb-[24px]">` 为弹层自身内边距，本轮保持不动。
> - 参考规范：`.agents/skills/nsh-mobile-adaptation/SKILL.md` 与 `.agents/skills/nsh/references/rust-ui.md` L567-599（原生 Rust UI 侧 `.pb_safe_area()` / `.pb_safe_area_plus(px(16.0))` / `safe_area()` / `cx.insets()`）。

## 2. 命令与退出码

- `python3` 扫描确认 3 个剩余页面行号：`exit_code: 0`
- `python3` 扫描确认 3 个剩余页面 `safeBottom` 插入位置：`exit_code: 0`
- `client:multi_replace_file_content` 修改 `PtiloFollowingPage.tsx`（3 chunks）：`success: true`
- `client:multi_replace_file_content` 修改 `PtiloLibraryPage.tsx`（6 chunks）：`success: true`
- `client:multi_replace_file_content` 修改 `PtiloMePage.tsx`（3 chunks）：`success: true`
- `python3` 全量核验 7 个文件 `safeAreaBottom` / `safeBottom` / `contentPadBottom` 命中：`exit_code: 0`（7/7 全部命中）
- 历史记录（本轮未重跑已知阻塞）：
  - `/Users/glow/.local/zeron-cli/zeron status`：`exit_code: 0`，但 `IPC: not listening on 127.0.0.1:27654`
  - `nsh test --offline --target macos --headless ...`：`exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）

## 3. 给协调者的 `App.tsx` 后续接线清单（本轮未改 `App.tsx`）

1. 在 `App.tsx` 读取原生 `safe_area().bottom`（或测试态 `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })`）。
2. 将 `safeAreaBottom={() => insets().bottom}` 透传给：
   - `VenireEnergyFloatingDock` / `VenireFloatingDock`（替换固定 `bottomInset={20}`）
   - `PtiloRecommendPage`、`PtiloDiscoverPage`、`PtiloFollowingPage`、`PtiloLibraryPage`、`PtiloMePage`
3. 验证 `freyaSharedStore.ts` 中 `includeWulfperl` 默认 `false` 且 `resolveMobileDockTabs()` 隐藏 `"wulfperl"` 后，在具备 `cargo`/Zeron IPC 环境下补跑 Android 视口 headless 回归测试。

## 4. 阻塞

- 沙盒内 `cargo` 不可用且 Zeron IPC 未监听（`127.0.0.1:27654`），无法执行 `nsh test --offline` 或真实截图回归；需在宿主完整工具链环境中复验。
