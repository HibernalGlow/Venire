# Proposal

## Why

Ptilo 的 Booru、Archive 与其他外部媒体下载在每次任务中重建 HTTP 客户端，重复承担连接建立成本；详情图片已进入磁盘缓存时，下载操作仍可能再次请求网络。大附件也需要在保留站点认证、代理和完整性检查的条件下提高吞吐。

## What Changes

- 为外部媒体下载增加按主机共享连接、分域名并发上限与 429 冷却恢复。
- 对达到 8 MiB 且响应声明支持字节范围的大文件启用四路 Rust Range 分片，并校验每段响应和最终文件长度。
- 将已加载的 Ptilo 外部图片缓存路径传给 Rust 下载器，验证缓存来源与完整文件后复用。
- 保留小文件单流、断点续传、站点请求头、HTML 过盾检测和 HTTP/1.1 回退行为。

## Capabilities

### New Capabilities

- `ptilo-download-transport`：Ptilo 外部媒体下载的连接复用、分域名并发、缓存复用和大文件分片行为。

### Modified Capabilities

- 无。

## Impact

- 变更分类为 `FEATURE`、`BEHAVIOR`、`ARCHITECTURE`、`INTEGRATION`。
- 影响 `vendor/ptilo/rust/crates/ptilo-engine` 下载传输与外部站点调度，以及 Ptilo Flutter 下载桥接参数。
- 更新 `openspec/ids.yaml` 并新增 Ptilo 下载传输 capability。
- 外部 aria2 JSON-RPC、站点镜像自动切换和 Pixiv 专用下载栈不属于本变更；本变更不批量生成其他 capability。
- `venire.DESIGN` 无视觉变更，不做修改。
