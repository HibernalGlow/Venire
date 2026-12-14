## Why

PC 端收藏后，移动端即使执行云同步也仍显示未收藏。收藏状态只存在本机 `ptilo_bookmark_states`，WebDAV 快照只带 Keep/设置/历史等域；详情页又只读本机状态集合，必须先打开收藏页触发 `mirror.sync` 才可能补上。Pixiv 仍是收藏真源，但设备之间缺少一份可合并的本机状态缓存。

## What Changes

- **FEATURE / BEHAVIOR / INTEGRATION**：把本机收藏状态（含取消收藏墓碑与外部作品状态 blob）纳入 Ptilo 云同步快照。
- 按账户+作品号（blob 按 key）以 `updatedAt` 做 LWW 三路合并；墓碑参与合并，避免旧真值复活。
- 云同步落库后刷新运行中的收藏集合，详情页无需等待下一次收藏镜像扫描。
- 收藏镜像、Pixiv 服务端真源与本地状态各司其职：镜像仍由 `mirror.sync` 拉取，本改动不复制整张镜像表到云端。

## Capabilities

### New Capabilities

- `ptilo-cloud-sync` 约定本机收藏状态的云同步域、LWW 合并与墓碑语义。

### Modified Capabilities

无。

## Impact

涉及 `vendor/ptilo/rust/crates/ptilo-engine`（同步快照、域过滤、三路合并、delta 域）、`bridges/ptilo_bridge`（读取状态）与 `vendor/ptilo/flutter`（同步后回灌）。范围外（out of scope）：把整张 `bookmark_mirror_table` 上传云端、改变 Pixiv 收藏接口或自动删除远端收藏。
