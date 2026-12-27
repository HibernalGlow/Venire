## ADDED Requirements

### Requirement: 外部标签词典与项目偏好隔离

系统 SHALL 将用户选择的词典作为只读输入，按所属项目保存文件引用、顺序与展示偏好。展示译名 SHALL NOT 替代文件路径、规范标签或文件注释。其他模块的词典存储迁移 out of scope。

#### Scenario: 在 Rossi 中选择 Skwir 词典

- **WHEN** 用户调整本地文件标签的词典优先级或显示模式
- **THEN** 设置 SHALL 通过既有偏好后端保存于 Rossi 域，词典内容与其他项目偏好保持不变

#### Scenario: 通过译名选择文件标签

- **WHEN** 用户按译名选中一个规范标签并确认保存
- **THEN** 文件元数据 SHALL 只接收选中的规范名，文件名与已有文件注释保持原样
