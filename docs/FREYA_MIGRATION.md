# Freya macOS 数据切换和回退

本阶段只启用 macOS 的受控切换，不在应用首次启动时冒险移动旧数据。先构建支持
Freya 标记的 Venire、Rossi、Ptilo；切换后不要打开旧版本。Ptilo 还需要版本化的 Room 兼容桥：

```sh
vendor/ptilo/gradlew -p core_jvm/ptilo_bridge installDist
```

[ADR-0019](adr/0019-freya-storage-and-breeze-compatibility.md) 的 Android/iOS 公共目录尚未启用。

1. 退出所有版本的 Rossi、Venire、Ptilo 及 Ptilo 的 daemon、CLI/MCP 和后台下载；切换期间不要打开。
2. `python3 tools/freya/migrate.py rossi` 或 `python3 tools/freya/migrate.py ptilo` 只检查，不写文件。
3. 给通过检查的业务域加 `--apply`。工具自动校验来源和空目标、检查打开文件、备份、验证 SQLite/WAL 副本、再次核对源摘要及打开句柄，最后发布激活标记。没有 `--force`。旧源保留；独立快照在 `~/Library/Application Support/Freya/metadata/backups/`。Rossi 不复制 `files/mt_bench_models`，也不修改上游 Breeze。
4. 启动新版验证两入口使用同一份数据。Ptilo 激活时记住兼容桥的绝对路径，应用不必在仓库目录启动。启用期间保留构建出的兼容桥。Ptilo 仅接受可辨别的单一 Room 库；在该模式下 Venire 经 Kotlin 兼容桥读写 Room。若存在 Rust、Room 或旧 Ptilo 之间的冲突，先对账，不自动合并、不修改引擎写入权。
5. 需要回退时再次退出所有相关进程，对对应域执行 `python3 tools/freya/migrate.py rossi --rollback`（或 `ptilo --rollback`）。该操作恢复旧路径，**不会**把切换后的新增写入反灌到旧库；新数据仍保留在 Freya 原位，备份也保留。回退后再次 `--apply` 会拒绝覆盖该目录，需人工处置或合并。

### Rossi 分叉预演

```sh
python3 tools/freya/rossi_rehearsal.py
```

该命令通过 SQLite 只读连接分别取得一致性快照（包含已提交的 WAL），仅在自动清理的临时目录中按业务键做并集。它按作品的 `source:comicId` 验证下载键，为新增行分配本地 ID，并检查完整性、外键和书架链接。两边同键不同值、非合并表差异和旧路径归类只输出计数及字段名，不输出设置、凭据或作品内容。两份快照分别一致，不代表两个运行中的应用同时冻结在同一时刻。

**预演不是激活。** 同键冲突在临时副本中保留 Venire 值用于核对，并未决定最终权威值；独立版原值不变。工具不复制下载文件、不合并 `settings.db`、不写激活标记。`settings.db` 单独比较只读快照的 schema 与行差异，输出计数，不输出值。`--apply` 仍拒绝分叉；对已确认的单一来源，只在暂存副本里重定向校验通过且随库复制的 `files/downloads` 路径。下载目录缺失、指向 Breeze 或外部位置、存在旧任务/旧下载记录时停止。应用删除下载和写元数据只允许在当前受管下载目录内，不沿历史绝对路径去改 Breeze 或回退备份。

### Rossi 共享同步与切换门禁

启用 Freya 路由后，独立 Rossi 和 Venire Rossi 共用 `data/rossi/sync/` 的设备 ID 和设置块同步元数据。首次初始化可沿用先启动入口的旧设备 ID，后续启动不会覆盖它。手动上传、手动下载和自动同步共用一把本机跨进程锁。旧目录的偏好不改，云端格式和远端目录名也不改；若 Breeze 使用同一 WebDAV/S3 目标，须先确认隔离，不能依靠这把本机锁保护 Breeze 或其他设备的写入。

#### Rossi 双入口临时库验收

在 macOS 上先分别解析 Venire 工作区和相邻 `../rossi` 的 Flutter 依赖，再用与两边
生成绑定 ABI 匹配的 `libwindcore.dylib` 执行：

```sh
tools/freya/verify_rossi_storage.sh /absolute/path/to/windcore-lib-dir
```

脚本不启动已安装的 App，也不读写正式 Freya 目录。它在同一个临时 `HOME` 里依次通过
Venire 所用的 Rossi 源码写进度 17、独立 Rossi 源码读 17 并写 31、再由前者读回 31。
三个进程都通过真实 FRB/SQLite 打开同一个库。它同时检查没有 Breeze 也能读受管下载、
Breeze 文件只读回查、删除受管文件不碰 Breeze、软删除后不再回查 Breeze。仅三阶段全过
才输出 `FREYA_STORAGE_SMOKE_OK`。这不验证打包、UI 前台刷新、并发写入或移动端权限。

云同步协调不等于双入口验收。两份旧 Rossi 数据分叉时仍禁止直接 `--apply`。切换真库前要验证持久文件与下载路径合并、双入口续读和前台刷新，以及下载、清理与备份等写任务不会互踩。不要直接复制两份旧同步元数据或首次启动就对生产云端执行覆盖上传。

异常退出留下 `metadata/maintenance`，或已生成数据目录而未发布标记时，不要手工启动旧版覆盖数据。先核对是否仍有迁移进程、原库、`metadata/backups/` 和目标库；在人工确认前保留全部产物。`lsof` 检查不能替代步骤 1：旧版本不会识别维护标记。

Rossi 首启的旧 Breeze 导入与 Freya 工具都跳过 `files/mt_bench_models`，不再把翻译基准
权重复制进新的应用目录。`docs/mt-bench/mt_bench.py` 默认读取 Breeze 的旧位置；没有该目录
时可用 `MT_MODELS` 指向外部只保留一份的权重目录。真实翻译服务加载的 GGUF 由该服务自己的
启动配置决定；基准脚本和迁移排除规则不能证明正在运行的服务已切换模型。

本阶段不自动删除重复模型、旧目录或备份，也不迁移系统钥匙串或各外壳独有偏好。

备份包含 `.freya-manifest.json`（全部原始来源、布局和逐文件 SHA-256），`metadata/<业务域>.cutover`
回执指向这次切换的独立备份。切换前至少需要三倍源文件大小的可用空间。回退先核验备份和
每个原始目录，任何一份缺失、变化，或出现新来源时都保留激活状态，不擅自回到空库或旧分叉。
若旧版切换没有回执，需人工核对，工具不会猜测应使用哪份备份。
