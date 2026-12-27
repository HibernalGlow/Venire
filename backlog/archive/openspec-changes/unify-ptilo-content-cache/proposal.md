## Why

切回作品后译文消失，部分缩略图每次重新请求，增加等待、流量和翻译成本。

## What Changes

- 详情翻译和远程图片共享有界会话缓存，合并重复请求。
- 恢复作品的显示选择，按有效配置复用成功的译文。
- 按请求身份缓存预览图和缩略图，支持清理。

## Capabilities

### New Capabilities

- `ptilo-content-cache` 约定会话复用、请求隔离和失效。

### Modified Capabilities

无。

## Impact

影响 Ptilo 详情、阅读器和媒体缓存。视觉调整和跨设备同步在范围外（out of scope）。
