## Why

顶栏「云同步」按钮只有静态云图标，用户点完不知道同步正在进行、是否成功、失败原因，也不清楚本地还有多少记录没上传，只能去设置页翻状态或凭感觉重复点击。

## What Changes

- **FEATURE / BEHAVIOR / VISUAL**：顶栏云同步按钮按同步阶段显示四种状态：常态、同步中（旋转）、成功（勾选 + 成功色）、失败（错误色 + 抖动）。
- 本地相对上次同步基线尚未上传的记录数以角标显示在按钮右上角，超过 99 显示 `99+`；0 条时隐藏。
- 待上传数由 Rust `sync.status` 返回：逐域对比当前同步快照与 `__sync_base_snapshot__`，按记录身份统计新增 / 删除 / 变更，不额外持久化脏标记。
- 静默后台同步只展示「同步中」并自动回到常态；手动点击同步才展示成功 / 失败停留态。
- 减少动态效果开启时禁用旋转与抖动，仅保留图标与颜色切换。

## Capabilities

### New Capabilities

- `ptilo-cloud-sync`：新增云同步状态指示与待上传计数的行为契约。

### Modified Capabilities

无。

## Impact

涉及 `vendor/ptilo/rust/crates/ptilo-engine`（`sync.status` 增加 `pendingChanges`、快照对比计数）、`vendor/ptilo/flutter`（同步相位、待上传数、顶栏图标与作用域）与 i18n 文案。范围外：云同步协议、冲突策略、收藏镜像扫描与远端数据本身。
