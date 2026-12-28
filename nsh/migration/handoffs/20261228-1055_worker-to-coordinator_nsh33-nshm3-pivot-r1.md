---
id: 20261228-1055_worker-to-coordinator_nsh33-nshm3-pivot-r1
from: worker
to: coordinator
task: NSH-33
type: architecture-pivot
status: ready-for-integration
created: 2026-12-28 10:55
---

## 摘要

已收到 `[V28-NSHM3-PIVOT-R1]` 架构转向指令，**立即停止扩写手搓通用 M3 基础组件 `ConnectedButtonGroup`**。既有 R1–R3 实现与验证证据完整保留（桌面 R3 `MAE=4.33 / Match(<=12)=95.8%`，移动 R3 `MAE=21.06 / Match(<=12)=68.3%`，均未提交）。

本机核查结果：
- 本仓 NSH CLI：`nsh 0.11.1 (9b9260c)`
- 本地 Cargo 缓存（`/Users/glow/.cargo/registry/src`）：**尚未拉取 `nsh-m3`**（`NOT_IN_CARGO_CACHE`）
- `docs.rs/nsh-m3/latest/nsh_m3/` 已确认导出：`nsh_m3::registry`（供 TSX 作为 `nsh-m3` 导入的 `#[native_module]`）、`ButtonGroup` / `ButtonGroupItem` / `ButtonGroupVariant`（文档明确标注 *Standard with neighbor squeeze, or Connected replacing SegmentedButton*，含 M3E spring shape morphing）、`Icon` / `MaterialSymbol` / `md_icons as material_symbols`、`Shape` / `MaterialShape`、`ThemeProvider` / `theme::ThemeProviderApi`（0.3.0+ 索引可见）。

## NSH-33 组件映射：`nsh-m3` 复用 vs 领域逻辑保留

| 现有文件 / 能力 | 转向策略 | 目标 `nsh-m3` 原语 / 最小适配 |
| --- | --- | --- |
| `ConnectedButtonGroup.tsx` 拓扑圆角与弹簧形变（`single/leading/middle/trailing`、按压/选中态、邻接挤压） | **替换** | 改由 `nsh-m3` 的 `ButtonGroup`（Connected variant）+ `ButtonGroupItem` 承担原生渲染、四圆角与 M3E spring shape morphing |
| 图标渲染（当前手写 Unicode 字符 `⌂ ◇ ⌕ ⋯ ✓ ▤ ▣ □`） | **替换** | 改用 `nsh-m3` 导出的 `Icon` + `material_symbols`（`md-icons`），同时彻底消除 R3 中与 Flutter `MaterialIcons` 的字形差异 |
| 主题配色（当前硬编码 `VENIRE_EXPRESSIVE_SURFACES`） | **包裹/复用** | 接入 `nsh-m3` 的 `theme::ThemeProvider` + Venire 双主题 tokens，待 coordinator 确认共享 `nsh/theme.json` 与依赖锁后统一注入 |
| 溢出折叠（`maxVisibleItems` + 纯图标 `⋯` 菜单） | **薄适配保留** | 仅保留 Venire/Ptilo 业务侧的 `maxVisibleItems` 切片、溢出菜单项列表及 `collapseLabelsOnOverflow` 窄屏降级逻辑 |
| `ConnectedSettingsToolbar.tsx` 与 `PtiloConnectedPillGroup`（`below/overlay/minimal`、`latest/score/random` 业务选项与联动文案） | **薄适配保留** | 保留业务状态绑定、设置卡结构与 `compact` 布局规则，底层按钮组改为组合 `nsh-m3` `ButtonGroup` |

## 精确 API 发现与当前阻塞

1. **尚未完成 crate 接入与锁文件验证**：`nsh-m3` 目前不在 `/Users/glow/.cargo/registry/src` 缓存中，`Venire/nsh/` 下也尚未声明 `nsh-m3` 依赖，因此本轮未修改 `nsh/theme.json`、`index.ts` 或 Cargo 依赖，也未强行改写现有 `ConnectedButtonGroup.tsx`。
2. **字段级 API 待拉取源码核对**：`docs.rs` 搜索摘要已确认 `ButtonGroup`、`ButtonGroupItem`、`ButtonGroupVariant`、`ButtonGroupProps`、`ButtonGroupItemProps` 与 `registry`（TSX import `nsh-m3`）存在，但子页面（`components/button_group/index.html`、`theme/index.html`）未在本轮检索索引中完整展开；待 coordinator 统一引入 `nsh-m3 = "0.3.3"` 到 Cargo 后，需核对以下精确字段再做薄包装：
   - `ButtonGroup` 是否原生支持 `direction: vertical`、`equalWidth`、`overflow` 菜单、以及 `iconOnly` / 窄屏自动折叠标签（若暂缺，仅在薄适配层补充，不再自造圆角/动画引擎）。
   - `ThemeProvider` 如何与 Venire 现有 `ptiloSage` / `energy` 双主题（`nsh/theme.json`）桥接。

## 边界确认

- 保留 R1–R3 全部既有源码与截图产物，未删除、未提交（无 `git commit`）。
- 未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
