# Spec Delta

## ADDED Requirements

### Requirement: Rossi 与 Ptilo 共用现代设置工作区，Rossi 保留经典 UI 回退
Rossi 设置 SHALL 提供与 Ptilo 一致的可搜索 Bento 设置索引、可折叠侧栏和连线预览工作区。可内嵌的真实设置项 SHALL 在引线、画布与列表模式中保持可识别的编辑入口；Rossi SHALL 保留可持久化的一键经典 UI 回退，并可在任意主题下往返切换。

#### Scenario: 在任意主题使用现代设置
- **WHEN** 用户选择现代设置 UI 并切换到任意主题预设
- **THEN** 现代 Bento 设置工作区 SHALL 保持可用，主题变化 SHALL NOT 隐藏其入口或强制改回经典 UI

#### Scenario: 浏览和搜索设置
- **WHEN** 用户在桌面、平板或窄屏设置索引中折叠侧栏、搜索分类或打开搜索命中
- **THEN** 分类索引 SHALL 保持可达，搜索命中 SHALL 打开对应设置分区，已选状态 SHALL 与详情面板同步

#### Scenario: 通过预览编辑真实设置
- **WHEN** 用户在详情舞台切换引线、自由画布或列表模式并选择可内嵌设置项
- **THEN** 舞台 SHALL 显示与该分区配置项对应的预览锚点和编辑入口，打开的编辑器 SHALL 操作现有设置表单且不得重复挂载

#### Scenario: 往返切换经典和现代界面
- **WHEN** 用户从现代或经典设置界面触发切换，并重启设置页面或更换主题
- **THEN** Rossi SHALL 立即呈现所选界面、持久化该选择，并在两种界面中提供反向切换入口
