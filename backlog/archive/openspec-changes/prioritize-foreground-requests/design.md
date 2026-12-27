## Context

Ptilo 图片已有 8 个常规并发和 2 个焦点预留。缩略图后进先出，排队只能升级。Rust 在获取后台名额前登记同图等待，通知与订阅之间存在竞态。以上为 source-inferred。

## Goals / Non-Goals

优先启动详情数据和当前媒体，保留列表返回体验与缓存复用。out of scope 为改变 FRB 接口、强制抢断已传输字节、接管独立下载或承诺公网时延。

## Decisions

- 「共享前台请求调度」遵循 contract.module.isolation。公共包只协调 UI 发起的异步工作，沿用 contract.backend.ptilo_rust_first 与 venire.DESIGN 的 components.artist_workspace、patterns.retained_workspace_switch。
- 参考 Nuke 的请求合并和优先级机制。Dart pool 仅提供先到先服务的容量限制，难以在入队后升降级。使用 SDK 有序集合维持同级顺序，保留焦点名额，焦点存在时暂缓普通补位，给低优先级保留推进机会。
- 图片按原缓存键共享，保活隐藏时降级，可见时恢复。元数据按单次调用调度，独立于附属内容。Rust 用 Tokio OnceCell 交付共享结果，后台先拿名额再参与合并。缓存目录隔离。
- 参考 [Nuke 性能指南](https://kean-docs.github.io/nuke/documentation/nuke/performance-guide/)、[Dart pool 源码](https://github.com/dart-lang/tools/blob/main/pkgs/pool/lib/pool.dart) 和 [Tokio OnceCell](https://docs.rs/tokio/latest/tokio/sync/struct.OnceCell.html)。

## Risks / Trade-offs

在途工作自然结束，弱网下短期仍会竞争。焦点持续加载时次要资源吞吐会降低。使用受控阻塞、退出与重试测试验证先后关系，真实网络耗时为 unknown。
