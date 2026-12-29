# NSH-84 控制与页码证据（2026-12-30）

接口见 `nsh-84-controls.md`。仅供总控合并。以下证据覆盖 Rust、nshm 和无窗口 GPU 侧，均保留 PARTIAL，不替代真实界面或性能验收。代码路径相对 `nsh/workbench/ext/venire-reader/src/`。

| 项 | 已接入和证据 | 缺口 |
|---|---|---|
| rossi-14 | `viewport.rs::publish` 在有效设置变化时回送 settingsChanged，`Reply::Sorted` 重新定位原图 | 仅当前会话，不含跨会话偏好存储 |
| rossi-15 | `pageChanged`、`loadState` 同时提供 page 和 sourcePage，排序不改变源页 | Crux 存储与恢复由 85/86 跨层验证 |
| rossi-18 | `Viewport::plan` 按排序映射给 Column 提供尺寸，按源页读取并换算显示页 | 未实测长条漫全流程 |
| rossi-19 | 单双页规划按显示槽位调用 NSH-83 spread，缓存按源页；`facade_sort_pause_resume_and_wait_for_original` 验证翻页后像素改变 | 未实测多跨页、章节边界 |
| rossi-24 | `session.rs::Book::order` 调 NSH-83 PageOrder，映射后本地 render_ordered、在线取原 URL。`online_order_uses_source_filename_and_retains_original_indices` 测 4 档，`facade_sort_pause_resume_and_wait_for_original` 测本地反转后原图像素不变 | 自定义拖动、跨章未接 |
| rossi-29 | `controls.rs::Slideshow` 计时，`session.rs` 通过 recv_timeout 唤醒，`Viewport::tick` 末页停止、手动切页重新计时。真实 CBZ 离屏用例验证末页停表 | 循环、下一章策略及条漫按屏百分比推进未接 |
| rossi-30 | `tick` 横翻先请求下组原图，缺失、预览或未上传的纹理均不放行。离屏用例触发 memory_pressure 后验证等待帧上仍为旧图 | 未在真实网络延迟与双页下验证；当前到期才发起缺页请求 |
| rossi-31 | `pause_preserves_only_unspent_dwell` 覆盖暂停剩余时间与停止；`facade_sort_pause_resume_and_wait_for_original` 验证原生唤醒和状态事件 | TSX 进度指示及实机交互由 85 验证 |
| rossi-37 | `Book::render` 本地排序后使用 render_ordered，按 NSH-83 显示位置传入 | 在线预取、性能与缓存命中率未验 |
| rossi-39 | 显示页码与源页同时发布，零基索引 | 栏显示由 85 验证 |
| rossi-46 | `Reader.setSort` 支持 original/name/name_desc/reverse。`orderChanged` 仅在映射更新时发布；名称排序采用自然序，降序反转该序列 | 未接自定义手动重排或持久化 |
| rossi-47 | 原像素默认不变，`facade_to_offscreen_cbz_and_animated_props` 逐像素验证物理显示、平移与复位 | 仍缺双端真实显示截图 |
| rossi-48 | 支持 90 度增量和取模角度回送，离屏旋转读回 | 复位控件由 85 验证 |
| rossi-49 | 原生模式命令和 settingsChanged.mode | 需双页或纵向控件实机联调 |
| rossi-50 | 原生方向命令与跨页顺序、settingsChanged.direction | 需 RTL 跨页实机联调 |
| rossi-64 | 显示索引 goTo，定位后发回源索引；真实 CBZ 排序后跳页测试 | 进度拖动由 85 验证 |
| rossi-67 | `orderChanged.order` 为缩略图提供显示位置至原始页索引表 | 缩略图条和本地缩略图内容需另验 |

从 Venire 根目录执行 `CARGO_TARGET_DIR="$PWD/build/perf/reader-target" cargo +1.98.1 test --lib --locked --offline -j2 --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml`，首轮 9 通过、0 失败、1 忽略（数据集 A 专项）。未启动窗口、未发网络请求、未注入全局输入。
