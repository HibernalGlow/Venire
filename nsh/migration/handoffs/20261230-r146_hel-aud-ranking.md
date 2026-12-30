# V29-R146-HEL-AUD-RANKING：LocalRankingShowcase 只读审计

- 范围：`nsh/workbench/LocalRankingShowcase.tsx`（全文件 275 行，已按前 300 行只读盘点）
- 约束遵守：未改业务代码、`App.tsx`、`vendor/`、共享热点（`theme.json`/`venire-ui/src/index.ts`/`ledger/`）及 `done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。

## 1. 硬编码 hex/RGB 颜色与建议主题 Token

**结论：未发现硬编码 `#hex` / `rgb()` / `rgba()` / `hsl()` 颜色值。**

| 位置 | 当前写法 | 状态 / 建议 |
| --- | --- | --- |
| L59 | `theme().colors.surface` | 合规（根容器背景） |
| L137 | `theme().colors.onSurface` | 合规（空态标题） |
| L145, L196 | `theme().colors.onSurfaceVariant` | 合规（空/错态副文案） |
| L188 | `theme().colors.error` | 合规（错误态标题） |
| L128, L179 | `Shape containerColor="secondaryContainer" / "errorContainer"` | 合规（`nsh-m3` 语义槽） |
| L225, L241 | 透传 `isDark={props.isDark}` 至子组件 | 提示：需另审子组件是否绕过 `theme().colors` |

## 2. 硬编码中英文文案与建议 `nsh-i18n` Key

| 行号 | 当前字面量 | 建议 `nsh-i18n` key | 备注 |
| --- | --- | --- | --- |
| L22 | `收藏数 +1` / `最新收录` / `综合热度` | `localRanking.sort.favoritesAsc` / `newest` / `hot` | 排序枚举 |
| L23 | `本周` / `今日` / `本月` / `全部` | `localRanking.period.week` / `today` / `month` / `all` | 周期枚举 |
| L100 | `步进动画关键帧` | `localRanking.showcase.stepMotionA11y` | 仅 harness |
| L139 | `暂无榜单数据` | `localRanking.empty.title` | 空态标题 |
| L148 | `当前预设尚未采集到本地排行榜条目` | `localRanking.empty.description` | 空态说明 |
| L154, L157 | `开始采集榜单数据` / `开始采集` | `localRanking.empty.startActionA11y` / `startAction` | 空态按钮 |
| L190 | `榜单加载失败` | `localRanking.error.title` | 错误标题 |
| L199 | `网络连接超时或站点限流，请稍后重试` | `localRanking.error.description` | 错误说明 |
| L205, L208 | `重试加载榜单` / `重试` | `localRanking.error.retryActionA11y` / `retryAction` | 错误按钮 |
| L216 | `presetName="星海幻想"` | `localRanking.mock.presetName` | fixture |
| L220 | `正在扫描 · 已扫描 4 页 · 新增 128 件 · 更新 16 件` | `localRanking.status.scanning`（含 `{pages}/{added}/{updated}`） | 动态文案 |
| L221 | `已就绪 · 上次更新于今天` | `localRanking.status.readyToday` | 就绪文案 |

免译/测试标签：`Pixiv`（品牌名）；L75–107 `theme:*` / `preset:*` / `state:*` / `step-motion` 为 harness 驱动标识符，建议保留英文常量。

## 3. 平行手搓 M3 风险与 `nsh-m3 0.3.3` 复用审计

- 已复用：`VenireExpressiveThemeProvider`、`nsh-m3` 的 `Card`（`variant="filled"`）、`Shape`（`cookie12Sided`/`burst`）、`Button`（`variant="filled"`/`"tonal"`）。
- 风险 A（低，L72–108）：隐藏驱动条使用 `<View role="button">` 模拟按钮（`opacity: 0.001`）。仅限 showcase harness 可接受，禁止复制到业务页。
- 风险 B（中，L132–150 / L183–201）：空态/错误态文字直接写死 `fontSize: 15/12`、`fontWeight: "600"`，未走 `nsh-m3` typography role（如 `titleMedium`/`bodySmall`），也未抽离为通用状态卡片原语。
- 边界说明：`PtiloLocalRankingRunControls` 与 `PtiloLocalRankingToolbar` 实现位于 `../packages/venire-ui/src/components/local_ranking`，超出本次单文件只读范围，需另开任务审计其 `nsh-m3 0.3.3` 复用情况。

## 4. 最小单测覆盖建议

1. **主题/预设切换**：触发 `toggle-theme`、`toggle-preset`，断言 `accessibilityLabel` 在 `theme:dark↔light` 与 `preset:energy↔expressive` 间切换且无异常。
2. **三态循环与恢复**：触发 `cycle-state`，断言 `active → empty (local-ranking-empty-card) → error (local-ranking-error-card) → active`；点击 `local-ranking-empty-start-btn` 与 `local-ranking-error-retry-btn` 均回到 `active`。
3. **关键帧步进**：连续触发 `step-motion` 8 次，断言依次走完 `KEYFRAME_MS`（7 帧）并回落默认 `progress = 0.62`。
4. **工具栏状态**：校验 `sortIdx`（mod 3）、`periodIdx`（mod 4）循环，`onPressFilter` 在 `2↔0` 切换，`onPressReset` 将 `filterCount` 归零。
