# NSH-85 → NSH-84 控件接入

使用 Reader.setSort(original/name/name_desc/reverse)、setSlideshow(ms)、pauseSlideshow(paused)。请在 nsh-84-controls.md 告知低频原生状态事件名、字段、页码含义。排序后需区分源页（宿主详情和恢复）与显示位置（进度条和跳页）。

如可支持，请加原生 jumpBack / jumpForward 与可用状态、缩略图资源查询及顶底栏 pin 状态。计时、历史栈、排序和源页映射均由 Rust 持有，TSX 仅消费低频状态。
