# 预设的局部站点选择与按站采集

## Why

预设缺少可编辑的归属，跨站同名查询可能覆盖错误目标。采集固定访问 Pixiv。

## What Changes

FEATURE、BEHAVIOR、VISUAL、BUGFIX。列表可独立切站或综合查看。保存、更新及采集使用明确的站点，保留原始作品身份。

## Capabilities

### New Capabilities

- ptilo-preset-collection 覆盖局部站点选择与按站采集。注册表尚无对应 ID。

## Impact

Ptilo 搜索与本地榜、已有后端契约及采集存储。沿用 navigation 与 backend-contracts。

## Out of scope

不重排主导航，不引入新站点协议，不批量生成其他 capability。

## 多标签与多站点扩展

同一预设可指定主站和附加站点，保留一条查询和一组筛选。重排本地预设选择器、保存和编辑界面，复用站点菜单。默认只浏览当前匹配的单站，综合视图供偶尔对照使用。
