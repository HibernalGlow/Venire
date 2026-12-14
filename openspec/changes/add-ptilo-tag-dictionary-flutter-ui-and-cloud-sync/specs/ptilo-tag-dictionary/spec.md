## ADDED Requirements

### Requirement: 词典 CLI 导入格式解耦、预设源与大库流式构建
系统 SHALL 使用独立的 `--input-format`（`inputFormat`）参数指定词典导入格式，避免与 CLI 全局 `--format human|json|ndjson` 冲突；Core SHALL 提供 `dictionary.presets` 内置预设清单，采用流式分块落盘、多候选链接容错下载与暂存库预编译批处理导入大规模上游词典，并将 Danbooru 等数值型标签分类标准化为语义分类名。

#### Scenario: 全局 JSON 输出模式与预设同步兼容
- **WHEN** 用户执行 `ptilo --format json dictionary sync --preset ffdkj_pixiv` 或使用 `--input-format ffdkj_danbooru_sqlite` 导入本地文件
- **THEN** 系统 SHALL 不把全局输出格式 `json`/`human` 误传为词典格式，成功下载校验并导入上游词库，返回结构化同步报告与行数统计

#### Scenario: Danbooru 数值分类映射与高吞吐构建
- **WHEN** 导入包含 `category INTEGER`（如 `0`、`1`、`3`、`4`、`5`）的 Danbooru 上游词库
- **THEN** 系统 SHALL 将其映射为 `general`、`artist`、`copyright`、`character`、`meta`，并通过完整性与外键校验后原子切换活跃版本

### Requirement: Flutter 多站点标签词典设置与词卡覆盖双主题界面
系统 SHALL 在 `vendor/ptilo/flutter` 中提供复用 `venire_design_system`、同时适配 Material 3 Expressive 与 EnergyUI 双主题的标签词典管理界面，并在作品详情与标签菜单提供 5 概念词卡、第 3 层覆盖锁定编辑与可选在线补充触发入口；所有可见文本 SHALL 经 slang（`zh_CN`/`en_US`）管理，且不阻塞默认离线渲染。

#### Scenario: 双主题设置面板管理预设、覆盖、别名与 Pawchive 观察标签
- **WHEN** 用户在 Expressive 或 EnergyUI 主题下打开翻译与词典设置页，触发预设同步/版本回滚、编辑 `user_tag_overrides` / `user_tag_aliases` 或按服务查看 Pawchive 观察标签
- **THEN** 界面 SHALL 通过类型化 `ptilo_bridge` 接口调用 Rust Core，正确适配当前主题Surface/光效令牌且无视觉溢出或硬编码中文

#### Scenario: 详情标签菜单打开五概念释义卡并锁定人工译名
- **WHEN** 用户在作品详情点击或长按标签菜单的“查看中文含义 / 百科解释”并保存锁定态人工覆盖译名
- **THEN** 词卡 SHALL 分栏展示 `raw_tag`、`canonical_tag`、正式展示译名、检索别名与百科释义，保存后立即刷新详情展示译名而不改动 `raw_tag`

#### Scenario: 详情翻译设置展示离线词典状态并可进入词典管理
- **WHEN** 用户在作品详情打开“详情翻译设置”弹窗
- **THEN** 弹窗 SHALL 展示标签词典入口与已导入站点/词条统计，并允许直接打开完整的标签词典管理面板（预设同步、版本回滚、覆盖与别名编辑），所有文案沿用 `zh_CN`/`en_US` 词条


#### Scenario: 标签分类徽标区分作品、角色与载体类型
- **WHEN** 使用者查看词典词卡或详情页标签 chip，且 Core 返回的 `ResolvedTagCard.categories` 含分类 token
- **THEN** Core SHALL 将上游分类归一化为稳定 token（Pixiv 的 `Character,Manga,Anime` 等多标签、Danbooru 的 `general|artist|copyright|character|meta` 均映射到同一词表，包含 `character`/`person`/`copyright`/`anime`/`manga`/`novel`/`game`/`doujin`/`figure`/`original`/`artist`/`design`/`art`/`music`/`event`/`quote`/`meta`/`general`），并保留原始 `category` 文本
- **THEN** 词卡 SHALL 展示全部本地化分类标签，详情页标签 chip SHALL 以图标显示最高优先级分类，未收录或未分类时 SHALL 不显示分类徽标，且不新增网络请求

#### Scenario: 详情标签显示译名来源徽标
- **WHEN** 详情页标签 chip 的译名来自离线词典、站点官方译名或兜底翻译引擎（网页/云端/本地模型/系统翻译）
- **THEN** chip SHALL 显示对应来源图标，悬停/无障碍语义 SHALL 说明具体来源（词典来源细分或实际引擎），原文无译名时 SHALL 不显示徽标，且引擎徽标 SHALL 反映实际成功回退的 provider 而非仅用户首选
