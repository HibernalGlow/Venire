## Why

macOS 阅读高分辨率 JXL 时，首次翻页需要等待完整解码和上传。

## What Changes

- 支持先显示可用的 JXL 低频预览，再更新同一页的完整画面。
- 预取与缓存只保留完整页。其他图片及缺少可用预览的页面沿用原流程。

## Capabilities

### New Capabilities

- `rossi-progressive-reading` macOS 原生阅读器的渐进取页与缓存边界。

## Impact

Rossi 解码和呈现库，以及独立版与聚合版的原生显示桥。沿用现有阅读器和纹理，不新增设置。
