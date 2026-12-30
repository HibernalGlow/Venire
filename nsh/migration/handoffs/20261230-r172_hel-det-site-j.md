# 20261230-r172_hel-det-site-j 回执

- **包编号**：`V29-R172-HEL-DET-SITE-J`（站点详情与适配器闭环包 J · 5 文件）
- **状态**：已完成静态源码实改，零编译/测试/提交（交宿主机 AGY 兜底）
- **未触碰**：`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`、`App.tsx`

## 改动清单

1. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.tsx`
   - 补齐 `GROUP_LABELS` 常见枚举并新增 `formatGroupLabel()`、`formatFileSize()`、`formatPrimaryFileType()`，消除标签组/分级/文件类型英文枚举泄漏
   - `ratingLabel` 大小写归一化并兜底为 `"未分级"`
   - 标签分组、章节目录、站点元数据补齐空态中文文案（`"暂无标签"` / `"暂无章节"` / `"暂无站点元数据"`）
   - 补齐 `accessibilityLabel`、`accessibilityState={{ selected }}` 及 `flexShrink: 1` / `minWidth: 0` 窄宽防裁切，保留全部原有 props/export

2. `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail_sections.tsx`
   - 新增 `formatAttachmentKind()` 与 `formatAttachmentBytes()`，消除附件 `kind` 英文枚举与原始字节显示
   - 统一空态/加载/错误中文文案（`"暂无可下载项"` / `"暂无附件"` / `"下载中…"` / `"下载失败，点击重试"`）
   - 错误行接入动态语义色 `errorContainer` / `onErrorContainer` / `error`
   - 展开按钮、下载/重试按钮与已完成图标补齐 `role="button"`、`accessibilityLabel`、`accessibilityState`（`expanded` / `disabled` / `busy`）及窄宽防裁切 `flexShrink: 1` / `minWidth: 0`

3. `nsh/packages/venire-ui/src/components/detail/ptilo_ugoira_settings.tsx`
   - 选项按钮补齐 `role="button"`、`accessibilityLabel` 与 `accessibilityState={{ selected }}`
   - 选中/未选中增加语义边框色 `primary` / `outlineVariant` 增强明暗对比
   - 选项容器加 `flexWrap: "wrap"`，按钮与文案加 `flexShrink: 1` / `minWidth: 96` 防止窄屏裁切

4. `nsh/packages/venire-ui/src/components/detail/PtiloDetailTranslateAction.tsx`
   - 将静态 `style={{ ... }}` 改为响应式 `style={() => ({ ... })}`，修复明暗主题切换与状态更新不联动问题
   - 失败态接入 `errorContainer` / `onErrorContainer` 动态语义色
   - 紧凑图标按钮与标准按钮补齐 `accessibilityLabel` 与 `accessibilityState`（`selected` / `busy` / `disabled`）及窄宽 `flexShrink: 1` / `minWidth: 0`

5. `nsh/packages/venire-ui/src/components/detail/PtiloResponsiveMediaStage.tsx`
   - 舞台、媒体框、侧边栏、布局徽标样式全部切换为响应式 `style={() => ({ ... })}` 动态语义色
   - 新增 `formatLayoutBadge()` 汉化布局枚举文案（如 `floatingCenter`、`sideRight`、`portrait` 等）
   - 媒体框/侧边栏/徽标补齐 `accessibilityLabel`，徽标限制 `maxWidth` 与 `flexShrink: 1` 防窄屏溢出
   - 媒体与 `children` 均为空时展示 `"暂无媒体内容"` 占位文案

## 约束核对

- 原有导入、props 接口与全部 export 契约保持不变，未新增未核实依赖
- 全部目标文件无硬编码 Hex、固定黑白、橄榄绿或青色
