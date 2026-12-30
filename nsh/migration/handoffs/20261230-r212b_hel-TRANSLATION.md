# V29-R212B-HEL-TRANSLATION 回执

- 日期：2026-12-30
- 任务：NSH 禁用 API 清零（TRANSLATION 分片，7 文件）
- 执行策略：仅改动清单内文件；不跑 `cargo`、不跑全仓测试；不执行 `git add` / 提交。

## 文件清单与禁用 API 计数（改前 → 改后）

| 文件 | 改前命中 | 改后命中 | 说明 |
| --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_content_translation.tsx` | 0（CLEAN） | 0（CLEAN） | 无改动 |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_action.tsx` | `<Each>` 1、`Each` 标识符 3、`key=` 1 | 0（CLEAN） | 移除 `Each` 导入，改为 `.map()`（无 `key=`） |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_credentials.tsx` | 0（CLEAN） | 0（CLEAN） | 无改动 |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_scope.tsx` | 0（CLEAN） | 0（CLEAN） | 无改动 |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings.tsx` | `<Each>` 2、`Each` 标识符 5、`key=` 2 | 0（CLEAN） | 移除 `Each` 导入，2 处改为 `.map()`（无 `key=`）；顺手补全 `Tree__TranslationSettingsDialogState__openDictionaryManager` 中缺失的 `const theme = useVenireExpressiveTheme();` 防止运行时 ReferenceError |
| `nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx` | `<Each>` 3、`Each` 标识符 7、`key=` 3、`<Pressable>` 5、`Pressable` 标识符 11（注：正则 `\bid\s*=` 误命中 `item.id === id`，非 JSX `id=` 属性） | 0（CLEAN） | 移除 `Each`/`Pressable` 导入；3 处 `<Each>` 改为 `.map()`（无 `key=`）；5 处 `<Pressable>` 改为 `<View onClick={...} style={{cursor: ..., ...}}>` |
| `nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx` | `ScrollView` 1、`numberOfLines` 1（均为反向断言字符串） | `ScrollView` 1、`numberOfLines` 1（均为反向断言字符串） | 无改动，保留断言 |

## 汇总

- 业务源码（6 个 `.tsx`）：
  - `<Each>`：6 → 0
  - `key=`（`<Each>` 上）：6 → 0
  - `<Pressable>`：5 → 0
  - `<If>` / `<ScrollView>` / `onCleanup` / `numberOfLines=` / `<Image fit=` / `errorContainer` / `onErrorContainer` / `outline=` / `accessibilityRole` / JSX `id=` / 裸 `'tertiaryContainer'` 或 `'onTertiaryContainer'` 字符串：0 → 0
- `git diff --stat`（限定 7 文件）：
  - `ptilo_detail_translation_action.tsx`: 26 lines changed
  - `ptilo_detail_translation_settings.tsx`: 73 lines changed
  - `ptilo_translation_route_editor.tsx`: 254 lines changed
  - 合计：3 files changed, 170 insertions(+), 183 deletions(-)

## 自检结果

- `/Users/glow/.local/zeron-cli/zeron status`：退出码 0（`Engine: running (pid 695)`）。
- 仅对 7 个目标文件执行 Python 正则静态扫描：退出码 0，6 个组件源码全部 `CLEAN`。
- 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。
- 未执行 `cargo`、未执行全仓测试、未执行 `git add` / commit。

## 剩余风险与待办

- 本分片未执行 `nsh` 类型检查、`translation_theme_and_credentials.test.tsx` 实跑及真机截图四联图对比（`compare_parity.py`），**不可标为 VERIFIED**，需由统一验证轮次补跑测试与视觉回归。
- `ptilo_detail_translation_action.tsx` 与 `ptilo_detail_translation_settings.tsx` 中既有 `<View role="button" onPress={...}>` 未在本轮改动范围内，如后续全仓统一迁移到 `onClick`，建议单独核对。
- `Tree__TranslationSettingsDialogState__openDictionaryManager` 补全了 `const theme = useVenireExpressiveTheme();`，建议随测试验证一并确认渲染正常。
