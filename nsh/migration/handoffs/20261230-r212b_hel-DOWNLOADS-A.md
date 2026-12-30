# V29-R212B-HEL-DOWNLOADS-A — NSH 禁用 API 清零回执

- **轮次/分片**：`V29-R212B-HEL-DOWNLOADS-A`（DOWNLOADS-A 分片，9 文件）
- **时间**：`2026-12-30`
- **范围**：严格限定以下 9 个文件，未改动任何其它源码、禁止路径或 git 暂存区。
- **验证状态**：**静态扫描自检通过（0 命中）**；未跑 `cargo`、未跑全仓测试、未执行真机/桌面截图四联图对比（缺截图证据，**不标 VERIFIED**）。

## 1. 文件清单与改动前后禁用 API 计数

| 文件 | 改动前命中 | 改动后命中 | 处理说明 |
| --- | --- | --- | --- |
| `PtiloDownloadAutomationAdapter.tsx` | 0 | 0 | 原样保持（`accessibilityLabel` 均为 string） |
| `PtiloDownloadPathPlannerAdapter.tsx` | 0 | 0 | 原样保持（`accessibilityLabel` 均为 string） |
| `PtiloDownloadProgressAndStatus.tsx` | `errorContainer`: 2, `onErrorContainer`: 2, `accessibilityLabel` 可为 `undefined`: 1 | 0 | `errorContainer`/`onErrorContainer` 替换为 `scheme().error`/`scheme().surface`；L171 `accessibilityLabel` 改为始终返回 `string`（`\`${displayTitle()} 缩略图\``） |
| `PtiloDownloadProgressParts.tsx` | `errorContainer`: 2, `onErrorContainer`: 2 | 0 | `errorContainer`/`onErrorContainer` 替换为 `scheme().error`/`scheme().surface` |
| `PtiloDownloadStorageAdapterParts.tsx` | 0 | 0 | 原样保持（`accessibilityLabel` 均为 string） |
| `PtiloDownloadStorageTilesAdapter.tsx` | `outline`: 1 | 0 | L105 `c().outline` 替换为 `c().outlineVariant` |
| `PtiloDownloadThumbnailAdapter.tsx` | `errorContainer`: 2, `onErrorContainer`: 2, `<Image>` 缺 `objectFit`（`key=` 为普通 JS 局部变量比较） | 0 | `errorContainer`/`onErrorContainer` 替换为 `scheme().error`/`scheme().surface`；`<Image>` 补充 `style={{ width: w, height: h, objectFit: props.fit ?? "cover" }}` |
| `PtiloSaveWhileReadingAdapter.tsx` | 0 | 0 | 原样保持（`accessibilityLabel` 均为 string） |
| `ptilo_download_center_tools.tsx` | `<Show>`: 3, `errorContainer`: 1, `onErrorContainer`: 1, `theme().scheme`: 36（非 `VenireExpressiveThemeState` 属性） | 0 | 移除 `Show` 导入与 3 处 `<Show>`，改为三元条件 `{cond ? (...) : null}`；全部 `theme().scheme.*` 改为 `theme().colors.*`；`errorContainer`/`onErrorContainer` 改为 `theme().colors.error`/`theme().colors.onError` |

> 说明：
> - 全部 9 个文件中均无 `<Each>`、`<If>`、`<Pressable>`、`<ScrollView>`、`onCleanup`、`numberOfLines=`、`accessibilityRole=`、`id=`、JSX `key=`、`<Image fit=...>` 或裸写 `'tertiaryContainer'`/`'onTertiaryContainer'` 等 token 字符串。
> - `PtiloDownloadThumbnailAdapter.tsx` 的 `key === lastReportedKey` 为普通变量名比较，并非 JSX `key=` 属性。
> - `PtiloDownloadColorScheme`（`ptilo_download_models.ts`，不在本分片范围内）不含 `onError`，因此本分片使用 `scheme().error` 搭配高对比度 `scheme().surface`（暗色 `#FFB4AB`/`#11140E`，亮色 `#BA1A1A`/`#F9FAEF`）。

## 2. 静态自检结果

- 扫描命令：针对上述 9 文件运行 Python 正则静态扫描（覆盖 `<Each`、`<If`、`<Show`、`<Pressable`、`<ScrollView`、`onCleanup`、`numberOfLines=`、`accessibilityRole=`、`fit=`、`errorContainer`、`onErrorContainer`、`outline`、`id=`、JSX `key=`、`theme().scheme`、`accessibilityLabel={...undefined}` 及裸 token 字符串）。
- 退出码：`0`
- 输出：9/9 文件均为 `CLEAN (0)`。
- `git diff --stat`（仅限 9 文件）：`5 files changed, 58 insertions(+), 58 deletions(-)`。
- 禁止路径检查：未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` 或提交。
- `zeron status`：退出码 `0`（`Engine: running (pid 695)`，IPC `not listening on 127.0.0.1:27654`）。

## 3. 剩余风险与后续步骤

1. **视觉与交互未做截图验收**：按要求未跑 `cargo` 和全仓测试，也未采集 Flutter 与 NSH 原图及 `compare_parity.py` 四联图，当前不可标为 `VERIFIED`。
2. **`onPress` 与 `role="button"` 保留说明**：本分片中部分既有组件在 `<View>` 上使用 `onPress` 和 `role="button"`；按本卡清单未做超出要求的批量替换，若后续类型检查要求统一改为 `onClick` + `cursor: 'pointer'`，建议在专项清理轮次与全量 typecheck 一并收口。
3. **跨分片依赖**：`ptilo_download_models.ts` 中仍保留 `errorContainer`/`onErrorContainer` 类型字段（超出本分片范围未修改）；若需在全局层面移除该字段，需先清零 `downloads/` 下其余引用文件（如 `ptilo_downloads_view.tsx` 中的 `theme().scheme` 亦然）。
