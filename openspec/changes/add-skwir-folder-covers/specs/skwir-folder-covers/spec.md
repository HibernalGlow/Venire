## ADDED Requirements

### Requirement: 普通目录封面自动发现
系统 SHALL 在 Skwir 网格视图加载可见目录条目的元数据时，为普通目录自动发现代表性封面文件并写入 `keys::PLACE_PICTURES`，复用 Skwir 原生缩略图缓存与解码管线。

#### Scenario: 目录包含显式封面图片
- **WHEN** 普通目录直接包含命名为 `cover.*`、`folder.*`、`poster.*`、`thumb.*` 或 `front.*`（大小写不敏感）的支持图片文件
- **THEN** 系统优先选择该显式封面文件作为目录封面，而不选择其他按名称排在前面的普通图片

#### Scenario: 目录包含普通图片文件
- **WHEN** 普通目录没有显式封面文件，但直接包含一张或多张非隐藏图片文件
- **THEN** 系统按自然排序（数字按数值比较、字母忽略大小写）选择第一张图片作为目录封面

#### Scenario: 目录仅通过子目录包含图片
- **WHEN** 普通目录没有直接子图片，但在受限深度（最多 4 层）与访问预算（最多 8 个目录）内存在包含图片的子目录
- **THEN** 系统按自然排序进入子目录发现首张封面图片，并在遇到符号链接循环时安全跳过而不陷入死循环

#### Scenario: 目录仅包含漫画归档或文档
- **WHEN** 普通目录及其受限子目录内均无图片，但直接包含 `.cbz`、`.cbr`、`.zip`、`.rar`、`.7z`、`.pdf` 或 `.epub` 文件
- **THEN** 系统选择自然排序首个归档或文档文件作为封面候选，交由 Skwir 原生缩略图提供者生成缩略图

#### Scenario: 空目录或不含可预览内容
- **WHEN** 普通目录为空、仅包含非媒体文件，或属于应用包/代码忽略目录（如 `.app`、`.git`、`node_modules`）
- **THEN** 系统不写入 `keys::PLACE_PICTURES`，网格视图保持显示默认文件夹图标

### Requirement: 网格视图目录封面渲染与回退
系统 SHALL 在 Skwir 网格视图中将持有 `keys::PLACE_PICTURES` 的普通目录渲染为带中性边框的封面卡片，同时在缩略图不可用时回退至默认文件夹图标，且不影响虚拟标签位置（`place`）原有拼图样式。

#### Scenario: 目录封面缩略图就绪
- **WHEN** 普通目录具备 `keys::PLACE_PICTURES` 且 `Shell::thumb_of` 返回 `ThumbView::Ready`
- **THEN** 网格视图以中性主题边框与圆角容器展示该封面图，并保留选中高亮、条目角标与标签条

#### Scenario: 目录封面缩略图不可用
- **WHEN** 普通目录具备 `keys::PLACE_PICTURES` 但 `Shell::thumb_of` 返回 `ThumbView::Unavailable`
- **THEN** 网格视图回退渲染该目录的默认文件夹图标，不显示空白占位框

#### Scenario: 标签位置保持原有拼图样式
- **WHEN** 条目为带有标签颜色的虚拟位置（`look.place` 为 `Some((_, Some(color)))`）
- **THEN** 网格视图继续按标签配色渲染原有 `mosaic` 拼图，不受普通目录封面逻辑影响

### Requirement: 远程挂载安全与设置开关
系统 SHALL 提供 `thumbnails.folder_covers` 设置项控制目录封面开关，并严格遵守 Skwir 的远程缩略图策略与车道隔离不变量。

#### Scenario: 关闭目录封面设置
- **WHEN** 用户将 `thumbnails.folder_covers` 设置为 `false`
- **THEN** 封面提供者立即返回且不扫描任何子目录

#### Scenario: 远程挂载禁用缩略图或跨车道符号链接
- **WHEN** 当前目录所在位置不允许加载缩略图（`App::shows_thumbnail_in` 返回 `false`），或符号链接指向不同挂载车道
- **THEN** 系统跳过目录封面扫描，避免在当前列表车道产生阻塞性远程 I/O
