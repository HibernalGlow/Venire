# V29-R183-HEL-PORT-SRC-PLUGINS 回执

- **任务**: Flutter→NSH 1:1 移植 `venire_source_contracts` 的 `breeze_plugin_bridge.dart` 与 `qjs_plugin_host.dart`
- **状态**: 已完成（纯 TypeScript 真实实现，零空壳/stub/no-op，零外部依赖）

## 交付文件（均 <=580 行）
- `nsh/workbench/src/flutter_parity/venire_source_contracts/breeze_plugin_bridge.ts`（455 行）
  - 导出：`kVenireBreezeSourcePrefix`、`kVenireBreezePictureScheme`、`venireBreezeSourceId`、`isVenireBreezeSourceId`、`extractVenireBreezePluginId`、`BreezePictureRef`、`VenireBreezePictureUrl`（纯 JS UTF-8 + base64url 编解码）、`BreezePluginSummary`、`BreezeHomeTabDescriptor`、`BreezeComicListPage`、`BreezeChapterPage`、`BreezeChapterPagesResult`、`BreezePluginAuthRequiredException`、`VenireBreezePluginBridge`、`VenireBreezePluginBridgeRegistry`
- `nsh/workbench/src/flutter_parity/venire_source_contracts/qjs_plugin_host.ts`（513 行）
  - 导出：`VenireQjsBundleInstallResult`、`VenireQjsRemoteFetchResponse`、`VenireQjsPluginHost`、`VenireQjsPluginUpdateHost`、`VenireQjsHostListener`、`VenireQjsPluginHostRegistry`、`VenireQjsSitePluginParams`、`VenireQjsSitePlugin`、`VenireQjsSitePluginRegistry`（含 `normalizeSourceKey`、别名索引、分层覆盖/回退、`ensureLoaded` 单飞去重与 generation 失效、`invokeSite`）
- `nsh/workbench/src/flutter_parity/venire_source_contracts/plugin_bridges.ts`（10 行）
  - 统一重导出上述两个模块全部符号

## 约束核对
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及同目录其他并行文件。
- 因合并单文件达 973 行超 580 行上限，按原 Dart 源码结构拆分为 `breeze_plugin_bridge.ts` (455行) + `qjs_plugin_host.ts` (513行) + `plugin_bridges.ts` (10行 barrel)。

## 实际运行检查与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running, pid 695; IPC not listening on 127.0.0.1:27654）
2. `wc -l nsh/workbench/src/flutter_parity/venire_source_contracts/{breeze_plugin_bridge,qjs_plugin_host,plugin_bridges}.ts` → `exit_code: 0`（455 / 513 / 10 行）
3. `/opt/homebrew/bin/bun -e '<断言验证脚本>'` → `exit_code: 0`（`ALL_PLUGIN_BRIDGE_CHECKS_PASSED`：覆盖 sourceId 辅助、UTF-8 base64url 往返、异常继承、Breeze/QJS 注册表通知、单飞 `ensureLoaded`、覆盖与回退恢复、`invokeSite`）
4. 注：本地环境 `nsh` 与 `tsc` 均未在 PATH（`nsh=none`, `tsc=none`），已用 `bun` 执行运行时断言校验。
