# 同作品多页不参与内部查重

## Why

同一投稿的多张图经常构图相近。逐页比较同一投稿会淹没真正跨投稿的候选，缺页时还可能把后续图片标到错误页码。

## What Changes

分类为 BUGFIX、BEHAVIOR。只提示不同作品之间的相似页。旧的内部待核对项退出队列，用户已经作出的决定仍可撤销。缺页保留原位置，拒绝用封面或错页补位。

## Capabilities

### New Capabilities

- `ptilo-bookmark-similarity` 归 Ptilo 模块维护。稳定 ID 为 `feature.ptilo.bookmark_cross_work`、`data.ptilo.bookmark_page_identity`。

### Modified Capabilities

无。沿用 `contract.backend.ptilo_rust_first` 和 `data.freya.shared_root`。

## Impact

影响本地收藏查重、缓存查询、历史回填和自动收藏。Out of scope 包括云端改写、清除人工决定、相似度阈值调整、界面重绘和其他 capability 的批量生成。
