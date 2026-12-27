## ADDED Requirements

### Requirement: TagSpaces 元数据兼容读取与真相源保护
系统 SHALL 将标准 TagSpaces `.ts/` sidecar 与文件名标签作为唯一持久化真相源，兼容读取文件、目录与本地扩展评分字段，且在索引过程中绝不修改或覆写用户原始文件与 sidecar。

#### Scenario: 读取文件 sidecar 与文件名混合标签
- **WHEN** 索引器扫描一个同时带有文件名标签（如 `cover [blue_hair].png`）和 `.ts/cover [blue_hair].png.json`（含 `tags`、`description`、`rating: 4.5`）的物理文件
- **THEN** 系统合并去重两处标签（大小写不敏感），保留原始命名空间前缀（如 `artist:xxx`），将 `rating` 归一化为半星整数 `9`，且不修改原文件或 sidecar 内容

#### Scenario: 读取目录级 tsm.json 元数据
- **WHEN** 索引器扫描一个包含 `.ts/tsm.json` 的目录
- **THEN** 系统将目录自身作为 `is_dir = 1` 条目入库，并索引其 `tags`、`description` 与 `rating`

#### Scenario: 遇到损坏或非法评分的 sidecar
- **WHEN** 某个 `.ts/*.json` 存在语法错误或包含超出 `0.5..=5.0` 范围的 `rating`
- **THEN** 系统记录告警并安全跳过损坏字段或忽略非法 `rating`，不中断整个根目录的扫描流程

### Requirement: 双重水位线增量索引与标准 TSI 互操作导出
系统 SHALL 基于目录自身与 `.ts/` 子目录的双重修改时间水位线执行增量更新，并支持按需导出与 TagSpaces 桌面端及 `tscmd` 兼容的标准 `.ts/tsi.json`。

#### Scenario: 仅修改 sidecar 触发目录增量重扫
- **WHEN** 目录下物理文件列表未变，但用户通过 TagSpaces 或外部脚本修改了 `<dir>/.ts/<file>.<ext>.json` 导致 `.ts` 目录 `mtime` 变化
- **THEN** 增量扫描检测到 `ts_mtime_ns` 变更并重新索引该目录，同时跳过 `dir_mtime_ns` 与 `ts_mtime_ns` 均未变化的其他子目录

#### Scenario: 物理文件删除后清理索引条目
- **WHEN** 曾被索引的物理文件或目录在磁盘上被删除后再次执行增量扫描
- **THEN** 系统从 SQLite `entries` 表移除对应记录，并通过外键级联清理关联的 `entry_tags` 与 `archive_members`

#### Scenario: 导出标准 tsi.json 排除虚拟路径
- **WHEN** 用户执行带 `--emit-tsi` 的扫描（即使同时启用了 `--archives`）
- **THEN** 系统生成的 `<root>/.ts/tsi.json` 仅包含真实物理文件与目录条目，不包含任何 `archive!/member` 虚拟路径，且能被 Skwir `IndexHint` 与 TagSpaces 正常解析

### Requirement: 压缩包只读虚拟路径扩展索引
系统 SHALL 将压缩包内部文件索引作为默认关闭的只读扩展，在不解压到磁盘且不写入 `.ts/` 的前提下建立虚拟路径索引，并按压缩包文件状态增量更新。

#### Scenario: 默认扫描不深入压缩包
- **WHEN** 用户未开启 `--archives`（默认配置）扫描包含 `.zip`/`.cbz` 文件的根目录
- **THEN** 系统仅索引压缩包本体及其 `.ts/<archive>.<ext>.json` 元数据，不打开压缩包内部目录表，也不写入 `archive_members`

#### Scenario: 按需开启压缩包只读索引
- **WHEN** 用户开启 `--archives` 扫描包含未加密 `.zip`/`.cbz` 文件的根目录
- **THEN** 系统直接读取归档中央目录而不解压到磁盘，将内部成员以 `<archive_rel_path>!/<member_rel_path>` 形式写入 `archive_members`，且不为任何包内成员创建 `.ts/` sidecar

#### Scenario: 压缩包未变更时跳过重扫
- **WHEN** 再次执行带 `--archives` 的增量扫描且某压缩包的 `size_bytes` 与 `mtime_ns` 与上次扫描一致
- **THEN** 系统跳过该压缩包的目录表解析，保留现有 `archive_members` 记录

#### Scenario: 压缩包变更或删除时同步成员表
- **WHEN** 已索引压缩包的体积/修改时间变化或该压缩包被删除
- **THEN** 增量扫描重新替换该压缩包的 `archive_members`（变更时）或级联删除全部相关虚拟成员（删除时）

### Requirement: 独立 Rust CLI 索引与检索接口
系统 SHALL 提供零 Node.js 依赖的独立 Rust CLI（`skwir-index`），支持根目录扫描、标签与虚拟路径检索、标签统计以及只读一致性校验。

#### Scenario: CLI 多标签组合检索
- **WHEN** 用户运行 `skwir-index query <root> -q "+artist:foo -wip cover" --json`
- **THEN** CLI 从 SQLite 倒排索引返回同时满足包含 `artist:foo`、不含 `wip` 且路径/文件名/描述匹配 `cover` 的条目列表，且输出为合法 JSON

#### Scenario: CLI 命名空间标签统计
- **WHEN** 用户运行 `skwir-index stats <root> --prefix artist: --top 20`
- **THEN** CLI 返回以 `artist:` 为前缀的前 20 个标签及其精确条目计数（按频次降序）

#### Scenario: CLI 只读一致性校验
- **WHEN** 用户运行 `skwir-index verify <root>`
- **THEN** CLI 报告孤儿 `.ts/*.json`、无法解析的 sidecar 及与磁盘不一致的条目，且不对文件系统执行任何删除或写操作

### Requirement: Skwir 插件注册与执行器事件增量同步
系统 SHALL 通过独立 Skwir 插件（`skwir-plugin-tagspaces-index`）暴露后台索引与查询命令，并监听 Skwir 执行器文件变更事件保持索引同步，同时禁止在 UI 渲染线程执行同步 I/O。

#### Scenario: Skwir 内文件重命名或改标签触发增量同步
- **WHEN** 用户在 Skwir 内重命名文件、移动文件或修改 TagSpaces 标签/评分，触发 `app.executor` 变更事件
- **THEN** `skwir-plugin-tagspaces-index` 在后台调度器线程增量更新受影响路径在 SQLite 中的记录，不阻塞 GPUI 渲染线程

#### Scenario: 通过插件命令执行后台扫描与查询
- **WHEN** 宿主调用 `tsindex.scan`、`tsindex.query` 或 `tsindex.stats` 命令
- **THEN** 插件返回结构化 `Outcome::Value` 结果，并在扫描过程中支持通过 `CancelToken` 安全取消
