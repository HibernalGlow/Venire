# Group C 独立规则提案（待主负责人注册到 `emit.dart`）

不修改共享 `emit.dart` 或 `bulk_emit.py`；以下规则供主负责人按需注册并全量重生成。

## 1. `_MetricPill` (`ptilo_shaft_rank_cards.dart#L598-L647`)

- 节点集合（共 5 个，当前 `bulk-coverage.jsonl` 为 4 `unresolved` + 1 `structural`）：
  - `Container` (`padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4)`, `decoration: ShapeDecoration(color: bg, shape: VenireShapes.pillShape)`)
  - `Row` (`mainAxisSize: MainAxisSize.min`)
  - `Icon` (`size: 13`, `color: fg`)
  - `SizedBox` (`width: 4`)
  - `Text` (`labelSmall.copyWith(fontWeight: FontWeight.w800, color: fg)`)
- 输入字段：`icon: IconData`, `label: String`, `highlighted: bool = false`
- 颜色规则：`highlighted ? (primaryContainer, onPrimaryContainer) : (surfaceContainerHighest, onSurfaceVariant)`
- 预期输出函数：`nsh/packages/venire-ui/src/components/discover/PtiloShaftRankControls.tsx#PtiloShaftRankMetricPill`
- 排版修正：相对只读旧版 `shaft_rank_cards/PtiloShaftMetricPill.tsx`，补回图标、`lineHeight: 16`、`letterSpacing: 0.5` 与动态 `scheme`。

## 2. `PtiloShaftTrendingArtistCard` (`ptilo_shaft_rank_cards.dart#L383-L473`)

- 节点集合（共 17 个，当前 `bulk-coverage.jsonl` 为 12 `unresolved` + 5 `structural`）：
  - `Card` (`elevation: 0`, `color: scheme.surfaceContainerLow`, `borderRadius: 20`, `side: outlineVariant @ 0.45`)
  - `InkWell` (`onTap: () => onOpenArtist(item.artistKey, item.name)`)
  - `Padding` (`horizontal: 14, vertical: 12`)
  - `Row` -> `PtiloShaftRankBadge(rank)` + `SizedBox(12)` + `ClipOval(SizedBox(44x44))` + `SizedBox(12)` + `Expanded(Column(title, if account.isNotEmpty '@account'))` + `_MetricPill(trending_up_rounded, '+${compact} 关注', highlighted: true)`
- 预期行为差异修正（相对只读 `shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx`）：
  1. 复用已生成 `../shaft_rank_cards/PtiloShaftRankBadge.gen` 并传入响应式 `scheme`。
  2. 回调签名改回 `(artistId: string, artistName: string) => void`，实参严格传 `("artist:" + userId, item.name)`。
  3. `item.name` 为空时回退 `"ID " + userId`；`item.account` 为空时隐藏 `@account` 行。
  4. 头像为空时使用 `tertiaryContainer` + `person_rounded` 图标，而非首字母文字。
  5. 窄屏（390px）约束：`flexShrink: 0`（徽章/头像/指标胶囊）与卡片 `overflow: "hidden"`，防止胶囊溢出卡片边框。

## 3. 注册建议

若主负责人在 `emit.dart` 的 `targets` 注册 `features/discover/ptilo_shaft_rank_cards.dart`:
- 新增 `'_MetricPill'`, `'PtiloShaftTrendingArtistCard'`, `'PtiloShaftArtistRankCard'`, `'PtiloShaftSeriesRankCard'`
- 与既有 `'PtiloShaftRankBadge'` 保持同文件；`PtiloShaftRankBadge.gen.tsx` 继续作为单一真源。
