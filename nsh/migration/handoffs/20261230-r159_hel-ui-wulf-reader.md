# V29-R159-HEL-UI-WULF-READER 回执

- 任务：`nsh/workbench/src/WulfperlSkwirReaderPane.tsx` UI 与无障碍改进
- 状态：已完成代码修改（待宿主机 AGY 执行类型检查/构建/提交）

## 改动摘要
1. **无障碍（accessibilityLabel）补齐**
   - 底部操作栏容器补齐 `accessibilityLabel="阅读器底部操作栏与 Skwir 标签"`
   - 书籍导航：`上一本` / `下一本` 按钮及新增的 `当前/总数` 进度胶囊均补齐 `accessibilityLabel`
   - 标签区：每个可移除标签胶囊补齐 `移除标签 <label>`；空来源/空标签提示胶囊补齐语义描述
   - 编辑区：`Input` 补齐 `新增本地标签输入框`，`打标签` 按钮补齐 `添加本地标签`，操作反馈胶囊补齐 `标签操作反馈：<text>`
2. **动态主题色与边框**
   - 确认无硬编码灰/白/黑颜色；全部底色、文字、边框均使用传入的 `colors.*`（`cardBg`、`surfaceHigh`、`borderColor`、`textPrimary`、`textMuted`、`accent`、`accentSoft`）
   - 为导航分隔线、进度胶囊、标签胶囊、输入框、`打标签` 按钮与反馈胶囊统一补齐 `borderWidth: 1` 及动态 `borderColor`
3. **空状态可读性与间距层次**
   - 将底部栏拆分为「书籍导航」「Skwir 标签列表」「新增标签编辑」三个逻辑组，提升 `px/py/gap` 层次（行距 `leading-[15px]`、输入/按钮高度 `28px`）
   - 新增 `!source`（「未读取到标签信息」）与 `tags.length === 0`（「暂无标签，输入后可添加」）两种空状态胶囊提示
   - 标签移除 `×` 符号与 `#label` 拆分并用 `colors.textMuted` 弱化

## 契约与边界核对
- 未改动任何 import、`WulfperlSkwirReaderPaneProps` 接口及 `WulfperlSkwirReaderPane` export 签名
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`
- 未调用 `run_command` / `grep_search` / `list_dir`
- 注：请宿主机 AGY 在 `tsc` / 构建时核验 `nsh-m3` `Button` 是否接受 `accessibilityLabel` 属性
