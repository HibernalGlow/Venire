# 20261230-r156_hel-test-chr-set

- **任务编号**：V29-R156-HEL-TEST-CHR-SET
- **变更类型**：新增单测（纯源码/契约断言）
- **新增文件**：`nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.test.ts`

## 变更摘要

- 参考 `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.test.tsx`，使用 `nsh/test` 编写 `ConnectedSettingsToolbar.toString()` 契约断言（未使用 `expect.objectContaining`）。
- 覆盖断言：
  1. 组件导出为函数；
  2. 默认态 `initialCardStyle ?? "below"`、`initialSortMode ?? "latest"` 及默认 `testID`；
  3. 排序项包含 `latest` / `score` / `random` / `locked`，`locked` 设置 `enabled: false` 且 `onSelect` 仅允许前三种模式；
  4. `compact` 分支：`props.compact ? "xs" : "s"`、`expand: !props.compact`、`equalWidth: !props.compact`；
  5. `isDark` 分支：默认 `true`，切换 `VENIRE_EXPRESSIVE_SURFACES.dark` / `VENIRE_EXPRESSIVE_SURFACES.light`；
  6. 不包含 `numberOfLines` 与 `<svg`。

## 约束核对

- 未调用 `run_command` / `grep_search` / `list_dir`；
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 待宿主机执行

- 请宿主机 AGY 运行该单测（并按需核对 JSX 编译后 `ConnectedSettingsToolbar.toString()` 的属性字符串格式）与提交。
