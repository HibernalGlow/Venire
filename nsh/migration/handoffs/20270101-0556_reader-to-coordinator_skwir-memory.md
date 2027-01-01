---
id: 20270101-0556_reader-to-coordinator_skwir-memory
from: reader
to: coordinator
task: NSH-83
type: handoff
status: open
created: 2027-01-01 05:56
---

## 摘要

Skwir 按行展开搜索详情，隐藏时暂停当前遍历、合并搜索池列表刷新并回收窗口缓存。Reader 保留邻页预读与交接帧，离屏图块释放 GPU 纹理。上游同步入口记录在 Wulfperl 的 `openspec/changes/reduce-skwir-search-memory/design.md`。

## 实测与验收证据

- 此前对 full 宿主的只读采样约 2.63 GiB，Small 堆约 1,961 MiB，Large 堆约 287 MiB，图形相关约 414 MiB。观察到 Skwir 搜索线程活动。未采集分配调用栈，无法拆出标签对整个堆的贡献。未重启或替换正在使用的程序。
- Skwir 标签夹具为 10,000 行 × 每行 115 个手动标签，词汇 20,000 种。旧手动标签临时向量和双名称列表对照实际 `fill_entry`，独立进程交错三轮。macOS `/usr/bin/time -l` 峰值内存中位数从 173.38 MiB 降至 70.73 MiB，下降 59.2%。未优化测试程序耗时中位数从 0.76 s 到 0.64 s。复现命令见上述 design.md。
- 查询 216 项通过，2 项忽略。macOS 的 MIME 名称用合成 PNG XML 和 globs2，受进程内类型名缓存影响的一项单独运行。标签 106 项通过，3 项忽略。搜索池 14 项通过，显式指定同一工作树编译的 SKWIR_ARCHIVE_WORKER。512 行请求中间 24 行，仅这 24 行带有标签列表。4,096 个逆序命中仅返回一条摘要，打开时完整有序。三图 tar 核对首个命中与按需封面内容。Skwir UI 纯逻辑覆盖滚出、再次绘制、替换和隐藏释放。
- Venire 的 GPUI `cargo check --offline --locked --features with-full`、AppKit 扩展锁定检查、fork 的 skwir、skwir-macos-view、skwir-archive-worker、skwir-index-cli 锁定检查及 Wulfperl OpenSpec 严格校验通过。prepare 脚本 9 项通过。Bun 映射 nsh/test 到 bun:test，桥接与历史 39 项、翻页与图层 16 项通过。临时脚本验证备用浏览页迟到回包和恢复选择。Reader 使用指向工作树的临时清单，图块、压力、邻页和交接 10 项通过，GPU 一项忽略。
- 额外检查未通过的项目为 Wulfperl 旧版独立 embed 工程的 GPUI 接口和 open-with 的两个 from_search 测试。后者在切换新标签页后读取旧窗格位置得到 None。Venire 使用 fork 中的 crates/venire-view。
- 4-Panel、Motion Keyframe Filmstrip、更新后整机进程内存、真实显存及上屏延迟未测。未启动 GUI，Reader VERIFIED 0 / 105。

## 涉及改动文件

- `../Wulfperl/vendor/skwir` 的 venire 分支，基线 1fb559551。主要改动位于 tags、query、search-pool 插件。core 增加默认可见性接口、取出旧搜索缓存的方法。ui 嵌入入口和 venire-view 负责视图挂起、图集释放和恢复。另修复匹配页已有的两个 tooltip 引用和一处 EntryId 类型路径。
- `nsh/workbench/WulfperlSkwirTabView.tsx`、`hosts/venire-skwir-gpui-host/src/skwir_component.rs`、`ext/venire-skwir-native/src/lib.rs` 和 `hosts/archive_component.rs`。

## 需要对方处理的事项 / 共享文件变更单

- 待隔离桌面验证大结果集带 Reader 往返、分屏切换及快速翻页。已展开行、排序需要的字段、当前页和独立共享索引任务继续保留。没有额外补丁栈或共享文件变更请求，未提交、未更新发布指针。
