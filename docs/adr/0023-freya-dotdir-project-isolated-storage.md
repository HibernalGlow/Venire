# ADR-0023：Freya 统一 `.freya/` 隐藏数据根、子项目隔离架构与版本触发自动迁移

- **状态**：已采纳（2026-12-07；修订 [ADR-0019](./0019-freya-storage-and-breeze-compatibility.md) 目录布局与跨平台根目录契约）
- **日期**：2026-12-07
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0019](./0019-freya-storage-and-breeze-compatibility.md)、[ADR-0020](./0020-ptilo-native-source-and-rust-download-transport.md)、[ADR-0021](./0021-retire-standalone-app-shells.md)

## 决策背景

1. [ADR-0019](./0019-freya-storage-and-breeze-compatibility.md) 确立了「Freya 是独立于 Venire、Rossi、Ptilo 的唯一权威用户数据空间，独立版与内嵌版共享物理数据而非同步副本」的根本原则，但当时目录布局按平台分散在 `~/Library/Application Support/Freya/`、`%LOCALAPPDATA%\Freya\`、`$XDG_DATA_HOME/freya/` 等各自系统目录下，且把子项目直接平铺在 `data/` 之下，不利于长远扩展，也未解决 Android 双入口共享数据库、配置与密钥的路径一致性问题。
2. 跨端共享隐藏根目录应采用统一可预测的 dot-directory 形态（`.freya/`），以根级 `manifest.json` 作为唯一布局与版本身份，并且**先按子项目（`projects/<domain>/`）划分，再按数据类型划分**，将系统级协调目录（`system/`）与跨项目共享资产（`shared/`）独立置顶。
3. **关键边界**：Venire 是统一外壳宿主，**不是** Rossi 或 Ptilo 的数据父级。严禁出现 `projects/venire/rossi/` 或 `projects/venire/ptilo/` 等嵌套归属；`venire`、`rossi`、`ptilo` 及未来 `fushi` 等在 `projects/` 下保持平级。
4. 现有用户设备与桌面端已存有旧版私有目录或 ADR-0019 v1 目录（如 `~/Library/Application Support/Freya/`、独立 App 私有目录），必须由数据库版本与布局版本检查在启动期主动检测并安全、原子、只读保留原件地完成迁移，而非要求人工命令行介入。

## 核心决策

### 1. 权威目录树（`.freya/`）

统一布局如下（逻辑名称 **Freya**，默认目录名 **`.freya`**，根目录身份 **`manifest.json`**）：

```text
.freya/
├── manifest.json
├── .nomedia
│
├── system/
│   ├── migrations/
│   ├── locks/
│   └── registry/
│
├── shared/
│   ├── models/
│   ├── metadata/
│   ├── dictionaries/
│   ├── resources/
│   └── downloads/
│       └── pixiv/<作品 ID>/     # Ptilo 与 Rossi 共用的逐页原图
│
├── projects/
│   ├── rossi/
│   │   ├── database/
│   │   ├── library/
│   │   ├── downloads/
│   │   ├── plugins/
│   │   ├── models/
│   │   ├── cache/
│   │   └── config/
│   │
│   ├── ptilo/
│   │   ├── database/
│   │   ├── library/
│   │   ├── downloads/
│   │   ├── plugins/
│   │   ├── models/
│   │   ├── cache/
│   │   └── config/
│   │
│   └── venire/
│       ├── database/
│       ├── workspace/
│       └── config/
│
├── cache/
└── logs/
```

- **路径语义边界**：
  - `projects/<name>/` 为对应子项目独立版与 Venire 内嵌版共用的唯一权威落盘目录。新业务（如 `fushi`）按需在 `projects/<name>/` 下建目录，不必强求每个子项目都自带数据库。
  - `system/locks/` 存放跨进程迁移锁与维护屏障（`maintenance`）；`system/migrations/` 存放迁移回执与备份清单；`system/registry/` 存放兼容桥路径登记（如 `ptilo.bridge`）。
  - `shared/` 存放真正跨项目共享的全局资产；`logs/<project>/` 与顶层 `cache/` 用于跨端统一日志和顶层可重建缓存。
  - 静态原图、Pixiv Ugoira 动图（`gif`/`webp`/`zip`/`mp4`）与通用视频（`mp4`/`webm`/`mov`/`mkv`）统一由纯 Rust 核心 `core/freya_download_core` 与共享 Flutter 包 `flutter/packages/venire_shared_download` 管理。Ptilo 继续完全遵守用户的自定义下载根目录、分类子目录（画师/AI/R-18/日期/模板）、文件命名模板、覆盖策略与 EXIF 标签写入，并将已落盘路径原子登记到 `shared/metadata/downloads/<source>/<work_id>.json`（同时向后兼容 `shared/metadata/pixiv_downloads/<作品 ID>.json`）；无自定义分类规则的队列下载落盘于 `shared/downloads/<source>/<work_id>/`。两边按「通用共享索引优先，其次 `shared/downloads/<source>/<work_id>/`」双向互认复用，合集章节 ID 不参与路径；暂停、取消或删除队列不清除其他应用可见的已发布页，显式选择的导出目录不覆盖共享索引。
  - `.nomedia` 在创建根目录时自动写入，防止 Android 媒体库扫描隐藏数据目录。

### 2. 三层模型归属划分

禁止把所有模型统一塞入 `shared/models/`，必须严格区分以下三类归属，避免不同子项目误加载不兼容权重：

| 归属 | 示例 | 规范路径 |
| --- | --- | --- |
| 全局共享 | OCR（`manga_ocr`）、通用离线翻译模型 | `.freya/shared/models/` |
| Rossi 专属 | 漫画超分与降噪模型（`super_resolution`：CoreML / QNN / ONNX / NCNN） | `.freya/projects/rossi/models/` |
| Ptilo 专属 | Ptilo 专属图像处理或本地模型 | `.freya/projects/ptilo/models/` |

> 说明：沿用 [ADR-0019](./0019-freya-storage-and-breeze-compatibility.md) 对上游 Breeze `files/mt_bench_models` 的约定——该基准目录不进默认自动复制清单。

### 3. 各平台根目录与适配约束

| 平台 | Freya 根目录 | 接线与权限约束 |
| --- | --- | --- |
| Windows | `%USERPROFILE%\.freya\` | 通过 `USERPROFILE` 绝对路径解析；创建 `.freya` 时设置 `FILE_ATTRIBUTE_HIDDEN`（`SetFileAttributesW`）。 |
| macOS | `~/.freya/` | 通过 `HOME` 解析；`~/Library/Application Support/Freya/` 降级为自动识别的 v1 迁移来源。 |
| Linux | `~/.freya/` | 通过 `HOME` 解析；`$XDG_DATA_HOME/freya/` 或 `~/.local/share/freya/` 作为旧版迁移来源。 |
| Android | `/storage/emulated/0/.freya/`（由系统 `Environment.getExternalStorageDirectory()` 解析） | 由独立 Rossi、独立 Ptilo 与 Venire 直接物理共读共写；依赖 `MANAGE_EXTERNAL_STORAGE`（API 30+）/ `WRITE_EXTERNAL_STORAGE`（API ≤ 29）。启动期运行 SQLite probe，若外部存储 FUSE 不支持 WAL 则自动回退为 `PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;`。权限未授时安全降级到应用私有存储并在界面引导授权，绝不阻塞启动或私自新建冲突库。 |
| iOS | App Group 容器内 `<AppGroupContainer>/.freya/` | 使用共享 App Group `group.com.hibernalglow.freya`（`FileManager.default.containerURL(forSecurityApplicationGroupIdentifier:)`），不假设 Documents 或自定义路径的普通 POSIX 直写语义。 |

### 4. 解耦版本管理（`manifest.json`）

`.freya/manifest.json` 作为根目录唯一身份与版本真源，将整个 Freya 的目录协议版本与各子项目数据库结构、数据组织版本彻底解耦：

```json
{
  "product": "Freya",
  "data_layout_version": 1,
  "projects": {
    "rossi": {
      "schema_version": 5,
      "data_version": 2,
      "status": "active",
      "mode": "rossi-v2"
    },
    "ptilo": {
      "schema_version": 14,
      "data_version": 2,
      "status": "active",
      "mode": "rust-v1"
    },
    "venire": {
      "schema_version": 1,
      "data_version": 1,
      "status": "active",
      "mode": "venire-v1"
    }
  }
}
```

- `data_layout_version`：整个 `.freya/` 根布局与存储协议版本（当前为 `1`）。遇到更高 `data_layout_version` 时 fail-closed 报错拒绝覆盖。
- `projects.<name>.data_version`：单个子项目的数据目录组织与文件契约版本。
- `projects.<name>.schema_version`：单个子项目的数据库 schema 版本。Rossi 升级数据库不需要强制 Ptilo 同步升版。

### 5. 数据库版本触发检测与非破坏性迁移

1. **Rossi 升级触发（SQLite `user_version` 4 → 5）**：
   - `breeze_db.sqlite3` 的 `PRAGMA user_version` 从 `4` 升至 `5`，并在 `app_meta` 写入 `freya.layout_version=1`、`freya.project=rossi`、`freya.data_version=2`、`freya.schema_version=5`、`freya.storage_mode`、`freya.root` 与 `freya.migrated_from`。
2. **Ptilo 升级触发（保持 Room v14 + `freya_storage_meta` + `data_version` 2）**：
   - 严格遵守 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md) 约束：**不修改 `PRAGMA user_version = 14`**（保证 Room 3.0.3 原地兼容），改在 `ptilo_rust.db` 增加 `freya_storage_meta` 表并结合 `manifest.json` 中 `projects.ptilo.data_version = 2` 触发检测与迁移。
3. **自动安全迁移规约**：
   - 仅当目标 `.freya/projects/<domain>/` 尚未激活时，按优先级探测唯一权威来源（ADR-0019 v1 目录 → 当前应用私有目录 → 桌面多应用候选目录）。
   - 若桌面检测到多个相互分叉（库内容不同）的旧来源，**拒绝自动选边**，返回 `divergent_legacy_sources` 提示人工处理。
   - SQLite 使用只读在线备份（`?mode=ro` + SQLite Backup API）拷贝到 `.freya/system/migrations/.stage-*` 暂存目录并执行 `PRAGMA integrity_check` 与 `PRAGMA foreign_key_check`；大文件下载校验 SHA-256，仅对归属旧受管下载目录的 `UnifiedComicDownload.storageRoot` 重定向到 `.freya/projects/rossi/downloads/...`，[ADR-0019](./0019-freya-storage-and-breeze-compatibility.md) 规定的 Breeze 只读下载引用路径保持原样不动。
   - 原子发布目录与 `manifest.json`；**原始旧目录及旧数据库文件一律保留不动、不删除**，同时保留 `system/migrations/` 回执供审计与回退。

### 6. Rust 单一真源（`core/freya_core`）

遵循 [ADR-0002](./0002-core-flutter-separation-and-rust-first.md) 框架无关 Rust-First 红线：根路径解析、目录布局映射、`manifest.json` 原子读写、运行时存储能力探针与版本触发迁移逻辑全部收敛至纯 Rust crate `core/freya_core/`。Dart（Flutter FRB）、Kotlin（Android / Desktop JVM）、Swift（iOS App Group）与 Python 运维脚本均只作薄适配与调用方，禁止维护第二套平行路径计算或迁移实现。

## 保留继承的 ADR-0019 条款

- Breeze 原目录只读共读、`UnifiedComicDownload` 只读引用、不复制 `files/mt_bench_models` 的边界继续有效；
- Ptilo 的 `room-v1` / `rust-v1` / `dual-v1` 单写入权与 Room v14 兼容契约继续有效。
