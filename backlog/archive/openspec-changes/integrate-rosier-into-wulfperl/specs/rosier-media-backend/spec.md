# Spec Delta

## Purpose

为 Rossi/Wulfperl 提供统一的 ROSIER 媒体后端契约，使目录索引、媒体读取、缩略图和预加载能够由 Rossi 文件管理器驱动，并可被桌面与移动端宿主复用。

## ADDED Requirements

### Requirement: ROSIER media backend SHALL be driven by Rossi file sources
后端 MUST 只处理 Rossi 文件管理器传入的路径或平台文件句柄，并返回稳定的媒体条目、归档成员和阅读页描述。后端不得创建独立文件操作真源。

#### Scenario: Index a selected folder
- **GIVEN** Rossi 文件管理器提供一个已授权目录
- **WHEN** 宿主请求索引该目录
- **THEN** 后端返回按请求上下文排序的媒体条目，并保留可用于后续读取的稳定 source identity

#### Scenario: File operation remains owned by Rossi
- **GIVEN** 用户在文件管理器中重命名或移动已索引文件
- **WHEN** 文件操作完成
- **THEN** 后端使旧条目失效或刷新为新 identity，且不自行执行第二次文件操作

### Requirement: ROSIER media backend SHALL expose cancellable asynchronous loading
后端 MUST 以异步请求提供媒体识别、缩略图、归档页和预加载结果，并支持在目录切换、阅读器关闭或宿主生命周期暂停时取消未完成请求。

#### Scenario: Cancel a stale folder request
- **GIVEN** 一个目录索引请求正在运行
- **WHEN** 用户切换到另一个目录并取消旧请求
- **THEN** 旧请求不得继续向 UI 发送新结果，且资源得到释放

#### Scenario: Foreground page preloading
- **GIVEN** 阅读器已确定当前页和相邻页
- **WHEN** 宿主提交预加载请求
- **THEN** 后端优先返回当前页需要的资源，并在取消或内存压力时释放低优先级预加载

### Requirement: ROSIER media backend SHALL preserve cache and error semantics across hosts
缓存键 MUST 包含 source identity、成员或页 identity、解码参数和后端版本信息。错误 MUST 区分权限、文件不存在、格式不支持、归档损坏、取消和资源不足，以便 Rossi/NSH 显示一致状态。

#### Scenario: Cache hit after reopening a source
- **GIVEN** 同一 source identity 和解码参数的缩略图仍在缓存中
- **WHEN** 宿主再次请求该缩略图
- **THEN** 后端返回缓存结果而不重复执行完整解码

#### Scenario: Unsupported or damaged media
- **GIVEN** 文件格式不支持或归档成员无法读取
- **WHEN** 后端处理该 source
- **THEN** 返回可分类错误，保留 source identity，并允许 UI 跳过该条目继续处理其他条目

