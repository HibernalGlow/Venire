# 收藏查重的作品边界

## Context

旧索引只跳过当前行，详情中的空地址会在展示列表里被压缩。需要兼容已有决定和缓存。

## Goals / Non-Goals

逐页保留索引，只排除同来源同作品的配对。Out of scope 包括改动阅读器的图片列表、全库重算、云端操作和视觉改版。

## Decisions

- `feature.ptilo.bookmark_cross_work` 在 Rust 按身份查出同作品行，保留覆盖索引扫描。按账户清理历史待核对关系，撤销同作品决定时解除关系。保留其他已处理记录。
- `data.ptilo.bookmark_page_identity` 取图保留空位，显式校验 Pixiv 页地址。缺页可重试。沿 `contract.backend.ptilo_rust_first` 使用现有异步绑定。
- 沿用 venire.DESIGN 的 `themes.expressive` 和 `policy.reuse`，不变更控件。

## Risks / Trade-offs

旧缓存可能缺少路径摘要。仅凭相似度无法断定错图，不推断删除。无页号的独立地址依赖站点顺序。
