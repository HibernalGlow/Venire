# V29-R212B-HEL-LIBRARY-A 回执

- **任务编号**: V29-R212B-HEL-LIBRARY-A
- **分片**: LIBRARY-A（9 文件）
- **日期**: 2026-12-30
- **模式**: 只追加回执（未执行 `git add` / 提交，未跑 `cargo` / 全仓测试）
- **边界遵守**: 仅修改以下 9 个文件；未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

## 文件清单与改动前后禁用 API 计数

| 文件 | 改动前（总计 / 明细） | 改动后（禁用项） |
| --- | --- | --- |
| `nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx` | **4** (`errorContainer`: 2, `onErrorContainer`: 2) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_following_quick_filter_strip.tsx` | **26** (`Each`: 4, `If`: 18, `ScrollView`: 2, `key=`: 2) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_following_user_rail.tsx` | **24** (`Each`: 4, `If`: 14, `ScrollView`: 4, `key=`: 2) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_following_view.tsx` | **38** (`Each`: 4, `If`: 30, `ScrollView`: 2, `key=`: 2) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_keep_view.tsx` | **27** (`Each`: 2, `If`: 22, `ScrollView`: 2, `key=`: 1) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_library_and_following_views.tsx` | **25** (`Each`: 6, `If`: 12, `ScrollView`: 4, `key=`: 3) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_library_filter_and_grid.tsx` | **12** (`If`: 12) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_library_keep_section.tsx` | **6** (`Each`: 2, `key=`: 1, bare token color: 3) | **0** |
| `nsh/packages/venire-ui/src/components/library/ptilo_library_sections.tsx` | **7** (`Each`: 2, `key=`: 1, bare token color: 4) | **0** |
| **合计** | **169**（另排除正则误报的 JS 变量/属性访问 `const id =` / `s.id` 与类型安全的 `accessibilityLabel={string}`） | **0** |

## 主要修改摘要

1. **`PtiloLibraryAdapter.tsx`**: 将两处 `s().errorContainer` / `s().onErrorContainer` 替换为活跃主题语义色 `meHexAlpha(s().error, 0.18)` 背景 + `s().error` 文字色。
2. **`ptilo_following_quick_filter_strip.tsx` / `ptilo_following_user_rail.tsx` / `ptilo_following_view.tsx` / `ptilo_keep_view.tsx` / `ptilo_library_and_following_views.tsx`**:
   - 从 `'nsh'` 改为导入 `<Scroll>` 并替换全部 `<ScrollView>`。
   - 全部 `<Each of=... key=...>` 替换为 `.map(...)`（无 `key=`，回调直接访问元素而非 accessor 调用）。
   - 全部 `<If when=...>` 替换为三元表达式 `? (...) : null`（成对互斥分支合并为单一三元）。
   - 将 `<Image>` 上的 `resizeMode="cover"` 改为 `style={{ ..., objectFit: "cover" }}`。
3. **`ptilo_library_filter_and_grid.tsx`**: 全部 `<If when=...>` 替换为三元表达式。
4. **`ptilo_library_keep_section.tsx` / `ptilo_library_sections.tsx`**:
   - 移除 `Each` 导入与标签，改为 `.map(...)`（无 `key=`）。
   - 裸 token 字符串色值（`"primaryContainer"` / `"onPrimaryContainer"` / `"surfaceContainer"` / `"surfaceContainerHigh"` / `"onSurfaceVariant"`）全部改为活跃主题 `c().*` 语义色。

## 静态扫描自检结果

- 扫描命令：Python regex 静态扫描（仅针对上述 9 文件）。
- 退出码：`0`。
- `<Each>` / `<If>` / `<Pressable>` / `<ScrollView>` / `onCleanup` / `numberOfLines=` / `key=` / `fit=` / `errorContainer` / `onErrorContainer` / `outline=` / `accessibilityRole=` / JSX `id=` / 裸 token 色值：**全部 0 命中**。
- `import { Each|If|Pressable|ScrollView } from "nsh"`：**0 命中**。
- `<Scroll>` 导入核对：全部 5 个使用 `<Scroll>` 的文件均已正确从 `"nsh"` 导入 `Scroll`。
- `accessibilityLabel={...}` 核对：18 处均为 `string` 类型表达式（`props.label` / `props.tooltip ?? "..."` / `artist.name` / `work.title` / 模板字符串 / 三元字符串），无非字符串值。
- 已知正则噪音说明：`ptilo_following_quick_filter_strip.tsx:L259` 的 `const id = item.id;` 为普通局部变量声明，非 JSX `id=` 属性。

## Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。

## 剩余风险与待验证项

- 本轮按任务要求**未运行 `cargo`、未运行全仓测试、未执行真机/截图对比**，因此状态为 **STATIC_CLEAN（待运行时/截图验证，不标为 VERIFIED）**。
- 建议在后续统一集成轮次中跑 TypeScript 类型检查与桌面/移动端真实 Flutter vs NSH 四联图对比（`compare_parity.py`），重点确认：
  1. `Card`/`Badge` 传入 hex 色值 `c().*` 与原 token 渲染一致；
  2. `<Scroll>` 在横滑筛选条与竖滑列表上的 `contentContainerStyle` / `showsHorizontalScrollIndicator` 表现；
  3. `PtiloLibraryAdapter.tsx` 两处破坏性操作按钮（`清空收件` / `清空历史`）在深浅色主题下的可读对比度。
