# 20261230-r184_hel-port-browser-a — venire_browser 模型与存储 1:1 移植回执

## 范围与真源
- `flutter/packages/venire_browser/lib/src/extension_host/extension_models.dart`
- `flutter/packages/venire_browser/lib/src/extension_host/extension_storage.dart`
- `flutter/packages/venire_browser/lib/src/extension_host/freya_extension_storage_backend.dart`
- `flutter/packages/venire_browser/lib/src/extension_host/extension_manager_service.dart`
- 参考 `freya_extension_loader.dart` 的 `kFreyaBrowserExtensionsSubpath` / `resolveFreyaBrowserExtensionsDir`。

## 交付文件（均 <= 580 行，纯 ES2023 strict TS，零禁用词）
- `nsh/workbench/src/flutter_parity/venire_browser/extensions_models_storage.ts`（478 行）
  - 导出：`VenireExtensionRunAt`、`isValidVenireExtensionId`、`parseVenireExtensionMatchPattern`、`venireExtensionMatchHost`、`venireExtensionMatchesUri`、`VenireBrowserExtension`（含 `fromManifestJson`）、`VenireExtensionStorageChange`、`VenireExtensionStorageEvent`、`VenireExtensionStorageBackend`、`MemoryVenireExtensionStorageBackend`、`VenireBrowserExtensionStorage`（含 `changes.listen`、序列化写队列、64 键 / 128 KiB UTF-8 配额、JSON 深等比较）、`venireExtensionChangesToJson`、`kFreyaBrowserExtensionStorageSubpath`、`kFreyaBrowserExtensionsSubpath`、`resolveFreyaRootDirectory`、`resolveFreyaBrowserExtensionStorageDir`、`resolveFreyaBrowserExtensionsDir`、`FreyaVenireExtensionStorageBackend`、`createMemoryExtensionFsAdapter`、`VenireExtensionFsAdapter`。
- `nsh/workbench/src/flutter_parity/venire_browser/extensions_core.ts`（391 行）
  - 全量 re-export `./extensions_models_storage.ts` 全部符号。
  - 新增导出：`VenireExtensionHttpFetcher`、`compareVenireExtensionVersions`、`VenireInstalledExtensionRecord`（含 `hasUpdateUrl`/`hasUpdate`/`copyWith`）、`VenireBrowserExtensionManager`（含 `refresh`/`setEnabled`/`installFromManifestUrl`/`installManual`/`checkForUpdate`/`checkAllUpdates`/`updateExtension`/`clearStorage`/`uninstall`/`dispose` 及 `ChangeNotifier` 监听器）。

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running pid 695，已登录同步模式；`zeron` 无 `exec` 子命令，`exit_code: 2`）。
2. `wc -l src/flutter_parity/venire_browser/extensions_models_storage.ts src/flutter_parity/venire_browser/extensions_core.ts && grep -En 'numberOfLines|accessibilityRole|errorContainer|\boutline\b' src/flutter_parity/venire_browser/*.ts || echo "GREP_CLEAN"` → `exit_code: 0`（478 / 391 行，`GREP_CLEAN`）。
3. `/opt/homebrew/bin/bun /tmp/test_venire_browser_ext.ts && rm -f /tmp/test_venire_browser_ext.ts` → `exit_code: 0`（`ALL_TESTS_PASSED`，覆盖匹配模式、manifest 解析、存储配额与事件、Freya 路径与原子写入/清空、语义版本比较、手动安装/启停/检查更新/升级保状态/卸载全链路）。

## 边界确认
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 未执行全仓重编译；当前环境 PATH 下无 `tsc` / `/Users/glow/.nsh/bin/nsh`，已用 `/opt/homebrew/bin/bun` 实跑全量运行时断言。
