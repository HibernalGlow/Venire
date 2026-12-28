# Handoff: `V28-FIX-FOLLOWING-BENTO-R2` — `PtiloFollowingPage.tsx` 占位符排查、显式数据状态与 Batch 2 直连集成

- **From**: `group-page-following`
- **To**: `coordinator`
- **Date**: `2026-12-27 20:35 -08:00`
- **Task**: `【V28-FIX-FOLLOWING-BENTO-R2】`
- **Status**: `CHECKED (PtiloFollowingPage.tsx 0 TS errors; harness blocked on external venire-ptilo-native type declaration)`

## 1. 改动文件（严格在专属写域内）

- 修改：
  - `nsh/workbench/pages/PtiloFollowingPage.tsx`（占位符排查、显式数据状态、真实 `feed.following` 分级过滤调用、Batch 2 Expressive 直连组件集成）
  - `nsh/migration/screenshots/group_page_following/tsconfig.json`（补齐 `nsh-m3` 路径映射至 `../../../workbench/.nsh/types/nsh-m3.d.ts`）
  - `nsh/migration/screenshots/group_page_following/App.tsx`（显式传入 `dataSource="preset"` 与 `nowIso="2026-12-27"` 保证测试日期分组跨时区确定性）
- 新增：
  - `nsh/migration/screenshots/group_page_following/nsh-m3-bridge.d.ts`（`nsh-m3/icons/rounded` 本地类型桩，对齐 `group_page_discover` 验证模式）
  - `nsh/migration/handoffs/20261227-2035_group-page-following-to-coordinator_v28-fix-following-bento-r2.md`（本文件）
- **未触碰禁改文件**：`nsh/workbench/App.tsx`、其他 `pages/`、`nsh/packages/venire-ui/src/components/expressive/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。**未执行 `git commit`**。

## 2. 占位符排查与显式数据状态补齐

1. **显式数据状态模型（`PtiloFollowingDataStatus`）**：
   - 新增 `"live" | "preset" | "walkthrough" | "loading" | "empty" | "error"` 六态及 `DATA_STATUS_META`（`实时` / `预置` / `游客推荐` / `同步中` / `空态` / `异常`）。
   - 在 `renderHeaderActions` 中通过 `<Badge testID="following-data-status-badge" ... />` 直观展示当前数据来源/状态。
2. **消除静默吞错**：
   - 移除原先 `.catch(() => {})` 静默忽略，新增 `internalError` signal 与外部 `error?: () => string | null` prop。
   - 失败时渲染可重试错误态卡片（`testID="following-error-state"` + `testID="following-error-retry-btn"`）。
3. **接通真实 `feed.following` 请求与 `restrict` 过滤**：
   - 当未传入 `props.items` 且未覆盖 `props.onRefresh` 时，按 `"all"` 调用 `fetchFeed("following", ...)`，按 `"public" | "private"` 直接调用 `dispatchRpc("feed.following", { restrict: nextRestrict, limit: 24 })`，并记录 `fetchedSource`（`"live"` vs `"walkthrough"`）。
4. **清除硬编码占位符**：
   - `groupArtworksByTimeBucket` 默认基准日期由硬编码 `"2026-12-27"` 改为 `new Date().toISOString().slice(0, 10)`，并新增可选 `nowIso?: string` prop 供测试夹具锁定。
   - 移动端顶部 `"PX"` 头像与 `"99+"` 徽标替换为可选 `accountInitial?: string`（未登录默认 `"客"`，已登录默认 `"PX"`）与可选 `unreadCountText?: string`（默认取活跃画师数或空）。
   - `FollowingArtworkCard`、`VenireCoverTintedBentoCard`（stream 模式）与推荐画师双预览框在 `hasUsableImage(...)` 为真时直接渲染真实 `<Image src={...} class="w-full h-full" style={{ objectFit: "cover" }} />`。

## 3. Batch 2 Expressive 组件直连评估与接入

全部采用**直接路径导入**，规避 `expressive/index.ts` barrel 中含 `CHECK` 报错的其他组件：

- `VenireExpressiveThemeProvider`（`../../packages/venire-ui/src/components/expressive/expressive_theme`）：包裹页面根节点，`preset="ptiloSage"`、`scheme="tonalSpot"`、`appearanceOverride={isDark() ? "dark" : "light"}`、`extraColors={FOLLOWING_M3_COLORS}`、`containerColor="surface"`。
- `VenireCoverTintedBentoCard`（`../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard`）：在 `layoutMode() === "stream"`（社交信息流模式）中承载作品卡（`variant="feedBentoCard"`、`testID="following-stream-bento-${art.id}"`、`authorHeader`、`cover`、`metrics` 与 Connected `ButtonGroup` 快捷操作 `详情`/`收藏`）。
- `VenireSuperellipseSurface` + `VENIRE_SHAPE_TOKENS`（`../../packages/venire-ui/src/components/expressive/VenireSuperellipse`）：接入 `FollowingArtworkCard`、推荐画师卡片及双预览框、空态卡片、错误态卡片及按画师分组卡片。

## 4. 实际命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `nsh/migration/screenshots/group_page_following` | `1` | **`PtiloFollowingPage.tsx` 与 `group_page_following/` 下所有文件 0 条 TS 错误**；仅 2 条外部依赖错误：`../../../workbench/src/ptilo/catalog.gen.ts(2,30)` 与 `../../../workbench/src/ptiloBackend.ts(8,30)` 均报 `TS2307: Cannot find module 'venire-ptilo-native'`。 |
| `git status --short` | `/Users/glow/Base/Code/Freya/Venire` | `0` | 确认工作区无禁改文件污染（注：存在并行组其他未提交改动，本组未触碰）。 |
| `/Users/glow/.local/zeron-cli/zeron status`（前序检查） | — | `0` | `Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`。 |

## 5. 已知阻塞与后续建议

1. **独立验证目录缺少 `venire-ptilo-native` 声明**：`group_page_following/nsh.json` 尚未声明 `nsh-m3` 依赖与 `venire-ptilo-native` 原生桥接类型。建议 `coordinator` 在统一 harness 或 `nsh/workbench` 环境下跑完整 `nsh check --offline` + `nsh test --offline --target macos --headless`。
2. **`nsh-m3/icons/rounded` 实际导出核验**：此前受限于 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 访问权限，当前保留 `VenireGlyph` 桥接回退，并在 harness 中使用 `nsh-m3-bridge.d.ts` 桩；待宿主机核验后再移除桩。
3. **测试回归注意点**：`FollowingPage.test.tsx` 仍断言 `"社交信息流"` 与 `"今天"`，`PtiloFollowingPage.tsx` 保留了流模式标题与 `nowIso` 可注入基准（`App.tsx` 已固定 `nowIso="2026-12-27"`），待 `nsh test` 重跑确认。
