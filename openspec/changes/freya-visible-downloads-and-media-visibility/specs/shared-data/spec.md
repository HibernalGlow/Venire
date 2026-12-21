# shared-data Delta Specification

## ADDED Requirements

### Requirement: 双域存储分离与平台可见下载根目录
系统 SHALL 将应用内部数据域（`.freya/`）与用户下载域（不带前导点号的可见目录 `Freya/`）物理分离；下载媒体默认直写可见目录而不维护强制双份副本。

#### Scenario: 桌面端解析默认可见下载根目录
- **WHEN** 系统在 macOS、Windows 或 Linux 上解析默认下载根目录且未配置自定义覆盖路径
- **THEN** 系统 SHALL 返回系统下载目录下的可见 `Freya/` 目录（macOS/Linux 为 `$HOME/Downloads/Freya`，Windows 为 `%USERPROFILE%\Downloads\Freya`），且默认 SHALL NOT 在该目录创建 `.nomedia`

#### Scenario: Android 端按 MediaStore 集合或统一目录路由下载路径
- **WHEN** 系统在 Android 10+ 零旧存储权限模式下解析默认下载相对路径
- **THEN** 默认模式下图片与动画 SHALL 路由至 `Pictures/Freya/<app>`，视频 SHALL 路由至 `Movies/Freya/<app>`，小说/归档/其他非媒体文件 SHALL 路由至 `Download/Freya/<app>`；当用户开启统一目录模式时，全部类型 SHALL 路由至 `Download/Freya/<app>`

#### Scenario: Android 自定义目录使用 SAF 持久化授权
- **WHEN** 用户在 Android 上选择自定义下载目录
- **THEN** 注册表 SHALL 记录 `android_saf_tree` 根目录类型及其持久化 `tree_uri`，并通过应用私有暂存区完成后原子写入目标目录

### Requirement: 下载根目录注册表与跨根目录历史资产解析
系统 SHALL 在 `.freya/shared/metadata/download_roots.json` 持久化全部历史下载根目录，并向后兼容地扩展 `SharedAssetEntry` 以支持按 `(root_id, relative_path)` 及 `content_uri` 解析资产，确保切换下载目录后历史已下载作品不丢失。

#### Scenario: 切换活动下载根目录保留历史目录记录
- **WHEN** 用户注册并切换到新的下载根目录
- **THEN** 注册表 SHALL 仅将新根目录标记为 `is_active = true`，保留全部历史根目录的 `root_id`、`kind`、`location`/`tree_uri`、`permission_ok` 与 `last_seen_at_ms` 信息

#### Scenario: 跨根目录与旧绝对路径兼容解析
- **WHEN** 系统查询某作品的已下载资产
- **THEN** 系统 SHALL 优先通过 `(root_id, relative_path)` 结合注册表解析磁盘路径，并兼容仅含绝对 `path` 的存量 `version = 1` 索引条目与含 `content_uri` 的 Android 条目

### Requirement: 下载交付模式切换与可续传一键迁移
系统 SHALL 支持“直写可见目录（默认）”与“私有库 + 可选单向发布”两种交付模式（明确禁止双向同步及相册删除反向传播），并提供支持 dry-run 预览与断点续传的一键迁移引擎。

#### Scenario: 迁移前生成精确 dry-run 预览
- **WHEN** 用户发起从旧 `.freya/shared/downloads/` 或任一历史根目录向目标根目录的迁移规划
- **THEN** 迁移引擎 SHALL 统计待迁移文件数、总字节数、缺失文件数与目标冲突数，且在 dry-run 阶段 SHALL NOT 修改任何磁盘文件或索引

#### Scenario: 原子拷贝校验、索引重写与中断续传
- **WHEN** 用户执行一键迁移
- **THEN** 迁移引擎 SHALL 逐文件原子拷贝并校验目标文件字节数一致后再原子重写作品索引的 `path`、`root_id` 与 `relative_path`；仅当用户启用清理且拷贝与索引均成功后才删除源文件，并持久化 checkpoint 以便中断后幂等续传

### Requirement: Android `.nomedia` 媒体可见性统一管理
系统 SHALL 统一巡检并管理 Freya 内部数据目录与已注册下载根目录的 `.nomedia` 状态，保护内部资源不被系统相册误扫，同时允许用户按需控制下载目录可见性并在变更时触发媒体库刷新信号。

#### Scenario: 内部数据目录默认受保护锁定
- **WHEN** 系统巡检 `.freya/`、`fonts/`、`models/`、`dictionaries/`、`cache/` 等内部目录或用户尝试取消其 `.nomedia`
- **THEN** 这些目录 SHALL 标记为受保护锁定状态，常规取消隐藏操作 SHALL 被拒绝以防系统相册误扫内部资源

#### Scenario: 切换下载目录 `.nomedia` 并返回重扫信号
- **WHEN** 用户对任一已注册下载根目录开启或关闭 `.nomedia` 隐藏
- **THEN** 系统 SHALL 原子创建或移除该目录下的 `.nomedia` 文件、持久化策略，并在状态实际变更时返回 `needs_media_rescan = true` 供 Android `MediaScannerConnection` 立即刷新系统相册
