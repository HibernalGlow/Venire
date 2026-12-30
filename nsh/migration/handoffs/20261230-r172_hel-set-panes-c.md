# 20261230 R172 HEL-SET-PANES-C 系统设置面板闭环包回执

## 范围
- 任务：`V29-R172-HEL-SET-PANES-C`（5 文件闭环改进，零编译/零提交，未碰 `done_queue.jsonl` 与共享热点）
- 目录：`nsh/packages/venire-ui/src/components/settings/`

## 文件改动摘要
1. `ptilo_settings_panes_system.tsx`
   - 新增 `SYSTEM_SECTION_LABELS` / `formatSystemSectionLabel` 消除默认英文枚举 `"network"` 泄漏，映射常见系统分区至中文标签。
   - 保持全部既有 `theme().colors.*` 动态明暗语义色（未发现硬编码 Hex/固定黑白/橄榄绿/青色）。
   - 为添加图源、图源切换、重绑手势（取消/保存）、手势命令开关、自动翻译开关、管理屏蔽规则补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 增加 `flexShrink: 1`、`minWidth: 0`、`flexWrap: "wrap"` 防窄宽裁切，并补齐空图源中文空态文案。
2. `ptilo_settings_panes_system_about.tsx`
   - 将默认版本文案 `"Venire NSH Edition"` 统一为 `"Venire NSH 版"`，协议按钮文案调整为 `"GNU GPL v3.0 协议"`。
   - 为复制版本、外链卡片（`role="button"`）与协议按钮补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 补齐 `links` 空数组中文空态 `"暂无相关链接"`，并在卡片与头部行补齐 `flexShrink: 1` / `minWidth: 0` / `flexWrap: "wrap"`。
3. `ptilo_settings_panes_system_more.tsx`
   - 为返回、导出备份、导入恢复、管理扩展按钮补齐 `accessibilityLabel`。
   - 为收藏浏览、备份恢复、插件设置三个面板的头部行与文本节点补齐 `flexShrink: 1` / `minWidth: 0` / `flexWrap: "wrap"`。
4. `ptilo_settings_sections.tsx`
   - 为 `Tree_PtiloSettingSectionJumpPill_build`、`Tree_PtiloConnectedPillGroup_build`、`Tree__PtiloWrapPillItemState_build`、`Tree_PtiloSegmentedSwitchTile_build` 补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 为 `Tree_PtiloConnectedPillGroup_build` 补齐空数组中文空态 `"暂无可选项"`，全组件补充 `flexShrink: 1` / `minWidth: 0`。
5. `ptilo_settings_view.tsx`
   - 为折叠侧栏与分类栏的分类按钮补齐 `accessibilityState={{ selected }}`，并为两侧栏容器加 `flexShrink: 0`、详情面板加 `flexShrink: 1` / `minWidth: 0`。
   - 补齐空分类列表中文空态（折叠态 `"暂无"`、展开态 `"暂无设置分类"`），所有标题/提示文本加 `flexShrink: 1`。

## 契约与约束核对
- 未新增任何外部导入，未改动原有 `props` / `export` 契约。
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` 或 `NSH-88` Telegram 业务码。
- 未调用 `run_command` / `grep_search` / `list_dir`；编译、类型检查（`accessibilityState` 需由宿主机 AGY 兜底核对 `nsh-m3` 类型签名）、测试与提交交由宿主机 AGY 执行。
