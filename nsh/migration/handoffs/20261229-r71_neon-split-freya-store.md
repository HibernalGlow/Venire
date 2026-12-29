# V29-R71-NEON-SPLIT-FREYA-STORE · `freyaSharedStore.ts` 三模块拆分交接

- **Task**: `V29-R71-NEON-SPLIT-FREYA-STORE`（`r71-neon-split-freya-store`）
- **Based on**: `nsh/migration/handoffs/20261229-r68_hel-nsh40-linecount.md`
- **Status**: `DONE_PENDING_HOST_NSH_TEST`（已完成 3 模块拆分、全部导出重导出、20 文件转译检查与 Bun 82/82 键位对照 + 运行时冒烟验证；沙箱拦截 `/Users/glow/.nsh/bin/nsh` 导致原生 `nsh test` 待宿主复跑，故暂不标 `VERIFIED`；未执行 `git commit`）
- **Environment Check**: `/Users/glow/.local/zeron-cli/zeron status` exit code `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）

## 1. 拆分结构与行数对照

将高扇入超限共享文件 `nsh/workbench/src/freyaSharedStore.ts`（原 **1057 行**）拆分为同目录 3 个模块，全部严格控制在 `<= 600` 行内，主入口收敛至 **558 行（`<= 580`）**：

| 文件路径 | 拆分后行数 | 职责边界 |
| --- | ---: | --- |
| `nsh/workbench/src/freyaSharedStoreTypes.ts` | **165** | 类型契约（`FreyaBackendAdapter`、`FreyaSignalHandle`、`FreyaStoreSignals`、`FreyaKvReaders`、`FreyaThemeSeedConfig`、`FreyaCardDensityConfig`/`Patch`、`FreyaHydrateResult`、`FreyaWorkspaceSwitchResult`、`FreyaCustomizersExportSnapshot`/`ImportResult`、`FreyaPersistenceDeps`）、`DEFAULT_ADAPTER` 及自 `freyaSharedStoreHelpers.ts` 透传的导航/顶栏类型 |
| `nsh/workbench/src/freyaSharedStorePersistence.ts` | **575** | `~/.freya/` KV 读取层（`createFreyaKvReaders`）、卡片配置读取器（`createFreyaCardReaders`）及持久化同步层（`createFreyaStorePersistence`：语言读写、`applySnapshot`、`hydrate`、`setSettingValue`、外观/形状/卡片全量 setter、工作区会话 `saveSession` / `switchActiveWorkspace`、Schema v1 `exportCustomizersSnapshot` / `importCustomizersSnapshot`） |
| `nsh/workbench/src/freyaSharedStore.ts` | **558** | 主入口：`createFreyaSharedStore` 响应式信号装配、主题/形状/详情/导航/Dock/TopBar/工作区动态解析，以及对 `freyaSharedStoreTypes.ts` 与 `freyaSharedStorePersistence.ts` 全部类型和函数的完整重导出与 `FreyaSharedStore` 类型导出 |

同步核对红线：
- `nsh/workbench/src/freyaSharedStoreHelpers.ts`：545 行（未修改）
- `nsh/workbench/App.tsx`：436 行（`<= 600` PASS，未修改）

## 2. 导出完整性与引用零断裂核验

- **主入口值导出（5 项）**：`DEFAULT_ADAPTER`、`createFreyaKvReaders`、`createFreyaCardReaders`、`createFreyaStorePersistence`、`createFreyaSharedStore`
- **主入口类型导出（17 项）**：`MobileBubblePlacement`、`PtiloNavTabId`、`TopBarHeaderItemRule`、`TopBarZoneConfig`、`TopBarCustomizationConfig`、`FreyaBackendAdapter`、`FreyaSignalHandle`、`FreyaStoreSignals`、`FreyaKvReaders`、`FreyaThemeSeedConfig`、`FreyaCardDensityConfig`、`FreyaCardDensityPatch`、`FreyaHydrateResult`、`FreyaWorkspaceSwitchResult`、`FreyaCustomizersExportSnapshot`、`FreyaCustomizersImportResult`、`FreyaPersistenceDeps`、`FreyaSharedStore`
- **Store 实例成员一致性**：与 `HEAD:nsh/workbench/src/freyaSharedStore.ts` 的 `return { ... }` 逐项比对为 **`82/82`（`missing=0, extra=0`）**。
- **全仓消费方（未修改任何调用方代码）**：覆盖 `App.tsx`、`src/appBackendController.ts`、`src/AppWorkspacePages.tsx`、`Nsh65I18nShowcase.tsx`、`pages/{PtiloSettingsPage,PtiloRecommendPage,PtiloQuickReviewShellPage,ptilo_following_page_shared,ptilo_discover_page_shared}.tsx` 及全部 7 个引用测试文件，转译 20/20 零报错。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/src/freyaSharedStore*.ts nsh/workbench/App.tsx` | `0` | `freyaSharedStore.ts=558`, `freyaSharedStoreTypes.ts=165`, `freyaSharedStorePersistence.ts=575`, `freyaSharedStoreHelpers.ts=545`, `App.tsx=436` |
| `/opt/homebrew/bin/bun -e '...Bun.Transpiler({ loader: "tsx" })...'`（20 个拆分模块及全部消费方/测试文件） | `0` | `TRANSPILE_OK=20/20` |
| `/opt/homebrew/bin/bun -e '...import freyaSharedStore.ts + HEAD key parity + hydrate/write/export/import/switch smoke...'` | `0` | `{"exportsOk":5,"storeMethodCount":82,"headKeyParity":"82/82 (missing=0, extra=0)","savedCount":33,"savedSessionsCount":2,"importedKeys":30,"switchedTab":"discover"}` |
| `/Users/glow/.nsh/bin/nsh --version && /Users/glow/.nsh/bin/nsh test FreyaSharedStore.test.tsx` | `126` | 沙箱拦截：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（待宿主复跑） |

## 4. 待宿主复跑项（缺此证据不标 `VERIFIED`）

请在宿主机 `Venire/nsh/workbench` 目录下执行：

```bash
nsh test FreyaSharedStore.test.tsx SharedConfigSync.test.tsx GlobalCustomizersContract.test.tsx FreyaWaterfallDefaults.test.tsx Nsh65I18n.test.tsx Nsh42ShellContract.test.tsx WaterfallFreyaMatrix.test.tsx
```

## 5. 边界合规声明

- 本任务仅新增 `nsh/workbench/src/freyaSharedStoreTypes.ts`、`nsh/workbench/src/freyaSharedStorePersistence.ts`、本 handoff，并重构 `nsh/workbench/src/freyaSharedStore.ts`。
- 严守 `AGENTS.md`：未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
