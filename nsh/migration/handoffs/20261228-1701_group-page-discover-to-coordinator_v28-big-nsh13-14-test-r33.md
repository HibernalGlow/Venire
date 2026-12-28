# [V28-BIG-NSH13-14-TEST-R33] `PtiloRecommendPage` + `PtiloDiscoverPage` 三主题与边界单测

- **状态**: `PARTIAL`（测试文件补齐/新建、静态断言与 `nsh check --offline` 类型检查完成；受既有 `nsh-m3/icons/rounded` 缺失导出阻塞全局退出码 `1`；本机 Zeron IPC 未监听未执行 headless `nsh test` 运行时）
- **改动文件**:
  - 更新 `nsh/workbench/RecommendShowcase.test.tsx`（76 → 112 行）
  - 新增 `nsh/workbench/DiscoverShowcase.test.tsx`（125 行）
- **未修改文件**: `PtiloRecommendPage.tsx`、`PtiloDiscoverPage.tsx`（已核验零硬编码绿色 UI 与零 `numberOfLines` / `<svg>`）、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 测试覆盖矩阵

| 测试文件 | 行数 | 括号平衡 | Dark / Light / Energy 三主题 | AMOLED 纯黑 | 空态 / 加载 / 错误 / 边界 | `safeAreaBottom` 避让 | 零 `numberOfLines` / `<svg>` |
| --- | ---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `RecommendShowcase.test.tsx` | 112 | OK | ✓（`ptiloSage` dark/light + `energy` dark/light + `customSeedColor`） | ✓ | ✓（`nextCursor === null` 防假翻页、`appearanceOverride`/`amoledBlack` 透传） | ✓（静态 `0`/`34`、getter `() => 24`、fallback `>= 104`、390/759/760/1280 断点） | ✓ |
| `DiscoverShowcase.test.tsx` | 125 | OK | ✓（`ptiloSage` dark/light + `energy` dark/light + `guardDarkCalmContainer` + `deriveCoverTintedSurface` WCAG `>= 4.5`） | ✓ | ✓（4 发现频道 / 5 榜期 / 10 Shaft 榜单 / 3 画师榜、`discover-empty-state`） | ✓（静态 `0`/`34`、getter `() => 24`、fallback `>= 104`） | ✓ |

## 2. 目标页面静态核验

- `nsh/workbench/pages/PtiloRecommendPage.tsx`: `lines=1721`, `balance=OK`, `nol=0`, `svg=0`（无硬编码绿色 UI 表面；保留 `TAG_SEED_COLORS` 标签种子色与 `heartCoral`）
- `nsh/workbench/pages/PtiloDiscoverPage.tsx`: `lines=1856`, `balance=OK`, `nol=0`, `svg=0`（无硬编码绿色 UI 按钮；保留分类种子色、`guardDarkCalmContainer` calm 容器色板与 WCAG 对比度墨水）

## 3. 验证结果与退出码

- Python 静态断言与 `nsh check --offline`（临时 `_r33_check_tmp.tsx` 导入两个测试文件，执行后已删除 `TMP_CLEANED: OK`）：
  - 脚本退出码：`0`
  - 全局 `nsh check --offline` 退出码：`1`
  - `R33_FILES_ERRORS: NONE`（`RecommendShowcase.test.tsx`、`DiscoverShowcase.test.tsx`、`PtiloDiscoverPage.tsx` 均 **0 error**）
  - `RECOMMEND_PREEXISTING_ICON_ERRORS=7`（`PtiloRecommendPage.tsx` 既有 `nsh-m3/icons/rounded` 缺失导出，与 R32 一致）

## 4. 阻塞与后续

- `PtiloRecommendPage.tsx` 等文件既有 `nsh-m3/icons/rounded` 缺失导出阻塞全局 `nsh check --offline`；建议由总控统一对齐图标常量后，在 Zeron IPC 恢复时执行 `nsh test RecommendShowcase.test.tsx DiscoverShowcase.test.tsx`。
