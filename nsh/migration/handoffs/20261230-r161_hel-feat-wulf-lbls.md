# V29-R161-HEL-FEAT-WULF-LBLS 回执

- **任务**: 将 `WulfperlSkwirReaderPane.tsx` 硬编码标签/提示文案接入 `WULFPERL_LABELS`（仅复用已导出且语义匹配的 key；不匹配的保留原中文勿臆造 key）。
- **结论**: **0 项可复用，未改动源码**（未引入未使用导入、未臆造新 key、未强套语义不匹配的 key）。
- **影响文件**: 仅新增本回执 `nsh/migration/handoffs/20261230-r161_hel-feat-wulf-lbls.md`；`WulfperlSkwirReaderPane.tsx` 与 `wulfperlLabels.ts` 保持原样。

## 核对明细（`WulfperlSkwirReaderPane.tsx` vs `WULFPERL_LABELS`）

| 位置 | 当前文案 | 是否复用 | 原因 |
|---|---|---|---|
| L57 / L78 | `上一本` / `下一本` | 保留原中文 | 字典无 `reader` 章节及翻书 key |
| L73 | `${currentIndex + 1} / ${items.length}` | 保持不变 | 任务要求保留 `1/N` 进度胶囊 |
| L89 | `Skwir 标签` | 保留原中文 | `sidebar.tagsTitle` 为 `SKWIR 本地标签`（大小写、语义及域均不同） |
| L106 | `未读取到标签信息` | 保留原中文 | 字典无对应 key |
| L123 | `暂无标签，输入后可添加` | 保留原中文 | `sidebar.emptyTags` 面向目录 TagSpaces/NameTag 筛选提示，语义不同 |
| L161 | `新增本地标签…` | 保留原中文 | 字典无输入框占位符 key |
| L181 | `打标签` | 保留原中文 | 字典无操作按钮 key |
| L39/59/64/80/97/114/133/158/172/186 | 各 `accessibilityLabel` | 保持不变 | 任务要求保留；`formatTagRemoved` 为完成态反馈，非移除按钮文案 |

## 契约与约束核查

- `1/N` 进度胶囊、空标签提示胶囊与全部 `accessibilityLabel` 完整保留。
- 未破坏 `WulfperlSkwirReaderPaneProps` 或导出契约，未新增未核实/未使用导入。
- `wulfperlLabels.ts` 现有 `tag.addedTemplate`/`removedTemplate` 由父层生成 `tagEditFeedback` 传入，不在此组件内直接拼接。
- 严格遵守工具铁律（未调用 `run_command`/`grep_search`/`list_dir`）。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。

## 后续建议

- 下一轮可在 `wulfperlLabels.ts`（并同步 `20261230-r144_hel-wulf-i18n-map.md`）新增 `reader` 分组（`prevBook` / `nextBook` / `tagsLabel` / `tagsUnavailable` / `tagsEmptyHint` / `newTagPlaceholder` / `addTagAction` 及对应 a11y 模板），再接入 `WulfperlSkwirReaderPane.tsx`。
- 宿主机 AGY 兜底：本轮无代码变更，按需仅提交本回执或直接并入后续 `reader` i18n 轮次。
