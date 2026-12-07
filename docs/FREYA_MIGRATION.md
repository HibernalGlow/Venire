# Freya 统一 `.freya/` 数据目录、自动迁移与回退指南

依据 [ADR-0023](./adr/0023-freya-dotdir-project-isolated-storage.md)（修订 [ADR-0019](./adr/0019-freya-storage-and-breeze-compatibility.md)），Freya 现统一采用隐藏 dot-directory `.freya/` 并按 `projects/<domain>/` 物理隔离各子项目数据。

## 1. 标准目录布局

```text
.freya/
├── manifest.json            # 唯一根身份与解耦版本声明（data_layout_version=1）
├── .nomedia
├── system/
│   ├── migrations/          # 迁移回执（<domain>-<token>.json）与自动备份清单
│   ├── locks/               # 跨进程锁与维护屏障（maintenance）
│   └── registry/            # 兼容桥路径登记（如 ptilo.bridge）
├── shared/
│   ├── models/              # 全局共享模型（如 manga_ocr）
│   ├── metadata/
│   ├── dictionaries/
│   └── resources/
├── projects/
│   ├── rossi/               # 独立 Rossi 与 Venire 内嵌 Rossi 共用
│   │   ├── database/        # breeze_db.sqlite3 (user_version=5) + settings.db
│   │   ├── library/
│   │   ├── downloads/
│   │   ├── plugins/
│   │   ├── models/          # super_resolution（CoreML / QNN / ONNX）
│   │   ├── cache/
│   │   └── config/          # prefs.json, secrets.json, zephyr/, sync/
│   ├── ptilo/               # 独立 Ptilo 与 Venire 内嵌 Ptilo 共用
│   │   ├── database/        # ptilo_rust.db + ptilo_room.db (Room v14)
│   │   ├── library/
│   │   ├── downloads/
│   │   ├── plugins/
│   │   ├── models/
│   │   ├── cache/
│   │   └── config/
│   └── venire/              # Venire 宿主自身状态（与 rossi/ptilo 平级）
│       ├── database/
│       ├── workspace/
│       └── config/
├── cache/
└── logs/
```

各平台根路径：

| 平台 | 根路径 |
| --- | --- |
| Windows | `%USERPROFILE%\.freya\`（创建时自动加隐藏属性） |
| macOS | `~/.freya/` |
| Linux | `~/.freya/` |
| Android | `<externalStorageRoot>/.freya/`（默认 `/storage/emulated/0/.freya/`） |
| iOS | App Group 容器 `group.com.hibernalglow.freya` 下的 `.freya/` |

## 2. 数据库版本触发检测与自动迁移

核心检测与迁移引擎位于 Rust 单一真源 `core/freya_core/`：

- **Rossi**：数据库 `PRAGMA user_version` 升级至 **`5`**（并在 `app_meta` 写入 `freya.layout_version=1`、`freya.data_version=2`、`freya.schema_version=5`、`freya.storage_mode`）。应用启动时在打开设置库与业务库之前自动调用 `freya_prepare_rossi_json`，按顺序探测：
  1. 已激活的 `.freya/projects/rossi/`（必要时原地将 v4 补升至 v5）；
  2. ADR-0019 v1 目录（如 macOS `~/Library/Application Support/Freya/data/rossi/`）；
  3. 当前应用私有数据目录（含 Android `app_flutter/breeze_db.sqlite3` 与 `files/freya/{prefs,secrets}.json`）；
  4. 桌面端已知旧版目录（`com.hibernalglow.rossi`、`com.hibernalglow.venire`）。
- **Ptilo**：严格保留 Room v14 契约（**不改动 `PRAGMA user_version = 14`**），改由 `ptilo_rust.db` 的 `freya_storage_meta` 表与 `manifest.json` 中 `projects.ptilo.data_version = 2` 触发检测与迁入 `.freya/projects/ptilo/`。
- **非破坏性与只读保留**：所有 SQLite 迁移均通过 `?mode=ro` + SQLite Backup API 复制到 `.freya/system/migrations/.stage-*`，做 `integrity_check` 与 `foreign_key_check` 后才原子发布。旧目录与旧数据库文件原样保留不删；Breeze `com.zephyr.breeze/files/downloads/` 仍维持只读原地引用；`files/mt_bench_models` 继续不随库复制。
- **分叉保护**：桌面端若同时存在两份不相同的旧 Rossi 库，启动会返回 `divergent_legacy_sources` 并停止自动迁移，请先执行 `python3 tools/freya/rossi_rehearsal.py` 对账。

## 3. Android 权限与存储兼容说明

- Android 共享 `/storage/emulated/0/.freya/` 依赖「所有文件访问」权限（`MANAGE_EXTERNAL_STORAGE`，API ≤ 29 使用存储读写权限）。
- 若尚未授权，应用不会阻塞或报错，会暂以私有存储正常运行并在**设置 → 存储 → Freya 共享存储**提示一键授权；授权返回后再次检测并自动将私有数据迁入 `/storage/emulated/0/.freya/`，之后重启应用即可与另一入口（独立 Rossi / Venire / 独立 Ptilo）直接共享同一套物理数据。
- 若手机 FUSE 文件系统对 `.freya/` 不支持 SQLite `WAL`，`core/freya_core` 探针与数据库打开层会自动回退至 `PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;`。

## 4. 离线命令行工具与手工回退（桌面端）

如需在桌面端预先演练、离线切换或回退，请先退出所有版本的 Rossi、Venire、Ptilo（含 daemon/CLI/MCP）：

```sh
# 1. 只读预演 Rossi 分叉情况
python3 tools/freya/rossi_rehearsal.py

# 2. 检查候选与离线迁入 ~/.freya/（不加 --apply 仅检查）
python3 tools/freya/migrate.py rossi
python3 tools/freya/migrate.py rossi --apply

# Ptilo 若走 Room 兼容桥，先构建版本化桥
vendor/ptilo/gradlew -p core_jvm/ptilo_bridge installDist
python3 tools/freya/migrate.py ptilo --apply

# 3. 回退（停用 manifest.json 中对应项目的 active 状态，保留旧源与已迁移副本）
python3 tools/freya/migrate.py rossi --rollback
python3 tools/freya/migrate.py ptilo --rollback
```

### Rossi 双入口临时库冒烟验证

```sh
tools/freya/verify_rossi_storage.sh /absolute/path/to/windcore-lib-dir
```

脚本仅在临时 `HOME` 下生成 `~/.freya/manifest.json` 与 `~/.freya/projects/rossi/`，依次由 Venire Rossi 源码和独立 Rossi 源码通过真实 FRB/SQLite 读写校验（输出 `FREYA_STORAGE_SMOKE_OK`）。
