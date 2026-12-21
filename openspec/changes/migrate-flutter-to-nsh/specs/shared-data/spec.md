# Spec Delta

<!-- 范围外（out of scope）包括迁移用户文件、改变既有下载可见性和合并不同项目的数据库。 -->

## MODIFIED Requirements

### Requirement: Freya 共享数据根单一真源
系统 SHALL 使用一个名为 `.freya` 的共享数据根作为跨模块数据位置的单一真源，并在 `projects/` 下为 venire、rossi、ptilo 建立平级且彼此隔离的项目目录；SHALL NOT 把任一项目目录嵌套归属到另一项目之下。

#### Scenario: 解析宿主根目录
- **WHEN** 应用需要解析 Freya 宿主根目录
- **THEN** 系统 SHALL 按平台规则解析（Windows `%USERPROFILE%`、macOS/Linux `$HOME`、Android `/storage/emulated/0`、iOS App Group），并据数据布局版本定位 `.freya`

#### Scenario: 跨项目数据隔离
- **WHEN** venire、rossi、ptilo 各自读写数据
- **THEN** 三者 SHALL 位于 `projects/` 下的平级目录，各自拥有独立的 schema/data 版本，且彼此数据 SHALL NOT 嵌套或互相覆盖

#### Scenario: 共享模型与业务数据分离
- **WHEN** 存放跨模块共享的模型与下载数据
- **THEN** 系统 SHALL 将其放入共享区（shared_models / shared_downloads），与项目私有数据分离

#### Scenario: 通过已授权来源选择和读取
- **WHEN** 用户浏览已有根或选择不提供本地路径的文件，系统要求新增授权、授权过期或用户撤销访问
- **THEN** 服务 SHALL 限于当前项目、来源和授权范围解析位置，保留系统授权流程。失效后停止有关监听与读写，显示重新授权或取消入口。临时副本不得成为长期文件身份，使用结束后仅清理本次持有的临时资源

#### Scenario: 文件变化与历史定位
- **WHEN** 目录项更名、移动、离线、出现硬链接或被同名文件替换后，用户从选择器或阅读历史重新进入
- **THEN** 系统 SHALL 区分目录项、文件实体和内容版本。可确认同一来源时恢复原进度与选择，无法确认时提示重新定位。已取消请求的迟到结果不得恢复失效条目或覆盖新选择

#### Scenario: 读取服务切换与文件写入
- **WHEN** 文件浏览后端切换、下载根变更或写入结果未能送达
- **THEN** 系统 SHALL 继续使用已登记根、历史根及对应交付方式，不迁移文件或重复发布。每次写入只有一个执行者，结果不明时先核对原操作，不能自动换后端重试

### Requirement: 安装偏好数据后端与数据隔离
系统 SHALL 在启动阶段安装 Freya 偏好数据后端，并注册 Venire 自身；页面与组件 SHALL NOT 各自另建偏好存储。

#### Scenario: 应用启动安装偏好后端
- **WHEN** 统一外壳启动
- **THEN** 系统 SHALL 调用安装偏好后端（registerVenire: true），使各模块经同一后端读写偏好数据

#### Scenario: 偏好数据归属
- **WHEN** 一个模块读写偏好
- **THEN** 偏好 SHALL 经共享后端落盘到 Freya 对应项目目录，且 SHALL NOT 污染其他项目的数据域

#### Scenario: 页面重建和旧版回退
- **WHEN** 用户切换主题、修改阅读偏好或选择器视图后重建页面、冷启动或恢复到旧宿主
- **THEN** 系统 SHALL 从同一项目偏好域恢复最后确认值，按原来源隔离单书与站点设置。保存失败时说明错误并恢复已确认状态，临时预览值不得污染正式偏好
