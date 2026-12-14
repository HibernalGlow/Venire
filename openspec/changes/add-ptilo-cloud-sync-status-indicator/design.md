# 设计：顶栏云同步状态指示

## 状态模型

| 相位 | 触发 | 表现 | 结束 |
|---|---|---|---|
| `idle` | 默认 | 云图标 + 待上传角标 | — |
| `syncing` | 手动或静默同步开始 | 云图标持续旋转（1100ms/圈） | 同步返回 |
| `success` | 手动同步 `ok=true` | 勾选图标 + `CalmColors.success` | 2.6s 后回 `idle` |
| `failure` | 手动同步 `ok=false` / 抛错 | 错误图标 + `colorScheme.error` + 520ms 抖动 | 2.6s 后回 `idle` |

静默同步在 finally 中直接回 `idle`，不制造高频成功闪烁。同步期间再次点击由 `_cloudSyncing` 直接吞掉，避免并发写远端。

## 待上传计数

`sync.status` 新增 `pendingChanges`：读取 `__sync_base_snapshot__`，用同一套 `build_cloud_sync_snapshot_json` 生成当前快照后逐域对比。

- 对象按 key 递归；数组优先按稳定身份（`workId` / `illustId` / `nativeId` / `canonicalKey` / `id` / `key` …）配对，每个新增 / 删除 / 变更记录计 1。
- 跳过 `timestamp`、`settingsUpdatedAt`、`widgetBoardsUpdatedAt` 与内部 `__` 键，避免每次生成快照都产生假脏数据。
- 无基线时返回 0；前端角标 0 条隐藏，>99 显示 `99+`。
- 本地写入后 1.5s 防抖刷新；同步完成、启动与配置读取时直接刷新。

## 组件边界

- `PtiloSyncStatusScope`（InheritedWidget）挂在工作区外壳，页面内所有顶栏同步图标原地读取，避免每个页面各自转发状态。
- `PtiloSyncActionGlyph` 只负责相位 → 图标 / 颜色 / 动效与角标，不持有业务状态。
- 动效尊重 `MediaQuery.disableAnimations`；时长使用 `VenireMotion.fastEffects`。
