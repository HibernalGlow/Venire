本次只验证目录加载，范围外包括迁移账本和视觉规范变更。

## 1. 实施与回归

- [x] 1.1 隔离批量加载并验证封面缓存、选图和开关。运行 `cargo test --locked -p skwir-plugin-thumbnails --lib folder_covers`。
- [x] 1.2 实现可见队列和切换取消。在仅含两份封面补丁的基线上运行 `cargo test --locked -p skwir-ui --features gpui_platform/runtime_shaders --lib views::grid`。
- [x] 1.3 在固定基线用 `patch -p1 -F0` 验证补丁及跨仓一致性，记录目录样本计时。
- [x] 1.4 运行 `openspec validate optimize-skwir-folder-loading --strict` 和 `openspec validate --specs --strict`。
- [ ] 1.5 在 Skwir fork 中保留离屏后已完成的封面槽位，以有界 LRU 次序淘汰，并回归检查滚动返回复用、未完成任务取消和缓存容量。

## 迁移前验证记录

以下为旧版验证记录。当前构建和回归步骤见 [fork 迁移](../migrate-skwir-to-fork/tasks.md)。

在 Skwir v0.11.0 的独立导出中依序应用 `folder_covers.patch` 与 `folder_loading.patch`，两份文件分别与另一仓库的副本逐字节一致。`python3 tools/skwir/prepare.py --check` 在固定提交上以零模糊匹配应用全部 25 份补丁。变更严格校验和 13 项长期规格常规校验通过。长期规格严格校验中，已有的 `ptilo-reader-auto-save` 因 Purpose 少于 50 字符未通过。

编译检查使用加入并行标签分类补丁前的 24 份补丁快照，已比对两次导出中本次涉及的 6 个源码文件，内容一致。该快照通过 `cargo check --locked --offline -p skwir-macos-view -p skwir-plugin-thumbnails --features gpui_platform/runtime_shaders`。宿主在加入优化前已有 20 处 UI 测试编译错误，涉及 `EntryId::new`、`Provenance` 的导入和 `entry_groups` 参数。未将其他功能的测试修补纳入本改动。

独立导出通过 17 项缩略图插件测试及 40 项定向 UI 测试。对插件和 UI 分别使用 `cargo test --locked -p skwir-plugin-thumbnails --lib` 及 `cargo test --locked -p skwir-ui --features gpui_platform/runtime_shaders --lib -- views::grid:: name_lines::tests:: thumbs::tests:: views::entry::tests:: list::tests::` 可复核同一范围。

本地调试构建使用临时测试串行计时，数据为中位数，未测窗口绘制。每个目录 32 个文件，测试前已创建样本。

- 1,000 个文件夹调用 `app.metadata.fill` 直到前 48 个封面选定，旧版扫描全部目录，新版仅对前 48 个目录调用提供者。新旧各两组，每组五轮，顺序为旧、新、新、旧。耗时从 147.12 ms 降至 5.54 ms。此项针对需要整批元数据的操作，不含图片解码。
- 单独处理 48 个目录，以 320 × 240 JPEG 为封面，经原生缩略图服务取到全部 48 张图。五组均先旧后新，首轮中位数为 562.15 ms 和 481.57 ms，区间重叠。后续各 20 轮为 7.08 ms 和 7.07 ms。该数据不能证明解码本身提速。

## 2. Needs Verification

- [ ] 2.1 实机复核快速往返、滚动和远程挂载下的首屏与最终缩略图时间。命令行数据仅覆盖所测阶段。
