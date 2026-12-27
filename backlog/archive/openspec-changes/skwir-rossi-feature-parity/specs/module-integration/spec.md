## ADDED Requirements

### Requirement: 嵌入文件管理器补齐 Rossi 工作区与阅读器联动能力
系统 SHALL 在内嵌 Skwir 文件管理器中提供与原版 Rossi 文件管理卡片一致的工作区跨卡片联动、收藏、媒体直开、文件夹新页签与阅读器上下本导航能力。

#### Scenario: 从收藏或历史卡片在文件管理新页签打开
- **WHEN** 用户在收藏或历史卡片右键选择「在文件管理新页签打开」，且当前活动文件管理界面为内嵌 Skwir
- **THEN** 系统通过 `FileManagerTabBridge` 向内嵌 Skwir 发送 `openTab` 命令；若目标为目录则在新页签打开该目录，若为文件则在新页签打开其父目录并自动定位选中该文件

#### Scenario: 在内嵌 Skwir 中切换 Rossi 本地收藏
- **WHEN** 用户在内嵌 Skwir 右键单个本地条目（目录、归档或媒体文件）并选择「加入 / 取消 Rossi 收藏」
- **THEN** 系统将该条目的路径、名称与目录标记回传至 `FileManagerSurface`，调用 `toggleLocalEntryFavorite` 切换收藏状态并展示成功提示

#### Scenario: 直接在 Rossi 阅读器打开视频或别名图片
- **WHEN** 用户在内嵌 Skwir 中激活任意 `wulfperl` 支持的视频文件（含 `.nov` 等 15 种扩展名）或别名图片（`.apng`、`.wbp`），或在虚拟 `archive:` 浏览中激活视频条目
- **THEN** 系统将对应来源（单视频为文件本身、散图为父目录加页名提示、归档内视频为归档路径加内部条目名）交由 Rossi 阅读器打开，而不是交由系统外部默认程序

#### Scenario: 启用默认在新页签打开文件夹
- **WHEN** 用户在 Rossi 设置中开启「默认在新页签打开文件夹」（`openFolderInNewTab`），并在内嵌 Skwir 中激活非穿透目录或执行「强制进入目录」
- **THEN** 内嵌 Skwir 在新标签页中打开该目录，而不是覆盖当前标签页

#### Scenario: 阅读器接收上下本导航上下文
- **WHEN** 用户从内嵌 Skwir 打开漫画目录、穿透目录链、归档或视频进入 Rossi 阅读器
- **THEN** 内嵌 Skwir 随 `open` 事件附带包含当前目录有序列表、穿透帧链、隐藏项开关与穿透开关的 `bookNavigationJson`，并由 `openFileManagerReader` 传入阅读器以支持正确的上一本 / 下一本切换
