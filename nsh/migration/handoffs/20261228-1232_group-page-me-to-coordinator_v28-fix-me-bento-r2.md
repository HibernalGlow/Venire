---
id: 20261228-1232_group-page-me-to-coordinator_v28-fix-me-bento-r2
from: group-page-me
to: coordinator
task: V28-FIX-ME-BENTO-R2
status: partial
---

# [V28-FIX-ME-BENTO-R2] PtiloMePage 硬编码占位符清理与 Batch 2 表现层组件接入

## 改动文件
- `nsh/workbench/pages/PtiloMePage.tsx`（移除硬编码占位符，显式化空态/加载态/未接入提示，直连导入 Batch 2 `VenireSuperellipseSurface` 与 `VenireCoverTintedBentoCard`）
- `nsh/migration/screenshots/group_page_me/App.tsx`（将测试夹具账号/下载/收藏显式从 harness 传入，新增 `emptyState: true` 模式）
- `nsh/migration/screenshots/group_page_me/MePage.test.tsx`（新增未接入空态断言，以及只读配置提示与精选收藏 `VenireCoverTintedBentoCard` 断言）
- `nsh/migration/handoffs/20261228-1232_group-page-me-to-coordinator_v28-fix-me-bento-r2.md`（本文件）

未触碰 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/packages/venire-ui/src/components/expressive/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 1. 硬编码占位符排查与修复

| 排查项 | 原问题 | 修复后真实状态 |
|---|---|---|
| 账号信息 | `DEFAULT_OFFLINE_PROFILE` 伪造已登录账号（`canwang` / `user_hzas2448` / `29371886`） | 改为 `DISCONNECTED_PROFILE`（`未登录` / `未连接账号服务` / `authenticated: false`）与 `LOADING_PROFILE`（`正在同步账号…`）；仅在传入 `profile` 或 `activeAccount` 时显示真实账号 |
| 下载队列 | `DEFAULT_DOWNLOAD_TASKS` 伪造已完成任务（`CCさくらさん` 12.4MB）与默认 `100%` | 改为 `EMPTY_DOWNLOAD_TASKS = []`；`downloadProgressPct` 未传入时按真实任务均值计算（空队列返回 `0`）；无下载数据源且队列为空时显式渲染 `me_downloads_empty_hint`（`暂无下载任务 · 未接入实时下载队列` 或 `正在读取下载队列…`） |
| 统计与直达计数 | 硬编码回退值 `30 / 11 / 187 / 3 / 41` | 未传入数据源时显示 `"—"`（`isLoading` 时显示 `"…"`）；传入后显示真实数值或 `0` |
| 快捷入口与设置控制 | 无回调/无 `store` 时静默 no-op，看似可用 | 快捷入口无回调时显式标注 `未接入` 并降低不透明度（`0.72`）；编辑条无 `store` 时提示 `当前未绑定本地配置（只读预览），快捷开关暂不可持久化。`，且 `Chip` / `Switch` / `ButtonGroupItem` 设为 `disabled={!props.store}` |
| 加载态 | 缺显式加载态入口 | 新增 `isLoading?: boolean` Prop，在标题栏渲染 `me_loading_indicator_label`（`同步中…`）并驱动账号与计数加载占位 |

## 2. Batch 2 组件评估与直连路径接入（未走含报错的 barrel）
- **`VenireSuperellipseSurface`**（直连 `../../packages/venire-ui/src/components/expressive/VenireSuperellipse`）：
  - **已接入**：替换 `MeQuickActionTile`、`MeDirectEntryTile` 与 `me_control_group_strip` 外层圆角容器，获得对齐 Flutter `RoundedSuperellipseBorder` 的连续曲率圆角轮廓。
- **`VenireCoverTintedBentoCard`**（直连 `../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard`）：
  - **已接入**：在展开看板态（`showAllWidgets()`）且存在真实 `bookmarkItems[0]` 时渲染 `me_featured_bookmark_bento`（`variant="rankSubCard"`, `coverHeight={76}`, 封面主题色混染与排名徽标）；无收藏数据时不伪造卡片。
  - **不引入默认双栏看板原因**：默认桌面看板严格匹配 Flutter `tab-me.png` 校准高度（`106 / 45 / 204+117 / 126+80+118`），仅在展开态渲染精选卡可避免破坏默认视图像素对齐。

## 3. 验证命令与退出码
1. `nsh check --offline`（`nsh/migration/screenshots/group_page_me/`）→ **exit 1**
   - stderr: `error run cargo metadata: No such file or directory (os error 2)`
2. `python3` 静态审计（占位符清除、直连路径、`nsh-m3.d.ts` 导入、双包 JSX 与 `testID` 核验）→ **exit 0**
   - `DEFAULT_OFFLINE_PROFILE` / `DEFAULT_DOWNLOAD_TASKS` / `29371886` 均已从代码移除（注：仅顶部 JSDoc 变更说明中提及旧占位符名称）
   - `Imports expressive barrel: False`
   - `Imports VenireSuperellipse directly: True` / `Imports VenireCoverTintedBentoCard directly: True`
   - `nsh-m3 imports: 14, missing: []`
   - `Double-wrapped class: []`, `Double-wrapped children: []`, `Missing testIDs: []`

## 阻塞与后续建议（标 `PARTIAL`）
- 当前 shell 沙盒阻止访问 `~/.cargo/` 与 `~/.nsh/`，声明了 `nsh-m3@0.3.3` 的 `nsh check/test --offline` 无法调用 `cargo metadata`（`os error 2`）；同时 macOS 无头截图仍受 WindowServer 限制。
- 请协调者在具备完整 `~/.cargo` 与 `~/.nsh` 权限的宿主机于 `nsh/migration/screenshots/group_page_me/` 运行 `nsh check --offline` 与 `nsh test --offline`（含新增空态测试与 Bento 精选卡断言），并在 `nsh/workbench/App.tsx` 接入时传递真实 `activeAccount` / `downloadTasks` / `bookmarkItems` / `store` / `isLoading` 状态。
