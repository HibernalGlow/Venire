# V29-R178-HEL-SPLIT-PG-SET-VIS 回执

- **任务**：`nsh/workbench/pages/ptilo_settings_page_visuals.tsx` 拆分为两个内聚模块（目标主文件 <= 450 行）。
- **状态**：已完成文件拆分与全量再导出（零编译、测试/构建/提交由宿主机 AGY 兜底）。

## 变更文件

1. **新增** `nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx`
   - 迁出辅助常量与函数：`HOST_MODE_LABELS`、`PROXY_TYPE_LABELS`、`a11yToggleLabel`、`renderA11yPill`、`renderA11yChip`。
   - 迁出独立设置分段渲染函数：`renderNetworkSection`、`renderDownloadSection`、`renderFushiMediaSection`、`renderNavigationSection`、`renderPermissionsSection`。
   - 移除无用导入（如 `Canvas`、`normalizeLocaleTag`、`tr`、`clampInt`、`resolveAccent`）。
   - 预估约 446 行（<= 600）。

2. **精简** `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`
   - 保留核心视觉预览与外观/卡片分段：`MOTION_TIER_LABELS`、`BentoCardVisual`、`renderAppearanceSection`、`renderCardsSection`。
   - 从 `./ptilo_settings_page_visuals_parts` 导入 `renderA11yChip`、`renderA11yPill`。
   - 完整再导出全部迁出符号：`renderDownloadSection`、`renderFushiMediaSection`、`renderNavigationSection`、`renderNetworkSection`、`renderPermissionsSection`。
   - 移除无用导入（如 `Button`、`Divider`、`List`、`ListItem`、`TextField`、`VenireGlyphName`、`paneBg`）。
   - 预估约 343 行（<= 450）。

## 合规核对

- [x] 未调用 `run_command` / `grep_search` / `list_dir`
- [x] 未修改或删除任何既有 `export`（原文件完整再导出）
- [x] 未新增 `style` / `accessibilityLabel` / `accessibilityState` 箭头函数、`numberOfLines`、`accessibilityRole` 或未定义 token
- [x] 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码或 `done_queue.jsonl`
