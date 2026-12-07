# ADR-0019：Freya 公共数据根与 Breeze 只读兼容

- **状态**：已被 [ADR-0023](./0023-freya-dotdir-project-isolated-storage.md) 修订（目录布局与跨平台根目录统一迁至 `.freya/` + `projects/` 隔离；本文件中关于 Breeze 只读兼容、单写入权与不自动合并分叉库的边界条款继续有效）
- **日期**：2026-12-06
- **关联决策**：[ADR-0003：上游与子模块](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0018：Ptilo 原地接管](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0023：`.freya/` 隐藏数据根与子项目隔离](./0023-freya-dotdir-project-isolated-storage.md)

## 决策

Freya 是独立的用户级数据空间，不归 Venire、Rossi、Ptilo 或个人 ID 所有。同一设备、同一系统用户或移动端用户资料下只有一个 Freya 持久数据根。同一业务域只有一份权威数据；独立版和内嵌版是两个入口，不是两个需要同步的副本。任一入口单独安装也能使用，不要求安装 Venire 或单独的数据宿主。

```text
Freya/
├── models/
│   └── murasaki/
├── data/
│   ├── rossi/
│   └── ptilo/
├── assets/
├── cache/
└── metadata/
```

- 两种 Rossi 入口共用 `data/rossi/`；两种 Ptilo 入口共用 `data/ptilo/`。共享目录不等于合并业务模型，也不改变 ADR-0018 的接管顺序与单写入权。
- `models/` 放 Freya 自己管理的权重，`assets/` 放通用静态资源，`cache/` 只放可重建数据，`metadata/` 记录布局版本、迁移来源和模型选择。模型以版本、实际文件及摘要识别，不仅凭文件名去重。
- 平台适配层一次解析根，交给运行时；业务只依赖相对路径和存储契约，不按 Bundle ID / `applicationId` 另选持久目录。共享根不可访问时明确报告，不静默创建 App 私库。系统安全存储、平台权限凭据和外壳专属设置不属于业务共享库。

## Breeze 与 Freya 的边界

- **Breeze 原目录保留。** Rossi 单独解析 Breeze 上游目录，读取明确允许共享的上游资源，例如已安装并且摘要匹配的模型或静态资产。独立版与内嵌版共用这一解析规则，不各自复制 `files/`，不向上游目录写入、建库或清理文件。
- **同一份权重只选一个来源。** 确认可读、兼容的上游权重可由两种入口原地共读。没有 Breeze，或尚未选定来源且平台不允许访问 Breeze 时，Freya 才在 `models/` 管理该权重的一份副本。已选来源临时不可达时不自动重下；改用 Freya 管理须显式切换。若上游仍在使用其原件，不擅自删除或接管。
- **Breeze 漫画下载原地只读引用。** 下载文件属于可共享的上游资源：Rossi 下载记录（`UnifiedComicDownload.storageRoot`）若指向 Breeze 的 `files/downloads/` 目录，迁移时保留原路径，不复制、不改写、不清理。其他 Breeze 路径或外部路径仍视为未确认目录，拒绝自动激活。代价是：这些文件不进入 Freya 备份清单，回退也不覆盖它们；Breeze 删掉或移走这些文件后，对应记录会失效，需要由 Rossi 在读取时提示，不静默重下。
- **数据库和进度不走 Breeze 回退。** 旧 Breeze 的业务数据通过显式导入读取一致性快照；导入后以 Freya 为准。不能把 Breeze 数据库当 Rossi 实时写入目标，更不能覆盖已经分叉的独立版与内嵌版库。合并前核对双方独有记录并保留可回滚备份；模型不进入整目录迁移清单。

## 各平台根目录

| 平台 | 根目录 | 接线约束 |
| --- | --- | --- |
| macOS | `~/Library/Application Support/Freya/` | 当前非沙箱发行形态先验证两入口共用；未来沙箱发行需另行验证授权，不能照搬绝对路径。 |
| Windows | `%LOCALAPPDATA%\Freya\` | 通过系统用户目录解析；旧便携目录为显式迁移来源。 |
| Linux | `$XDG_DATA_HOME/freya/`，未设置时 `~/.local/share/freya/` | 受限分发单独验证挂载和授权。 |
| Android | 共享外部存储的 `Android/media/Freya/` **候选** | 不硬编码 `/storage/emulated/0`，不把目录可枚举、媒体可读或 SAF URI 等价成可按普通路径打开任意文件。模型读取与 SQLite 写入分别验收；未通过前禁止把真库指过去，不申请全盘权限兜底。 |
| iOS | 同团队 App Group 容器内的 `Freya/` | 用共同 entitlement 和系统返回的容器 URL；单装任一 App 时也按同一规则解析。 |

## 验收与发布顺序

1. **先 macOS Rossi。** 临时 Freya 根下验证单装启动、独立版与内嵌版双向续读、两入口并发打开及重启不新建副本；记录实际数据库和模型路径。随后才对真实库备份、对账并切换。Breeze 有无、资源不可读以及切换前后的迁移重跑都要覆盖。
2. **Android 单独过门禁。** 使用两个不同包名的实际发行形态，验证单装、后装、反向安装顺序、权限撤销、卸载与重装；模型验证 GGUF 实际加载方式，SQLite 验证跨包打开、锁、WAL/SHM、并发和异常退出恢复。仅能读模型不代表能共享运行库；候选不通过时另议 Android 方案，不扩大权限、不宣称已切流。
3. **再接 Ptilo。** 两入口命中同一 Ptilo 根后，仍按 ADR-0018 验收权威库与写入权；目录切换和引擎切换不混在一次迁移里。

平台参考：[Android 共享文件访问](https://developer.android.com/training/data-storage/shared/documents-files)、[Android 全文件访问边界](https://developer.android.com/training/data-storage/manage-all-files)、[Apple App Groups](https://developer.apple.com/documentation/xcode/configuring-app-groups)、[SQLite WAL](https://sqlite.org/wal.html)。
