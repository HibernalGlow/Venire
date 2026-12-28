---
id: 20261227-1900_group-page-following-to-coordinator_v28-nshm3-pivot-r1
from: group-page-following
to: coordinator
task: V28-NSHM3-PIVOT-R1-FOLLOWING
type: architecture-pivot
status: ready-for-integration
created: 2026-12-27 19:00
---

## 摘要

已收到 `[V28-NSHM3-PIVOT-R1-FOLLOWING]` 架构转向指令，**立即停止在 `PtiloFollowingPage.tsx` 中新增或扩写手搓通用 M3 基础组件**。现有 R1/R2 实现与验证证据完整保留（R2 已清零全部 `numberOfLines={1}` 并对齐间距/配色，均未提交）。

已通过 `docs.rs/crate/nsh-m3/latest` 核实 `nsh-m3 0.3.3`（依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`）真实导出目录；本仓 `nsh.json` / `nsh.lock` 与沙箱内尚未接入 `nsh-m3`，故本轮不擅自修改共享配置或强行写入未验证 import。

## `PtiloFollowingPage.tsx` 映射矩阵：`nsh-m3 0.3.3` 复用 vs 领域保留

| 现有区块 / 元素 | 策略 | 目标 `nsh-m3` 导出 / 最小适配 |
| --- | --- | --- |
| 顶部标题栏与操作区（`关注动态`、返回、刷新/更多/99+ 徽章） | **替换** | `AppBar` + `IconButton` + `Badge` |
| 媒体镜头（`全部`/`插画`/`小说`）与布局/排序切换 | **替换** | `ButtonGroup` + `ButtonGroupItem` / `Chip` + `IconButton` |
| 筛选按钮、快捷开关（`按画师分组`/`仅看未收藏`/`隐藏 AI`）、已关注画师横轨 | **替换** | `Chip`（筛选态 + 前置头像）+ `IconButton` |
| 推荐画师横条与卡片（`推荐画师`、`+ 关注`/`已关注`） | **包裹/复用** | `Carousel`/`CarouselItem`（或水平滚动）+ `Card` + `Button` |
| 图标（原 `VenireGlyph` 16 种图标调用） | **替换** | `Icon`（Material Symbols：`outlined`/`rounded`/`sharp`） |
| 高级筛选弹层（`filterSheetOpen`）与快捷栏自定义面板 | **替换** | 移动端 `BottomSheet`、桌面端 `SideSheet`/`Dialog` + `Switch` + `ButtonGroup` |
| 加载态与底部 `加载更多插画` 按钮 | **替换** | `LoadingIndicator` / `ContainedLoadingIndicator` + `Button` |
| 配色系统（原 `VENIRE_EXPRESSIVE_SURFACES`） | **包裹/复用** | `ThemeProvider` + `ThemeReveal` + `M3`（桥接 Venire `ptiloSage` / `energy` 双主题） |
| 领域逻辑：`fetchFeed("following")`、`FreyaSharedStore`、`extractFollowingActiveArtists()`、`groupArtworksByTimeBucket()`、`isNovelArtwork()`、`filterSummary()` | **保留** | 纯业务/数据层逻辑，不进入设计系统 |
| 领域特有视图：`FollowingArtworkCard`（底部 scrim、`1/NP`/`R-18`/`系列` 徽章、`#tag`、收藏心形）、推荐画师多预览图布局、瀑布流/信息流/按画师分组三态 | **保留（薄适配）** | 仅保留领域布局与卡片叠加层，内部按钮/图标/徽章复用 `nsh-m3` |

## 精确 API 兼容发现与阻塞

1. **依赖尚未接入锁文件**：`Venire/nsh/` 与 `group_page_following/nsh.json` 尚未声明 `nsh-m3`；需由 coordinator 执行 `nsh add nsh-m3`（锁定 `0.3.3` 或回退对比 `0.3.0`）并运行 `nsh check` 生成 `.nsh/types/nsh-m3.d.ts` 后，方可安全替换为 `import { ... } from "nsh-m3"`。
2. **`nsh-m3` 暂缺瀑布流容器**：导出列表包含 `Card`/`List`/`Carousel`/`Dialog`/`BottomSheet`/`SideSheet`，但无 Masonry/Waterfall 布局原语；需在领域层保留最小瀑布流分列/换行布局，不另造设计系统。
3. **待生成的 `.d.ts` 核对字段**：
   - `Chip` 是否原生同时支持前置头像、选中 `✓` 与尾部数字计数。
   - `ButtonGroup` 是否原生支持窄屏自动折叠标签或溢出菜单。
   - `ThemeProvider` 对 Venire 自定义精确色值（`#11140E` / `#314E19` / `#ACD28B`）的覆盖接口（vs 纯 seed 生成）。
4. **沙箱限制**：当前沙箱无权访问 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`），安装依赖、`nsh check`/`nsh test` 与截图对比仍需宿主机执行。

## 边界确认

- 未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
- 完整保留现有 `PtiloFollowingPage.tsx`（含 R2 修复）、`group_page_following/` 验证目录及既有 R1/R2 handoff。
