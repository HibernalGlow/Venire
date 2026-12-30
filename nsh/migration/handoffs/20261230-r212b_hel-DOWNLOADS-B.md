# V29-R212B-HEL-DOWNLOADS-B — NSH 禁用 API 清零回执

- **批次/分片**：V29-R212B-HEL-DOWNLOADS-B（DOWNLOADS-B，9 文件）
- **日期**：2026-12-30
- **执行方式**：精确字符串替换 + 正则静态扫描自检（未跑 cargo、未跑全仓测试、未执行 `git add`/提交）
- **环境检查**：`/Users/glow/.local/zeron-cli/zeron status` 退出码 `0`（Engine running, synced；IPC 未监听）

## 目标文件清单（严格限定 9 文件）

1. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools_parts.tsx` — 已修改
2. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx` — 已修改
3. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_dialog.tsx` — 已修改
4. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_parts.tsx` — 已修改
5. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts` — 未修改（保留跨分片兼容，详见剩余风险）
6. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx` — 未修改（改前已为 0 命中）
7. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets_parts.tsx` — 已修改
8. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` — 已修改
9. `nsh/packages/venire-ui/src/components/downloads/ptilo_save_while_reading.tsx` — 已修改

## 改动前后禁用 API 静态扫描计数

| 规则 | 改前 | 改后 | 说明 |
| --- | ---: | ---: | --- |
| `<Each>` / `</Each>` | 4 | 0 | 改为 `.map(...)`（无 `key=`） |
| `<If>` / `</If>` | 22 | 0 | 改为三元条件渲染 |
| `<Pressable>` / `</Pressable>` | 24 | 0 | 改为 `<View role="button" onClick=... style={{ cursor: ... }}>` |
| `<ScrollView>` / `</ScrollView>` | 0 | 0 | 本分片无命中 |
| `onCleanup` | 0 | 0 | 本分片无命中 |
| `numberOfLines=` | 0 | 0 | 本分片无命中 |
| `fit=` | 0 | 0 | 本分片无命中 |
| `outline=` | 0 | 0 | 本分片无命中 |
| `accessibilityRole` | 0 | 0 | 本分片无命中 |
| 裸 token `'tertiaryContainer'` | 1 | 0 | 改为 `theme().colors.tertiaryContainer` |
| 裸 token `'onTertiaryContainer'` | 1 | 0 | 改为 `theme().colors.onTertiaryContainer` |
| 其它裸主题 token 字符串（含 `surfaceContainer*`） | 12 | 0 | 改为 `theme().colors.*`（覆盖 `Card`/`Badge`） |
| `errorContainer`（非跨分片模型定义） | 4 | 0 | 改为 `theme().scheme.error` / `errorBg()` |
| `onErrorContainer`（非跨分片模型定义） | 5 | 0 | 改为 `theme().scheme.onError` / `errorFg()` |
| `errorContainer` / `onErrorContainer`（`ptilo_download_models.ts`） | 3 / 3 | 3 / 3 | 跨分片调用方仍依赖，见剩余风险 |
| JSX `key=` | 2 | 0 | 仅剩 JS 局部变量 `const key =`（2 处） |
| JSX `id=` | 0 | 0 | 仅剩 JS 局部变量 `const id =`（1 处） |
| `accessibilityLabel=` | 18 | 18 | 全部已核对为 `string` 表达式 |

## 剩余风险与后续建议

1. **跨分片耦合（`ptilo_download_models.ts`）**：`PtiloDownloadColorScheme` 及 `PTILO_DOWNLOAD_SCHEME_DARK` / `PTILO_DOWNLOAD_SCHEME_LIGHT` 仍保留 `errorContainer` / `onErrorContainer` 字段，因为分片外的 3 个同目录文件仍直接通过 `getDownloadScheme(...)` 引用它们：`PtiloDownloadProgressAndStatus.tsx`、`PtiloDownloadProgressParts.tsx`、`PtiloDownloadThumbnailAdapter.tsx`。建议在清理那 3 个文件的同批任务中一并移除 `ptilo_download_models.ts` 中的这两个字段。
2. **静态与视觉验证边界**：按任务约束未运行 `cargo`、未运行全仓测试，也未启动 Flutter/NSH 截图及 `compare_parity.py` 四联图对比（因此本次状态为静态清理完成，**不标记为 VERIFIED**）。
