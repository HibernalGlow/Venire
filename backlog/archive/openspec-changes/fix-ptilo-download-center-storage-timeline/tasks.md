## 1. Android SAF 与目录创建

- [x] 1.1 SAF picker 返回后清除等待状态，拒绝未持久授权的目录并显示成功/失败结果。
- [x] 1.2 通过 Android MediaStore 创建或检查默认 `Download/Freya/ptilo` 目录，并提供可见操作反馈。
- [x] 1.3 为设置面板目录创建动作和 MethodChannel 增加测试并运行。
- [x] 1.4 在 Flutter engine 创建阶段提前挂载存储通道，并在 Activity 宿主注册完成后再次挂载，避免 engine 启动竞态或后续 handler 覆盖。

## 2. 下载中心顶部工作区与作品流

- [x] 2.1 从留存页提取共享 layout 动作，下载页默认直接显示在顶部工作区，长按复用布局密度面板。
- [x] 2.2 共用作品瀑布流、标准信息流和按页面保存的布局偏好，移除下载专用视图及重复渲染路径。
- [x] 2.3 复用任务筛选、状态、预览、任务菜单及详情入口，同一作品的多条下载按任务区分。
- [x] 2.4 验证 360、400 和 1040 宽度下的顶部布局切换、长按、筛选和任务菜单，检查合并信息流、布局恢复及相关 Dart 静态分析。

## 3. 规格与平台校验

- [x] 3.1 建立下载中心与下载存储控制 OpenSpec capability，并登记稳定 ID。
- [x] 3.2 运行 OpenSpec strict 校验。
- [x] 3.3 通过 `task build:apk` 构建统一应用 arm64 release APK，检查 ABI 和签名。设备覆盖安装使用与原应用一致的本地证书。
- [ ] 3.4 设备端重新选择 SAF 并检查持久授权。

## 4. Android 共享存储与迁移预览

- [x] 4.1 在手机公共存储复现锁错误 38，在隔离目录验证跨进程互斥、8 个进程并发注册及布局回读。
- [x] 4.2 仅将通过写入和改名检查的路径注册为迁移目标，保留活动目录，避免重复注册和空计划执行。
- [x] 4.3 真机验证统一落盘、重启回读、重复检查目录及迁移预览。保留旧文件。
- [x] 4.4 真机检查下载中心顶部布局按钮及长按密度面板。

2026-12-25 在 Xiaomi 24129PN74C 上用 ADB 覆盖安装 Venire 1.4.0 arm64。冷启动后文档、图片及视频均指向 `Download/Freya/ptilo`，重复创建后只注册一个文件系统目录。预检显示 0 个文件，执行按钮禁用，已取消。通过真机临时显示屏的 UIAutomator 节点确认下载中心顶部有一个布局按钮，点按后长按可见信息流已选，随后恢复瀑布流。未重新授权 SAF，未执行数据迁移。

### 修改位置和补丁清单

- `core/freya_download_core/src/lib.rs` 引入 `metadata_lock.rs`。其 `lock_metadata` 为 `roots.rs` 注册表写入和 `index.rs` 索引写入提供互斥。统一应用 `flutter/apps/unified/android/app/build.gradle.kts` 的 `buildPtiloRust` 追踪两个 Freya crate 的源码。
- `flutter/apps/unified/android/app/src/main/kotlin/com/hibernalglow/venire/FreyaStorageBridge.kt` 的 `ensureMediaStoreDirectory` 和 `directoryResult` 提供路径检查。共享设置包 `flutter/packages/venire_settings_kit/lib/src/freya_platform_storage_bridge.dart` 的 `prepareMediaStoreDirectory` 解析可选路径，原方法兼容旧调用方。
- Ptilo 既有设置页的私有事件没有外部扩展点。直接在 `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart` 的 `_setAndroidUnified`、`_prepareUnifiedDirectory`、`_openMigrationWizard` 接入既有注册 RPC，在同目录 `ptilo_download_migration_wizard_dialog.dart` 的 `_eligibleTargets` 和 `build` 限制预检与执行。文案位于 `vendor/ptilo/flutter/lib/i18n/{zh_CN,en_US}.i18n.json` 及对应生成文件。
- 将存储面板的 `_buildSelectableOptionTile`、`_buildRootItem` 和 `_buildNomediaItem` 移到同目录 `ptilo_download_storage_tiles.dart`，复用原有状态和事件处理。
- 工作区复用的文件和函数见 `vendor/ptilo/docs/DOWNLOAD_CENTER_FEED.md`。Ptilo 改动直接位于专属仓库的 `venire` 工作树，未新增外部补丁。
