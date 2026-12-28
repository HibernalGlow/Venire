---
id: 20261228-1102_group-page-me-to-coordinator_v28-nshm3-pivot-r1-me
from: group-page-me
to: coordinator
task: V28-NSHM3-PIVOT-R1-ME (related: V28-PAGE-ME-N1, V28-PAGE-ME-R2, NSH-9)
type: handoff
status: open
created: 2026-12-28 11:02
---

## 摘要

已停止在 `PtiloMePage` / `me` 域新增或扩写手搓通用 M3 基础组件，完整保留现有 `nsh/workbench/pages/PtiloMePage.tsx` 及 R1/R2 验证证据（未提交、未改动共享热点文件）。基于 `docs.rs/crate/nsh-m3/latest`（`nsh-m3 0.3.3`）真实导出清单与本仓 `nsh 0.11.1 (9b9260c)` 版本核对，输出 `me` 页面组件向 `nsh-m3` 迁移的精确映射、需保留的领域逻辑与最小适配/阻塞点。

## 一、`nsh-m3 0.3.3` 可直接替换 / 包裹 / 复用的组件映射

| `PtiloMePage` / `components/me` 现有手搓部分 | 替换为 `nsh-m3 0.3.3` 导出 | 说明 |
| --- | --- | --- |
| `me_tokens.ts` 色板计算与暗/亮切换 | `ThemeProvider`, `ThemeReveal`, `ThemeToggleButton`, `M3` | `scheme="expressive"` / `neutral` / `monochrome` + `seed` 动态色，承接 `ptiloSage` / `Energy` 双主题 |
| `drawMeOrganicBlob` / `drawMeSlantedRect` (Canvas 2D) | `Shape` | 完整 35 个 AndroidX `MaterialShape` 异形与弹性变形，无需手画多边形 |
| 快捷磁贴/直达入口/统计/画师/下载中的 Canvas 矢量小图标 | `Icon` | `md-icons ^0.4` Tree-shakable Material Symbols（`outlined` / `rounded` / `sharp`） |
| 页面内胶囊按钮（设置/主页/切换账号/随机换形/定制布局/目录/刷新/队列/重试） | `Button`, `IconButton` | 直接替代手搓 `View + Text` 按钮 |
| `MeSegmentedGroup`（外观/卡片比例/Dock 标签/图床切换） | `ButtonGroup`, `ButtonGroupItem` | 官方连接式分段按钮组 |
| `MeSelectablePill`（收藏/稍后/历史、堆叠/瀑布） | `Chip` | 筛选/选中态胶囊 |
| `MeMiniToggle`（展开桌面侧栏文字标签） | `Switch` | 原生指针拖拽开关，支持图标 |
| `MeDownloadsWidget` 进度条 | `LinearProgressIndicator` | 替代手写百分比宽度 `View` |
| 登录态胶囊与下载计数角标（已登录/完成/进行中/失败） | `Badge` | 统一状态徽标 |
| 账号卡/快捷磁贴/直达入口/小组件外框 | `Card` | 统一 M3E 容器圆角与表面层级 |
| `MeFrequentSettingsWidget` 行与 `QuickSettingGroupRow`（语言/直连/主题） | `List`, `ListItem`, `Divider` | 标准设置分组行 |

## 二、需保留的领域特有逻辑（薄业务层）

1. **`PtiloMePage` 专属信息架构**：独立于通用瀑布流网格的「标题栏 → 3:1 Hero 区 → 4 列/2×2 直达入口条 → `我的工作台` 看板头 → 编辑模式横幅 → 桌面双泳道/移动堆叠看板」。
2. **`~/.freya` 默认排布与实时回写**：`FREYA_ME_PLACEMENTS`（顺序、跨度、`surfaceStyle`、`chromeMode`、`shapeToken`、`visible`）及 `PtiloMeSharedStoreLike` 对 `appearance.*`、`navigation.*`、`cards.*`、`network.*`、`quickReview.*` 的 RPC 读写。
3. **业务数据与交互状态**：
   - `PtiloMeAccountHeader`：Pixiv/外部站点凭据摘要、UID/Handle、登录态映射。
   - `MeLibraryWidget`：`收藏/稍后/历史` 三段切换（二次点击跳转对应分栏）与作品预览条。
   - `PtiloDownloadActiveStrip` & `MeDownloadsWidget`：`pickFocusDownloadTask`、字节进度换算与 `目录/刷新/队列/重试` 回调。
   - `MeFrequentSettingsWidget`：本机修改频次排行数据绑定。

## 三、精确 API 兼容发现、缺失与阻塞

- **版本与安装状态**：
  - 本仓 CLI 实测：`nsh 0.11.1 (9b9260c)`；`nsh-m3 0.3.3` 依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`（`docs.rs` 已确认导出 `ThemeProvider`/`Shape`/`Icon`/`ButtonGroup`/`Switch`/`Chip`/`Card`/`LinearProgressIndicator`/`Badge`/`List`/`ListItem`/`Divider` 等全部组件）。
  - 当前 `nsh/workbench/nsh.json` 与 `nsh/migration/screenshots/group_page_me/nsh.json` **尚未接入 `nsh-m3`**（未运行 `nsh add nsh-m3`、未生成 `.nsh/types/nsh-m3.d.ts`）。按要求本会话不私自改共享 `theme.json`、`index.ts` 或未验证锁文件。
- **已知缺失 / 需最小适配层**：
  1. **2-lane 拼合小组件看板（`packWidgetSlotsRust`）**：`nsh-m3` 无 Masonry/Bento 看板排布容器，保留 `PtiloMePage` 的双泳道布局容器，内部每个小组件改用 `nsh-m3` `Card` + `Shape` + 控件。
  2. **`PtiloPageBadge`（1+1=3 重叠徽标）**：用 `Shape` + `Icon` 组合实现约 10 行薄组件，不再用 raw Canvas 2D。
  3. **精确色值覆写（`#11140E` `ptiloSage` / `#000000` OLED Energy）**：接入 `nsh add nsh-m3` 后需实测 `M3` / `ThemeProvider` 是否支持覆写具体 color role hex，避免 seed 推导色与 Flutter 真机基线产生轻微色差。
- **截图验证阻塞（延续 R1/R2）**：沙箱内 `nsh test --offline --target macos --headless` 因 WindowServer 不可用（`com.apple.hiservices-xpcservice: Connection Invalid`）无法出图；待 `coordinator` 统一 `nsh add nsh-m3` 后在宿主桌面终端验证类型、实图与 `compare_parity.py`。

## 未修改声明

- 已保留未提交：`nsh/workbench/pages/PtiloMePage.tsx`、`nsh/migration/screenshots/group_page_me/` 全部 R1/R2 产物。
- 未修改：`vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
