# ptilo-tag-filtering Specification

## Purpose
定义 Ptilo 跨站标签白名单存储、运行时短路过滤优先级、写入前规则冲突判定以及向后兼容的云同步契约。

## ADDED Requirements

### Requirement: 跨站标签白名单存储与安全正则容错
系统 SHALL 在独立表 `ptilo_allow_tags` 中按 `(sourceId, tagName, filterMode)` 持久化标签白名单规则，支持精确文本（`filterMode = 0`）与正则（`filterMode = 1`）两种模式及启用开关；非法正则 SHALL 安全降级为不命中，SHALL NOT 中断信息流过滤。

#### Scenario: 添加并列出站点白名单标签
- **WHEN** 调用方通过 `mute.allow_tags.add` 写入一条带 `sourceId` 与 `filterMode` 的白名单规则
- **THEN** 系统 SHALL 持久化该规则，并在 `mute.allow_tags.list` 与 `mute.list` 的 `allowTags` 字段中返回

#### Scenario: 非法正则白名单容错
- **WHEN** 白名单包含语法非法的正则表达式并参与作品过滤
- **THEN** 系统 SHALL 将该条规则视为不命中，继续评估其余有效规则且不抛出错误

### Requirement: 白名单优先短路与直接屏蔽优先
作品过滤 SHALL 按固定优先级裁决：直接作品/作者屏蔽优先于标签白名单，标签白名单优先于标签黑名单；停用的白名单规则 SHALL NOT 生效。

#### Scenario: 标签白名单放行被黑名单命中的作品
- **WHEN** 一件作品同时命中当前站点的启用的标签白名单与标签黑名单，且未命中作品/作者直接屏蔽
- **THEN** 系统 SHALL 放行该作品

#### Scenario: 作品或作者直接屏蔽覆盖标签白名单
- **WHEN** 一件作品命中标签白名单，但同时命中 `ptilo_muted_works` 或 `ptilo_muted_users`
- **THEN** 系统 SHALL 隐藏该作品

#### Scenario: 跨站点白名单隔离
- **WHEN** 站点 A 配置了标签白名单 `cat`，站点 B 屏蔽了标签 `cat`
- **THEN** 站点 A 的白名单 SHALL NOT 放行站点 B 的作品

### Requirement: 两层规则冲突判定与改名自排除
写入或改名标签规则前，系统 SHALL 通过 `mute.check_conflicts` 判定「真实对抗（`hits_each_other`）」与「语义重叠（`shared_topic`）」两层冲突，并区分同名单重复与跨名单冲突。

#### Scenario: 跨名单同名规则报真实对抗
- **WHEN** 黑名单已存在规则 `gore`，新增同名白名单规则 `gore`
- **THEN** `mute.check_conflicts` SHALL 返回 `sameList = false`、`level = "hits_each_other"` 且 `recommendedLeftKeep = "existing"`

#### Scenario: 同名单完全相同规则跳过冲突
- **WHEN** 白名单已存在精确规则 `cat`，再次提交精确规则 `CAT`
- **THEN** `mute.check_conflicts` SHALL 跳过该条同名单重复项而不将其报告为冲突

#### Scenario: 改名时排除旧的自身规则
- **WHEN** 将白名单中已有的 `arknights` 改名为 `arknights_fanart`
- **THEN** `mute.check_conflicts`（rename 模式）SHALL 按值语义摘除原 `arknights` 规则，不产生自我冲突

### Requirement: 白名单独立字段向后兼容云同步
云同步导出与恢复 SHALL 将白名单规则保存在独立字段 `allowTags` 中，SHALL NOT 混入 `mutedTags`，避免旧客户端将白名单误写为黑名单。

#### Scenario: 同步信封隔离白名单与黑名单
- **WHEN** 系统构建云同步快照与兼容信封
- **THEN** 白名单规则 SHALL 仅出现在 `mutes.allowTags` 与顶层 `allowTags`，`mutedTags` 仅包含黑名单规则
