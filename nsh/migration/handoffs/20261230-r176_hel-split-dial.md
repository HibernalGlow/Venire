# V29-R176-HEL-SPLIT-DIAL 回执

- 状态：完成（零编译、零测试、未写 `done_queue.jsonl`）
- 变更文件：
  - 新增 `nsh/packages/venire-ui/src/components/expressive/VenireControlDialParts.tsx`（约 500 行）
    - 迁入类型/元数据：`VenireControlDialPlacement`、`VenireControlDialBarDisplayMode`、`VenireControlDialPlacementMeta`、`VENIRE_DIAL_PLACEMENT_META`、`VenireControlDialActionSpec`、`VenireControlDialBindings`、`VENIRE_DIAL_DEFAULTS`
    - 迁入几何/编解码辅助：`clampDialValue`、`resolveVenireDialPlacement`、`isVenireDialBarPlacement`、`isVenireDialRightAnchored`、`computeVenireDialInwardAngles`、`normalizeVenireDialBindings`、`encodeControlDialBindings`、`decodeControlDialBindings`
    - 迁入独立子组件：`VenireControlDialThumbProps`、`VenireControlDialThumb`、`VenireControlDialPreviewProps`、`VenireControlDialPreview`
  - 瘦身 `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx`（约 280 行，远低于 `<490` / `<=600` 目标）
    - 保留 `VenireControlDialProps` 与 `VenireControlDial` 主组件（`renderBarMode` / `renderRadialMode`）
    - 从 `./VenireControlDialParts` 导入并完整再导出所有既有 `export`，保证零调用方破坏
- 约束核验：
  - 未调用 `run_command` / `grep_search` / `list_dir`
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`
  - 无箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，无 `numberOfLines` / `accessibilityRole`，无未定义 token
  - 交由宿主机 AGY 兜底编译、测试与提交
