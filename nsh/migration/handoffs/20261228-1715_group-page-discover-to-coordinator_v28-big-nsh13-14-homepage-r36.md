# [V28-BIG-NSH13-14-HOMEPAGE-R36] 发现与推荐页 Bento/瀑布流骨架屏与刷新错误重试

- **状态**: `VERIFIED_STATIC`（`PtiloDiscoverPage.tsx`、`PtiloRecommendPage.tsx`、`DiscoverShowcase.test.tsx`、`RecommendShowcase.test.tsx` 均 **0 TS error**；未触碰 `App.tsx` 等热点文件；未执行 `git commit`）
- **改动文件**:
  - `nsh/workbench/pages/PtiloDiscoverPage.tsx`
  - `nsh/workbench/pages/PtiloRecommendPage.tsx`
  - `nsh/workbench/DiscoverShowcase.test.tsx`
  - `nsh/workbench/RecommendShowcase.test.tsx`

## 1. 审计与补齐内容

| 页面 | 空态 | 骨架屏（本轮补齐） | 错误重试（本轮补齐/确认） | 刷新节流（本轮补齐） | 零硬编码绿色 / `numberOfLines` |
| --- | :---: | :---: | :---: | :---: | :---: |
| `PtiloDiscoverPage.tsx` | ✓ `discover-empty-state`（加载时不重叠显示） | ✓ `discover-bento-skeleton`（`VenireSuperellipseSurface` 双栏 + 通栏骨架，动态 `surfaceHigh`/`surfaceContainer`） | ✓ `discover-error-banner`（支持外部 `errorMessage` 与内部 `try/catch`，附「重试」`Chip`） | ✓ `DISCOVER_REFRESH_THROTTLE_MS = 800`（错误重试时绕过节流立即触发） | ✓ 0 硬编码绿色 UI / 0 `numberOfLines` / 0 `<svg>` |
| `PtiloRecommendPage.tsx` | ✓ `recommend-empty-state`（`nextCursor === null` 防假翻页） | ✓ `recommend-waterfall-skeleton`（双列错落 `VenireSuperellipseSurface` 瀑布流骨架，动态 `surfaceContainerHigh`/`surfaceContainer`） | ✓ 既有 `recommend-error-banner`（附「重试」按钮） | ✓ `RECOMMEND_REFRESH_THROTTLE_MS = 800`（错误重试时绕过节流立即触发） | ✓ 0 硬编码绿色 UI / 0 `numberOfLines` / 0 `<svg>` |

## 2. 单测扩充

- `nsh/workbench/DiscoverShowcase.test.tsx`: 新增 `DISCOVER_REFRESH_THROTTLE_MS` 范围（`500..2000ms`）、节流窗口与错误重试绕过逻辑、`discover-bento-skeleton` / `discover-error-banner` / `handleRefresh` 契约断言。
- `nsh/workbench/RecommendShowcase.test.tsx`: 新增 `RECOMMEND_REFRESH_THROTTLE_MS` 范围（`500..2000ms`）、节流窗口与错误重试绕过逻辑断言。

## 3. 验证结果与退出码

- Python 补丁与测试更新脚本：`exit_code=0`
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_r36_check_tmp.tsx` 检查上述 4 文件，执行后已删除 `TMP_CLEANED: OK`）：
  - **`R36_FILES_ERRORS: NONE`**（4 文件全部 **0 error**）
  - 全局退出码：`1`（仅剩 `venire-ui/src/components/` 中 R35 清单的 44 处既有图标导出报错）

## 4. 阻塞说明

- 本轮代码与单测静态检查均已通过；实时 headless `nsh test` 与骨架屏/错误态截图待 Zeron IPC 恢复后补充。
