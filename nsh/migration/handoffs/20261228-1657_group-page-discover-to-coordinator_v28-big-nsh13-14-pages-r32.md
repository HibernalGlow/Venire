# [V28-BIG-NSH13-14-PAGES-R32] 五大主页面全检与最小安全修复

- **状态**: `PARTIAL`（静态审计、最小安全修复与 `nsh check --offline` 校验完成；受既有 `nsh-m3/icons/rounded` 缺失导出及 `nsh-m3/icons/rounded-filled` 类型缺失阻塞，全局 `nsh check --offline` 退出码 `1`；本机 Zeron IPC 未监听未跑运行时截图/headless 单测）
- **范围**: `nsh/workbench/pages/` 下五大主页面：
  - `PtiloRecommendPage.tsx`
  - `PtiloDiscoverPage.tsx`
  - `PtiloFollowingPage.tsx`
  - `PtiloLibraryPage.tsx`（本轮唯一修改文件）
  - `PtiloMePage.tsx`
- **禁改红线**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 五大主页面审计矩阵

| 页面 | 行数 | 括号平衡 | `nsh-m3` | `svg` | `numberOfLines` | `accessibilityLabel` | 硬编码 Hex（修复前 → 修复后） | `safeAreaBottom` 避让 | `nsh check --offline` 诊断 |
| --- | ---: | :---: | :---: | ---: | ---: | ---: | :---: | :---: | --- |
| `PtiloRecommendPage.tsx` | 1721 | OK | True | 0 | 0 | 13 | 6 → 6（`heartCoral` 双色 + `TAG_SEED_COLORS` 4 个标签种子色） | `prop=True`, `resolveMobileBottomPadding=True` | 7 处既有 `nsh-m3/icons/rounded` 缺失导出 |
| `PtiloDiscoverPage.tsx` | 1856 | OK | True | 0 | 0 | 9 | 31 → 31（分类种子色 / WCAG 对比度墨水 / `guardDarkCalmContainer` calm 容器色板） | `prop=True`, `resolveMobileBottomPadding=True` | **0 error** |
| `PtiloFollowingPage.tsx` | 1814 | OK | True | 0 | 0 | 18 | 0 → 0 | `prop=True`, `resolveMobileBottomPadding=True` | **0 error** |
| `PtiloLibraryPage.tsx` | 1691 | OK | True | 0 | 0 | 13 | **22 → 12**（仅保留 6 组 `CARD_FALLBACK_TONES` 封面渐变占位色） | `prop=True`, `resolveMobileBottomPadding=True` | 13 处 `nsh-m3/icons/rounded` 缺失导出 + 1 处 `rounded-filled` TS2307（**零新增报错**） |
| `PtiloMePage.tsx` | 1474 | OK | True | 0 | 0 | 4 | 8 → 8（4 组封面渐变占位色） | `prop=True`, `resolveMobileBottomPadding=True` | 6 处既有 `nsh-m3/icons/rounded` 缺失导出 |

## 2. 最小安全修复（仅 `PtiloLibraryPage.tsx`）

将 9 处 UI 硬编码 hex / 绿色（含 `#7EC8C3`、`#5CD6C8`、`#12210D`、`#FF948A`、`#FFBAB2`、`#F2F4EA`、`#E6EAD9`、`#C4C8BA`、`#C8CCC0`）替换为动态语义主题 token 或暗色遮罩对比度 rgba：

1. `LibraryArtworkCard` 标题（暗遮罩上）：`#F2F4EA` → `rgba(255,255,255,0.95)`
2. `LibraryArtworkCard` 未关注画师头像底色：`#7EC8C3` → `theme().colors.tertiary`
3. `LibraryArtworkCard` 画师首字母文字色：`#12210D` → `art.artistRelation === "followed" ? theme().colors.onPrimary : theme().colors.onTertiary`
4. `LibraryArtworkCard` 画师名（暗遮罩上）：`#E6EAD9` → `rgba(255,255,255,0.88)`
5. `LibraryArtworkCard` 收藏心形图标：`#FF948A` → `theme().colors.error`
6. `LibraryArtworkCard` 收藏数文本：`#FFBAB2` → `theme().colors.error`
7. `LibraryArtworkCard` 收藏按钮图标：`#5CD6C8` / `#C4C8BA` → `theme().colors.primary` / `rgba(255,255,255,0.78)`
8. `renderHistorySection` 卡片标题：`#F2F4EA` → `rgba(255,255,255,0.95)`
9. `renderHistorySection` 卡片副标题：`#C8CCC0` → `rgba(255,255,255,0.82)`

注：`PtiloRecommendPage.tsx`、`PtiloDiscoverPage.tsx`、`PtiloMePage.tsx` 与 `PtiloLibraryPage.tsx` 中保留的 hex 均为标签种子色、WCAG 对比度计算基准、calm 容器色板或封面无图渐变占位对，不属于硬编码绿色/UI 按钮主题色。

## 3. 验证结果与退出码

- Python 补丁与五页面结构断言（括号平衡、`svg=0`、`numberOfLines=0`、导出组件、`safeAreaBottom` prop、`resolveMobileBottomPadding` 调用）：`exit_code=0`
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_r32_check_tmp.tsx` 重导出 5 页面后已立即删除）：`GLOBAL_NSH_CHECK_EXIT=1`（共 45 条全局报错行；本轮修改未引入任何新报错）
  - 临时文件 `_r32_check_tmp.tsx` 已确认清理（`TMP_CLEANED: OK`）。

## 4. 阻塞与后续建议

1. **既有图标导出阻塞**：`nsh-m3/icons/rounded` 缺失若干图标常量（涉及 `PtiloLibraryPage.tsx`、`PtiloMePage.tsx`、`PtiloRecommendPage.tsx` 以及全局 `PtiloTopBar.tsx`、`PtiloDetailInspectorPanel.tsx`、`PtiloImageDetailPage.tsx` 等），且 `PtiloLibraryPage.tsx` 引用了 `nsh-m3/icons/rounded-filled`（TS2307）。建议由总控统一核对 `.nsh/types/` 图标清单并批量对齐图标名。
2. **运行时/截图阻塞**：当前环境 Zeron IPC 未监听，暂无法执行 `nsh test` 与实时暗/亮/移动端截图验收。
