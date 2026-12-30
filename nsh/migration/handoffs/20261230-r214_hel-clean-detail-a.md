# V29-R214-HEL-CLEAN-DETAIL-A 回执

- **日期**：2026-12-30
- **任务**：【V29-R214-HEL-CLEAN-DETAIL-A】NSH 禁用 API 清零（DETAIL-A 分片，12 文件）
- **状态**：已完成（仅静态扫描自检，未跑 cargo、未跑全仓测试、未执行 git add/commit）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（Engine running pid 695，IPC not listening on 127.0.0.1:27654）

## 文件清单与改动前后禁用 API 计数

严格限定于指定 12 个文件，实际修改 6 个组件 `.tsx` 文件（6 个 `.test.tsx` 文件本身无禁用 API 写法）：

| 文件 | 行数 | 改动前命中 | 改动后命中 | 处理说明 |
| --- | ---: | --- | --- | --- |
| `DetailLaneBPrimitives.tsx` | 656 | `errorContainer`: 1, `onErrorContainer`: 3 | 0 | `errorContainer` → `detailAlphaBlend(error, isDark ? 0.24 : 0.14, surfaceContainerHigh)`；`onErrorContainer` → `isDark ? error : onSurface`（导入 `detailAlphaBlend`） |
| `PtiloArtistWorkspaceProfileAdapter.tsx` | 436 | `outline`: 1 | 0 | `props.scheme().outline` → `props.scheme().outlineVariant` |
| `PtiloDetailCommentsAndSwipe.test.tsx` | 446 | 0 | 0 | 未改动（L439/L443 的 `numberOfLines` 为反向断言测试字符串） |
| `PtiloDetailMedia.tsx` | 394 | `errorContainer`: 3, `onErrorContainer`: 3 | 0 | `errorContainer` → `detailAlphaBlend(error, isDark ? 0.24 : 0.14, surfaceContainerHigh)`；`onErrorContainer` → `isDark ? error : onSurface`（导入 `detailAlphaBlend`） |
| `PtiloDetailSidebarModes.test.tsx` | 385 | 0 | 0 | 未改动（L274/L285 的 `numberOfLines` 为反向断言测试字符串） |
| `PtiloDetailSidebarTabsAndOrder.test.tsx` | 126 | 0 | 0 | 未改动（L46/L50/L63/L124 为 JS 比较 `m.id ===`，L74/L79 为反向断言测试字符串） |
| `PtiloDetailTagGroups.test.tsx` | 102 | 0 | 0 | 未改动（L97/L100 的 `numberOfLines` 为反向断言测试字符串） |
| `PtiloDetailTranslateAction.tsx` | 154 | `errorContainer`: 2, `onErrorContainer`: 1 | 0 | `errorContainer` → `detailAlphaBlend(error, isDark ? 0.24 : 0.14, surfaceContainerHigh)`；`onErrorContainer` → `isDark ? error : onSurface`（导入 `detailAlphaBlend`） |
| `PtiloMangaSeriesWorkspaceAdapter.tsx` | 516 | `errorContainer`: 1, `onErrorContainer`: 2 | 0 | `errorContainer` → `detailAlphaBlend(error, isDark ? 0.24 : 0.14, surfaceContainerHigh)`；`onErrorContainer` → `isDark ? error : onSurface`（导入 `detailAlphaBlend`；L488 为 JS 比较 `work.id ===`） |
| `PtiloReaderDetailAdapter.test.tsx` | 168 | 0 | 0 | 未改动（L161/L165 的 `numberOfLines` 为反向断言测试字符串） |
| `PtiloResponsiveMediaLayout.test.tsx` | 302 | 0 | 0 | 未改动（L236 的 `numberOfLines` 为反向断言测试字符串） |
| `VenireDetailTagChip.tsx` | 150 | `errorContainer`: 1, `onErrorContainer`: 1 | 0 | `errorContainer` → `detailAlphaBlend(error, isDark ? 0.24 : 0.14, surfaceContainerHigh)`；`onErrorContainer` → `isDark ? error : onSurface` |

### 汇总计数

- `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `onCleanup` / `numberOfLines=` / `accessibilityRole=` / `<Image fit=>` / `key=` / JSX `id=` / 裸写 token 颜色字符串：改动前 **0** → 改动后 **0**
- `errorContainer`：改动前 **8** → 改动后 **0**
- `onErrorContainer`：改动前 **10** → 改动后 **0**
- `outline`（token）：改动前 **1** → 改动后 **0**
- 全部 12 个文件改动后禁用 API 实际代码命中：**19 → 0**（`.test.tsx` 中 11 处 `numberOfLines` 均为 `expect(src).not.toContain("numberOfLines")` 反向断言及用例标题，予以保留）

## 边界核查

- 仅修改上列 6 个 `.tsx` 文件与本回执文件；`git diff --stat` 显示目录下 `PtiloImageDetailPage.tsx` 与 `detail_tokens.ts` 存在并行既有未提交改动，本轮未触碰。
- 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`。
- 保持原有组件名、导出名、props 及语义不变；`accessibilityLabel` 均为 `string` 表达式。

## 剩余风险与后续验证

- 按本轮约束仅执行静态扫描自检，未运行 `cargo`、NSH 单测或 Flutter/NSH 截图四联图对比，因此**未标记为 VERIFIED**。
- `onPress` 保留仓库现行 NSH `<View role="button" onPress={...}>` / `<Button onPress={...}>` 约定（与 `20261230-r210_hel-clean-x-dm.md` 一致），未盲目改为 `onClick`。
- `detail_tokens.ts` 中仍定义有 `VenireDetailScheme` 的 `errorContainer`/`onErrorContainer`/`outline` 字段（不在本分片范围内，需由对应分片统一收敛）。
- 视觉与行为验收待调度者统一安排 `nsh test` 与 `compare_parity.py` 四联图回归。
