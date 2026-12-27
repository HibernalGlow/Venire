## ADDED Requirements

### Requirement: 详情覆盖期间的移动导航
移动工作区 SHALL 在存在可见的非停靠作品详情时隐藏底栏和底栏气泡，最后一层详情离开后恢复原导航策略。

#### Scenario: 在站点详情中返回
- **WHEN** 用户从 X 或 Telegram 打开作品详情并触发系统返回
- **THEN** 系统 SHALL 只关闭当前详情，保留背景列表，停靠详情和后台保活页面 SHALL NOT 隐藏前台底栏。
