# 20261230-r170_hel-set-bento-c — 设置 Bento 主页与卡片闭环包 C 回执

- **批次**：`V29-R170-HEL-SET-BENTO-C`（4 文件，零编译/零构建/未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`）
- **目标目录**：`nsh/packages/venire-ui/src/components/settings/`

## 改动摘要

1. `ptilo_settings_bento_home.tsx`
   - 动态语义色：保持全部 `theme().colors.*` 令牌，无硬编码色值。
   - 无障碍：`Tree__CompactTrioTile_build` 及 Row 7（网络与直连、下载配置）、Row 8.5（Fushi 播放器）、Row 9（同步与备份、关于 Ptilo）全部补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 窄宽防裁切：`Tree__MiniPill_build`、`Tree__BadgeIcon_build`、`Tree__CompactTrioTile_build` 及各卡片文本列补齐 `minWidth: 0`、`flexShrink: 1`、`flexShrink: 0`（徽章图标）、`numberOfLines={1}` 与顶栏 `columnGap: 6`。
   - 文案中文化：网络胶囊 `· DoH` 统一为 `· 安全 DNS`。

2. `ptilo_settings_bento_interaction_tiles.tsx`
   - 动态语义色：快速回顾与卡片栈回顾未选中边框由 `"transparent"` 统一接入 `theme().colors.outlineVariant`，增强明暗主题层次。
   - 无障碍：4 张交互卡片（快速回顾、卡片栈回顾、通知与脉搏中枢、手势命令）全部补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 窄宽防裁切：统一补齐 `minWidth: 0`、`flexShrink: 1`、`numberOfLines={1}` 与顶栏 `columnGap: 6`。
   - 文案中文化：脉搏中枢角标 `轮播 ${interval}s` 统一为 `轮播 ${interval} 秒`。

3. `ptilo_settings_bento_visual_tiles.tsx`
   - 动态语义色：画框卡片、导航与气泡、快速回顾横幅、主题色彩未选中边框统一接入 `theme().colors.outlineVariant`；主题色彩模式胶囊文本改为 `theme().colors.onSurface`（`opacity: 0.88`）以提升明暗对比度。
   - 无障碍：6 张视觉卡片全部补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 窄宽防裁切：迷你角标、主标题、副标题与语言标记补齐 `minWidth: 0`、`flexShrink: 1`、`flexShrink: 0`（装饰色块/九宫格）、`numberOfLines={1}` 与 `columnGap: 6`。
   - 文案中文化：阅读器方向枚举 `RTL`/`LTR` 统一为 `从右到左`/`从左到右`；主题模式 `OLED`/`深色`/`浅色` 统一为 `纯黑`/`深色模式`/`浅色模式`；导航副标题补齐 `· 气泡关`。

4. `ptilo_settings_detail_scaffold.tsx`
   - 窄宽防裁切：`_wrapChild`、`_layoutChild`、`_buildBucketColumn` 与滚动容器补齐 `minWidth: 0`，分组标题补齐 `flexShrink: 1` 与 `numberOfLines={1}`。
   - 无障碍与列表契约：`ScrollView` 补齐 `accessibilityLabel="设置详情"`，分组容器补齐 `accessibilityLabel={bucket?.title}`，`buckets.map` 补齐 `key={bucket.id}`。
   - 统一空态中文文案：当 `header`、`stage`、`buckets` 均为空时渲染语义色空态卡片「暂无可显示的设置项」。

## 契约与验证边界

- **props / export 契约**：零破坏性变更，零新增导入。
- **验证方式**：按工具铁律未执行 `run_command` / 编译 / 测试，交由宿主机 AGY 统一类型检查、构建与提交。
