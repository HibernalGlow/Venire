## ADDED Requirements

### Requirement: 从作品当前页查询
系统 SHALL 仅在用户主动选择 IQDB 后上传当前页的缩略图，并在应用内展示结果。

#### Scenario: 多页作品
- **WHEN** 用户停在非首页并从详情的以图搜图中选择 IQDB
- **THEN** 系统提交当前页，在等待时显示进度，返回后并排显示查询图和首个匹配

#### Scenario: 无结果或失败
- **WHEN** 服务未匹配或请求失败
- **THEN** 系统区分空结果与错误，提供重试和关闭，关闭后不再跳转

### Requirement: 比对和切换作品
系统 SHALL 按相似度降序列出匹配，逐项保留 providerId、originalId、originalUrl。

#### Scenario: 同号跨站
- **WHEN** 多个来源返回相同编号
- **THEN** 每个来源保留独立候选，可切换比对图，显示百分比、来源、编号和可用尺寸

#### Scenario: 打开匹配
- **WHEN** 用户选择打开支持的来源作品
- **THEN** 关闭搜图面板，沿当前工作区的详情路径加载对应来源和编号，不打开浏览器或改变全局站点

#### Scenario: 未支持来源
- **WHEN** 候选缺少站点适配器
- **THEN** 仍可比对并明确标示详情不可用
