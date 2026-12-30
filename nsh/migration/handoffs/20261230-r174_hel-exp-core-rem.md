# V29-R174-HEL-EXP-CORE-REM 汇总回执

- **批次范围**：`nsh/packages/venire-ui/src/components/expressive/`（5 文件）
- **工具约束**：仅使用 `view_file` / `replace_file_content` / `write_to_file`（未调用 `run_command`/`grep_search`/`list_dir`）
- **编译测试**：零编译，测试/构建/提交交由宿主机 AGY 兜底

## 逐文件打磨明细

1. **`VenireActionGlowLayer.tsx`**
   - 窄宽防裁切：`VenireActionGlowLayer` 根容器与 `VenireActionGlowTrigger` 补齐 `minWidth: 0`。
   - 无障碍：`VenireActionGlowTrigger` 补齐 `accessibilityState={{ disabled: props.enabled === false }}` 与中文默认 `accessibilityLabel`（播放控制光效触发区 / 操作光效触发区）。
   - 语义色：确认全部源自 `theme().colors.primary/secondary/tertiary`，无硬编码 Hex。

2. **`VenireAutoMotion.tsx`**
   - 动态语义色：引入 `useVenireExpressiveTheme` 与 `hexToRgba`，将 `VenireSharedFlightOverlay` 阴影颜色由固定 `rgba(0, 0, 0, ...)` 改为动态 `theme().colors.scrim`。
   - 无障碍：飞行阴影浮层标记 `accessibilityElementsHidden`。
   - 窄宽防裁切：`VenireAutoLayout`、`VenireAutoSize` 补齐 `minWidth: 0`。

3. **`VenireEnergyDecorators.tsx`**
   - 汉化文案：`VENIRE_ENERGY_OVERLAP_PAIRS` 四组标签改为中文（`红 ∩ 粉`/`蓝 ∩ 天青`/`黄 ∩ 琥珀`/`绿 ∩ 薄荷`）；`VenireEnergyOverlapLab` 徽标由 `1 + 1 = 3 Overlap Lab` 改为 `1 + 1 = 3 交叠实验室`。
   - 动态语义色：`VenireEnergyOverlapLab` 容器背景改为 `theme().colors.surfaceContainer`，标签文字改为 `theme().colors.onSurfaceVariant`（清除 `#151619`/`#FFFFFF`/`#9A9EA6`/`#5B606B`）。
   - 无障碍：`VenireEnergyOverlapBadge` 新增 `accessibilityLabel`/`disabled` props 及 `accessibilityState={{ selected, disabled }}`；`VenireEnergyHeaderHorizon` 标记 `accessibilityElementsHidden`。
   - 窄宽防裁切：`VenireEnergyOverlapBadge` 补齐 `flexShrink: 0`；`VenireEnergyHaloDecorator` 与 `VenireEnergyOverlapLab` 头部/列容器补齐 `minWidth: 0`。

4. **`VenireExpressiveAvatar.tsx`**
   - 无障碍：`accessibilityLabel` 空标签回退为 `"头像"`；补齐 `accessibilityState={{ selected, checked }}`；在线圆点空标签回退为 `"用户 在线"`。
   - 窄宽防裁切：头像根容器与在线状态圆点均补齐 `flexShrink: 0`。

5. **`VenireShapedWidgets.tsx`**
   - 动态语义色：移除 `VENIRE_ENERGY_HUE_PAIRS` 导入与 `resolveEnergyBadgeColors` 中的硬编码色值（`#FFFFFF`/`#003452`/`#7C5CFF`/`#522600`/`#003928`），统一改用 `theme().colors` 语义色对（`primary/onPrimary`、`tertiaryContainer/onTertiaryContainer`、`error/onError`、`secondaryContainer/onSecondaryContainer`、`primaryContainer/onPrimaryContainer`、`tertiary/onTertiary`）。
   - 无障碍：`VenireShapedButton` 补齐 `accessibilityState={{ disabled }}`；`VenireTonalIconBadge` 补齐 `accessibilityElementsHidden` 与 `accessibilityState={{ selected }}`。
   - 窄宽防裁切：`VenireShapedBox`（含回退圆角框）、`VenireShapedButton`、`VenirePageBadge`、`VenireTonalIconBadge` 均补齐 `flexShrink: 0`。

## NSH TSX 硬规自检与约束确认

- 无箭头函数传给 `style`/`accessibilityLabel`/`accessibilityState`。
- 未使用 `numberOfLines` 或 `accessibilityRole`。
- 所用色值 token 均已核对 `expressive_theme.tsx` `VenireResolvedColors` 定义。
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl` 或 `App.tsx`。
