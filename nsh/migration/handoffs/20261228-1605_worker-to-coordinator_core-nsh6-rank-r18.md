# 【V28-CORE-NSH6-RANK-R18】Local Ranking `nsh-m3@0.3.3` 复用核对与测试深化（`NSH-6`）

- **时间**: 2026-12-27 23:43 (-08:00)
- **任务**: `NSH-6`（保持 `In Progress` / `PARTIAL`，未采真实 Flutter 基线且未达 95%，不虚标 `VERIFIED`）
- **改动文件**（严格遵守禁改约束，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）：
  1. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
     - 站点选择药丸改为复用 `nsh-m3@0.3.3` `Chip`（`variant="assist"`，`testID="ptilo-local-ranking-site-pill"`）。
     - 主动作按钮（`暂停`/`刷新`/`开始采集`）改为复用 `nsh-m3@0.3.3` `Button`（`variant="filled"`，`size="small"`，`testID="ptilo-local-ranking-primary-btn"`）。
     - 保留 `44px` 预设条（filled `bookmark` + `chevronDown: 18`）、`44×44` 更多按钮（补 `accessibilityLabel`）、状态行与 `3px` 线性进度条，所有 `testID` 保持不变。
  2. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
     - 排序与周期下拉改为复用 `nsh-m3@0.3.3` `ButtonGroup`（`variant="connected"`，`size="extraSmall"`，`spacing={2}`）+ `ButtonGroupItem`（保留 `ptilo-local-ranking-sort` / `ptilo-local-ranking-period`）。
     - 筛选按钮改为复用 `nsh-m3@0.3.3` `Chip`（`variant="filter"`，`selected={filterBadge > 0}`，保留 `ptilo-local-ranking-filter-btn`）。
     - 保留搜索框与 `36×36` 重置按钮（补 `accessibilityLabel`）。
  3. `nsh/workbench/LocalRankingShowcase.test.tsx`
     - 新增 `evalRankingProgress boundaries (0ms / 120ms / 240ms / clamp)` 单元测试。
     - 新增 `ptilo-local-ranking-sort` / `period` / `filter-btn` / `reset-btn` 交互按压断言。
  4. `backlog/tasks/nsh-6 - Local-Ranking-PtiloLocalRankingRunControls-Toolbar-真实导入基线重采.md`
     - 追加 R18 记录，保持 `In Progress` / `PARTIAL`。

## 命令退出码与验证结果

- `python3` `nsh-m3` 复用/`testID` 校验 + `nsh-6` 任务卡更新：`exit 0`（`nsh-m3 reuse & testID checks PASSED`、`updated nsh-6 card`）
- `which nsh`：`nsh_not_on_path`

## 阻塞说明

1. 当前工作区未安装 `node_modules/nsh-m3`（无 `.d.ts`），因此未盲猜 `nsh-m3` `IconButton` 的属性签名；`ptilo-local-ranking-actions` 与 `ptilo-local-ranking-reset-btn` 暂保留原有 `<View role="button">` + `PtiloRankingGlyph`，待本机可见类型定义后再评估迁移。
2. 沙箱 `PATH` 无 `nsh` CLI，且既有记录显示 `flutter test` 在 `cnativeapi-0.6.3` native hook 编译时超时，仍未产出 `ptilo_local_ranking_real_{dark,light}.png`。请在本机复跑 `nsh test nsh/workbench/LocalRankingShowcase.test.tsx`（注：需确认 `LocalRankingShowcase.tsx` 外层是否包有 `<ThemeProvider>`）并重采真实导入基线。
