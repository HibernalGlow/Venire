# Design

## Classification

FEATURE, INTEGRATION

## Decisions

- 使用 `download.saveWhileReading.<sourceId>` 持久化每站点开关。source ID 是策略键，不建立站点特例开关真源。
- Reader 成功返回后触发入队，避免失败移交产生任务。
- X、Telegram 与已注册外站复用 Ptilo 现有任务队列及下载中心。已存在有效本地文件时由 Reader resolver 优先读取。
- 启动恢复沿用下载任务表与来源适配器。Telegram 通过 `messages.download` 重试，X 与外站使用现有持久化下载任务。

## Risks

站点的重试能力由各来源下载适配器决定。动态注册站点若未提供持久化下载实现，自动入队仍可能失败，任务应保留失败状态供下载中心处理。

## Out of Scope

不引入新的队列数据库，不改变手动下载行为，不改写来源插件的媒体解析协议，不批量生成其他 capability。
