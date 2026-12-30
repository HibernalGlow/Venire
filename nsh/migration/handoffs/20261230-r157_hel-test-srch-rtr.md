# V29-R157-HEL-TEST-SRCH-RTR 回执

- 任务：为 `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts` 新增真实单元测试。
- 新增文件：
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.test.ts`
  - `nsh/migration/handoffs/20261230-r157_hel-test-srch-rtr.md`
- 覆盖范围：
  - `searchTypeSupportsTagChips` 与 `searchTypePlaceholderForMode` 全模式/类型分支
  - `parsePtiloSmartRoute`：Pixivision / 小说系列 / 标签（含 URL 解码及非法编码回退）/ 小说 / 新旧插画链接 / 画师链接 / 外部链接 / 前缀 ID（半角与全角冒号、空格、`#`）/ `#标签` 与 4-12 位纯数字 ID 区分
  - 空白与非法输入回退：`""`、纯空白、3 位及 13 位数字、普通关键词、`ftp://`、`https://`、单独 `#`、无数字前缀
  - `resolvePtiloSmartSuggestions`：纯数字 4 项建议、7 类路由单条建议、空白/不可路由回退
  - `chipsFromSearchQuery` 与 `commitDraftIntoChips`：去重保序与不修改原数组
- 规范核对：
  - 使用 `import { describe, expect, test } from "nsh/test";` 直接调用真实导出函数
  - 未使用 `expect.objectContaining`、未引入 `node:*`、未 mock 被测函数
  - 未修改任何生产代码、`App.tsx`、`vendor/`、共享热点文件或 `done_queue.jsonl`
- 运行验证：按工具铁律未调用 `run_command`，交由宿主机 AGY 执行测试/构建/提交。
