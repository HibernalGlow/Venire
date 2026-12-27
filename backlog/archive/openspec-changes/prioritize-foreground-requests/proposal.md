## Why

从画师列表进入作品时，缩略图持续补位，部分详情还要等待评论。源码显示后台预取可能占住同图的等待入口，切换焦点后排队请求也缺少降级机制。实际公网耗时待测。

## What Changes

- BUGFIX / BEHAVIOR / ARCHITECTURE / INTEGRATION。提供通用前台请求调度包，接入 Ptilo 画师列表、作品详情数据及图片，限制焦点加载期间的次要并发。
- 同一资源按仍有需求的消费者共享，失焦可降级，无人等待的排队图片可撤回，保留在途传输和缓存。
- 修复后台预取阻塞前台和并发等待丢失完成信号的问题。优先发布作品内容。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration` 拟增加「共享前台请求调度」要求。遵守 `contract.module.isolation` 和 `contract.backend.ptilo_rust_first`。

## Impact

影响 Venire 公共包、Ptilo Flutter 请求入口和 Rust 缓存。out of scope 包括未接入模块、下载任务、播放器、视觉布局、跨进程带宽控制及其他 capability 批量生成。
