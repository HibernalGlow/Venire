# V29-R146 只读审计：`nsh/workbench/FeedCardsShowcase.tsx`

- **审计对象**：`nsh/workbench/FeedCardsShowcase.tsx`（全文共 208 行，已读 L1-L208）
- **定位**：Ptilo 发现页卡片 1:1 像素与动效校验 harness（`420×420` 隔离画布，含暗/亮切换与 `t = 0..240ms` 关键帧步进）
- **边界声明**：只读审计，未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 1. 硬编码 hex/RGB 颜色与建议主题 token

- **硬编码色值统计**：**0 处**（全文无 `#hex`、`rgb()`、`rgba()` 字面量）。
- **已合规消费**：根容器 `backgroundColor: theme().colors.surface`（L97）。
- **次级关注项**：
  - `accentFamily="blue"`（L149）与 `accentFamily="green"`（L161）为卡片语义枚举 prop；建议在 `cards` 实现侧复核其映射至动态主题色阶而非静态 hex。
  - `opacity: 0.001`（L110）仅用于隐藏测试驱动条，无色值风险。

## 2. 硬编码中英文文案与建议 `nsh-i18n` key

| 位置 | 硬编码文案 | 类型 | 建议处理 / `nsh-i18n` key |
| :--- | :--- | :--- | :--- |
| L29-L39 | `"暮色海平线"` / `"星野凛"` / `"风景"` / `"插画"` / `"光影"` | Fixture | 若仅限 harness 建议加豁免注释；若复用则用 `workbench.feedCards.sample.resting.{title,artist,tags.*}` |
| L47-L56 | `"晨曦云海"` / `"苍羽"` / `"原创"` / `"厚涂"` | Fixture | 同上，`workbench.feedCards.sample.active.{title,artist,tags.*}` |
| L146-L147 | `"星海幻境"` / `"星海ファンタジー"` | Fixture | `workbench.feedCards.trending.starry.{zh,ja}` |
| L158-L159 | `"光影构图"` / `"ライティング"` | Fixture | `workbench.feedCards.trending.lighting.{zh,ja}` |
| L116, L118 | `"theme:dark"` / `"theme:light"` | 断言/标签 | 若保留为自动化断言保持不变；若外显用 `common.theme.{dark,light}` |
| L129, L137 | `"step-motion"` / `"toggle-hover"` | 调试按钮 | 仅测试驱动字符串；外显时用 `workbench.feedCards.action.{stepMotion,toggleHover}` |

## 3. 平行手搓 M3 组件风险与 `nsh-m3 0.3.3` 复用

- **主题层合规**：通过 `VenireExpressiveThemeProvider`（L193）注入 `nsh-m3` `ThemeProvider`，并在 `FeedCardsStage` 消费 `useVenireExpressiveTheme()`（L67）。
- **业务组件复用合规**：已复用 `PtiloTrendingTagCard` 与 `PtiloOverlayArtworkCard`（L11-L15），未手搓卡片或徽章。
- **低风险提示（L112-L138）**：隐形测试驱动条中 3 个操作项使用 `<View role="button" onPress={...}><Text>...</Text></View>`（`toggle-theme`、`step-motion`、`toggle-hover`），未复用 `nsh-m3` `Button` / `IconButton` / `Chip`。因其处于 `opacity: 0.001` 零视觉占用区域，**不建议为测试桩强制改造**，但禁止在正式业务页沿用此写法。
- **固定尺寸说明**：画布 `420×420`（L94-L95）、卡片 `186×116` / `186×248`、`gap: 16` 属截图 parity 基准约束。

## 4. 最小单测覆盖建议

1. **挂载与主题切换**：渲染 `FeedCardsShowcase`，断言 `feed-cards-root` 及 4 张卡片 `testID` 均存在；触发 `toggle-theme` 后 `accessibilityLabel` 从 `theme:dark` 切换为 `theme:light`。
2. **关键帧步进与复位**：连续触发 `step-motion` 7 次遍历 `KEYFRAME_MS`（`0..240ms`），第 8 次复位回静态模式（`-1`）；断言 `evalHoverLiftProgress(t, 180)` 与 `evalBookmarkHeartScale(t)` 输出符合预期边界。
3. **收藏与 Hover 状态**：触发 `artwork-card-resting` 的 `onToggleBookmark` 切换收藏态；触发 `toggle-hover` 验证 `rightHovered` 状态翻转。
