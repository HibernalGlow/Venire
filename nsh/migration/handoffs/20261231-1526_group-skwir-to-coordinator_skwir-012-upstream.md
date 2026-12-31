---
id: 20261231-1526_group-skwir-to-coordinator_skwir-012-upstream
from: group-skwir
to: coordinator
type: handoff
status: open
created: 2026-12-31 15:26
---

## Skwir 上游合并

`../Wulfperl/vendor/skwir` 的 `venire` 分支已合入 `upstream/main@e782df3dc`，冲突已解决，尚未提交。该基线包含为 0.12 开发的功能，清单版本仍为 0.11.0。Wulfperl 的 `openspec/changes/migrate-skwir-to-fork/migration.md` 记录各 PR、提交及修改边界。

- #66 使用 ADR-166 的有界保留。搜索池也走 `App::is_search_result_location`，预设 ID 仍不可当查询文本编辑。
- #67 网格与泳道共用 `Shell::thumb_or_cover`。目录封面仅用 `thumbnails.folder_covers` 的 `inside`、`cover`、`off`，不转换旧布尔值。
- #68 标签计数和搜索池摘要使用 `Place::tip`。
- #69 `archive_index::attach_matched_cover` 先写 `fields::Matched`。ADR-178 尚未覆盖归档成员的指定页缩略图，`keys::MATCHED_PICTURE` 只携带图片引用。普通归档视图在 fork 和 Wulfperl 的 `archive_provider.rs` 都关闭 `Trail::matches`。
- #70 文件夹分组同排、短标题及导航采用上游实现。

## 验证范围

- 隔离原有未提交改动，`cargo check --locked` 通过 skwir、skwir-macos-view、skwir-index-cli 及 skwir-archive-worker。此处使用 vendored GPUI。
- 包含原有改动的测试树通过 nextest 执行核心、查询、搜索池、标签、缩略图与搜索保留测试。上游 `crates/skwir/tests/search_kept.rs` 原样附加到临时查询插件测试目标。1282 项通过、1 项失败、5 项跳过。失败位于 `crates/core/src/op/sys.rs` 的 `a_compressed_file_is_no_sparse_one`。单独执行系统 ditto 的 --hfsCompression 也未生成 UF_COMPRESSED 标志。
- 工作区 gpui-fast 使用 Rust 1.101.0，65 项 UI 定向测试通过。文案提取检查、Wulfperl 规范检查、NSH 宿主依赖解析及 Venire 准备脚本的 9 项测试通过。
- 未验证 gpui-fast 完整嵌入宿主、触屏实机和 Linux 窗口键盘交互，未执行截图验收。发布前保留原 gitlink、fork.lock 和来源登记，未更新迁移账本。
