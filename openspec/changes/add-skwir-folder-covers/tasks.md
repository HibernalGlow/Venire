## 1. OpenSpec 规范与基线准备
- [x] 创建 `add-skwir-folder-covers` 变更目录并编写 `proposal.md`、`design.md`、`tasks.md` 与 `specs/skwir-folder-covers/spec.md`
- [x] 使用 `openspec validate add-skwir-folder-covers --strict` 校验规范格式

## 2. 目录封面元数据提供者（`skwir-plugin-thumbnails`）
- [x] 实现 `crates/plugins/thumbnails/src/folder_covers.rs`：封面选择优先级（显式封面 > 自然排序首图 > 有界子目录穿透 > 归档/PDF 兜底）、符号链接循环防护、包目录过滤、远程挂载与车道隔离检查
- [x] 在 `crates/plugins/thumbnails/src/lib.rs` 中声明 `thumbnails.folder_covers` 设置项并注册 `folder_covers::Provider`
- [x] 编写 Rust 单元测试覆盖显式封面优先、自然排序、子目录穿透、循环符号链接、空目录回退、设置关闭与远程/跨车道防护

## 3. 网格视图目录封面渲染（`skwir-ui`）
- [x] 在 `crates/ui/src/views/grid.rs` 中实现 `folder_cover` 渲染与 `ThumbView::Unavailable` 图标回退，保持现有 `place` 标签拼图、选中高亮、标记角标与标签条不变
- [x] 保持 `grid.rs` 现有单元测试全部通过并补充必要断言

## 4. 解耦补丁与验证
- [x] 导出干净补丁 `tools/skwir/folder_covers.patch`
- [x] 运行 `python3 tools/skwir/prepare.py` 验证补丁在 `patch -s -p1 -F0` 下与其他补丁无冲突应用
- [x] 运行 `cargo test --locked -p skwir-plugin-thumbnails`、`cargo test --locked -p skwir-ui --features gpui_platform/runtime_shaders views::grid::tests` 与 `cargo check --locked -p skwir-macos-view` 验证编译与单测全部通过
