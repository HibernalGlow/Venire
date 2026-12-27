# 画师气泡工作区

## ADDED Requirements
### Requirement: 单气泡默认窗口模式
系统 SHALL 在活跃工作区数量由多个减少到单个、且仍有聚焦工作区时，把窗口切换到设置项 `navigation.singleBubbleWindowMode` 指定的模式；该设置默认 `FULLSCREEN`，并允许用户改为 `FLOATING`。切换 SHALL 同步更新剩余气泡的首选窗口模式，使收起后重新进入仍保持同一默认。

#### Scenario: 默认回到全屏
- **WHEN** 悬浮台中有两个及以上工作区，用户关闭其它工作区后只剩一个且仍在聚焦态
- **THEN** 当前窗口 SHALL 切换为独占全屏，剩余气泡的首选窗口模式 SHALL 同步为全屏

#### Scenario: 设置改为悬浮
- **WHEN** 用户把 `navigation.singleBubbleWindowMode` 设为 `FLOATING` 后重复上述关闭操作
- **THEN** 当前窗口 SHALL 保持/切换为悬浮台，SHALL NOT 强制全屏

#### Scenario: 单个气泡不受影响
- **WHEN** 当前本来只有一个工作区，用户关闭它
- **THEN** 系统 SHALL 按既有返回栈与收起逻辑处理，SHALL NOT 触发单气泡窗口模式切换
