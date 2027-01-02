---
id: NSH-127
title: Skwir 搜索预设追加和编辑折叠组
status: In Progress
assignee: []
created_date: '2027-01-02T10:03:44Z'
updated_date: '2027-01-02T10:28:03Z'
field_updated_at:
  status: '2027-01-02T10:13:58.664Z'
  content: '2027-01-02T10:28:03.281Z'
labels: []
dependencies: []
ordinal: 125000
workflow_history:
  - at: '2027-01-02T10:03:44Z'
    status: To Do
  - at: '2027-01-02T10:13:58Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Wulfperl/vendor/skwir/crates/plugins/query/src/ 的 lib.rs、saved.rs 负责 query.group_menu、query.update_preset、query.apply_preset、place 和 Edit::apply。search-pool/src/fold_edit.rs 统一合并和编辑规则，pool_folds.rs、lib.rs、store.rs 与 store/folds.rs 负责增量预设侧栏激活和 SQLite 持久化。对应 Wulfperl OpenSpec append-skwir-search-folds。
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
后台检查通过 OpenSpec strict、词条生成校验、改动文件 diff --check、新模块 rustfmt、内存 SQLite 实际 schema 和读写及级联删除。增量预设接入前 query 的 fold 筛选 22 通过、1 忽略。联合测试期间修正 search-pool/src/store/query.rs 两处 rusqlite 接口兼容问题，构建盘 /Volumes/BOX 随后离线。恢复后在 Wulfperl/vendor/skwir 运行 CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/skwir-pr cargo test --locked -p skwir-plugin-query -p skwir-plugin-search-pool --lib。新增 tests/fold_edits.rs 三项及隔离桌面菜单验收待验证。
<!-- SECTION:NOTES:END -->
