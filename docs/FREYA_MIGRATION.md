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

异常退出留下 `metadata/maintenance`，或已生成数据目录而未发布标记时，不要手工启动旧版覆盖数据。先核对是否仍有迁移进程、原库、`metadata/backups/` 和目标库；在人工确认前保留全部产物。`lsof` 检查不能替代步骤 1：旧版本不会识别维护标记。

本阶段不自动删除重复模型、旧目录或备份，也不迁移系统钥匙串或各外壳独有偏好。

备份包含 `.freya-manifest.json`（来源、布局和逐文件 SHA-256）。自动切换在申请三倍
源文件大小的可用空间后再开始；恢复时可以用该清单核对未改动的备份。
