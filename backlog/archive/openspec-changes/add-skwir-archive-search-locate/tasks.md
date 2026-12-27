# Tasks: Skwir 压缩包内搜索定位、临时叠层封面与预览命中页置顶

- [x] 1.1 创建 OpenSpec 变更文档 (`proposal.md`, `design.md`, `tasks.md`, `.openspec.yaml`)
- [x] 2.1 在 `tools/skwir/plugins/search_pool` 添加 `skwir-platform` 依赖并实现 `src/archive_index.rs`（压缩包成员扫描、TagSpaces `.ts/*.json` 与 `[tag]` 解析、逐页规则匹配、命中页缩略图缓存提取）
- [x] 2.2 扩展 `tools/skwir/plugins/search_pool/src/store.rs`（`pool_archive_watermarks` / `pool_archive_members` / `pool_preset_archive_hits` 表与读写接口）
- [x] 2.3 更新 `tools/skwir/plugins/search_pool/src/refresh.rs`、`provider.rs` 与 `lib.rs`（增量扫描压缩包、挂载 `"search_pool.matched_cover"` 元数据、暴露 `active_archive_hits`）
- [x] 3.1 创建独立插件 crate `tools/skwir/plugins/light_reader/`（迁移 `light_reader.rs`、接入 `active_archive_hits` 命中页置顶与大纲、注册独立版 `venire.open`）
- [x] 3.2 清理 `tools/skwir/view/` 重复的 `light_reader.rs`，在 `rossi_plugin.rs` 中替换独立版预览菜单项为嵌入式 `rossi.open_in_reader`
- [x] 4.1 生成并接入 `tools/skwir/light_reader_wire.patch` 与 `tools/skwir/archive_match_cover.patch`，更新 `prepare.py`、`series` 与 `workspace.patch`（并修复 `view_color_filter.patch` 中 `gpui::px(8.)` 作用域错误）
- [ ] 5.1 通过 Paseo CLI 执行 `prepare.py --refresh-lock`、`prepare.py --check`、`cargo test -p skwir-plugin-search-pool -p skwir-plugin-light-reader` 以及 `bash tools/skwir/package_standalone_dmg.sh` 并验证产物
