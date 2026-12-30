# V29-R171-HEL-DET-LIVE-F 详情实时面板闭环包 F 回执

- **批次**：`V29-R171-HEL-DET-LIVE-F`（4 文件实改 + 本回执）
- **范围**：`nsh/packages/venire-ui/src/components/detail/`
- **约束核对**：未调用 `run_command` / `grep_search` / `list_dir`；未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`；未新增未核实导入；全部 `props` / `export` 契约原样保留。

## 逐文件改动摘要

1. **`ptilo_detail_live_host.tsx`**
   - 根容器接入动态背景语义色（无 `overlayBackground` 时使用 `theme().scheme.surface`）与 `minWidth: 0`。
   - 多标签栏增加 `flexWrap: "wrap"`、`minWidth: 0`、标签文本 `flexShrink: 1`；空标题回退为中文「未命名标签」；选中态补充语义描边 `outlineVariant`。
   - 补齐标签切换、关闭标签、关闭全部评论面板 `Pressable` 的 `accessibilityLabel` 与 `accessibilityState`。
   - 评论栏增加 `flexShrink: 1, minWidth: 0`；补充主详情区「暂无详情内容」与评论区「暂无评论」中文空态。

2. **`ptilo_detail_live_settings_sheet.tsx`**
   - 根容器接入动态明暗语义底色 `theme().scheme.surface` 与 `minWidth: 0`。
   - 播放器后端标签中文化明确（`Rossi（MPV）`、`Fushi 引擎`、`WebView 网页`）。
   - 关闭按钮补齐 `role="button"`、`accessibilityLabel="关闭实时详情设置"`、`accessibilityState={{ disabled: false }}`。
   - 所有 `Switch` 行补充 `gap: 12, minWidth: 0`，左侧文案补齐 `flex: 1, minWidth: 0, flexShrink: 1` 防窄宽裁切或挤压开关。
   - 保持 `nsh-m3` `Switch`/`Chip` 既有属性契约不变，避免引入未核实 props 导致编译风险。

3. **`ptilo_detail_module_order_editor.tsx`**
   - 消除未知模块 `id` 原样泄漏为英文枚举的问题，统一回退为「扩展模块 / 详情附加信息模块」。
   - 顶部增加中文操作说明（「使用上下箭头调整详情模块展示顺序，变更即时生效。」）；列表为空时提供「暂无可排序的详情模块」空态与恢复按钮。
   - 上移/下移 `Pressable` 补齐 `role="button"`、含模块名与当前序号的 `accessibilityLabel` 及 `accessibilityState={{ disabled }}`，图标色接入 `onSurface` / `outline` 动态语义色。
   - 序号徽章与按钮固定 `flexShrink: 0`，标题与说明补齐 `flex: 1, minWidth: 0, flexShrink: 1`。

4. **`ptilo_detail_novel_inspector.tsx`**
   - 根容器接入动态背景色 `theme().scheme.surface` 与 `minWidth: 0`。
   - 移除示例占位简介文案与默认 `12400` 字数，改为「暂无简介」「字数未知」「未知作者」「作品 #id」等诚实中文状态。
   - 标签卡片补充「暂无标签」空态与数量提示；简介卡片仅在有内容时展示字数。
   - 封面容器补齐 `accessibilityLabel="小说封面"` 与 `flexShrink: 0`；系列入口 `Pressable` 补齐 `role="button"`、`accessibilityLabel`、`accessibilityState` 与 `maxWidth: "100%", flexShrink: 1`；操作按钮行支持 `flexWrap: "wrap"` 防窄宽溢出。

## 验证状态

- 按本批铁律执行零编译；请宿主机 AGY 兜底执行类型检查、构建与提交。
