# R210 HEL Parity — Quick Review Shell 4-Panel Diagnostic

- **Status**: DONE (diagnostics & 4-panel captures complete; **no source files modified**)
- **Scope**: `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_{dark,light,options_dark,options_light}.png`

## 1. Outputs (`group_quick_review_shell_real/compare/`)

| 4-Panel File | Baseline (`flutter_latest/ptilo/desktop/`) | NSH Input | MAE | Match (<=12px) |
| --- | --- | --- | ---: | ---: |
| `4panel_quick_review_shell_dark_vs_tab_keep.png` | `tab-keep.png` (1920×1209) | `dark.png` (1920×1440) | 53.09 | 32.4% |
| `4panel_quick_review_shell_light_vs_tab_keep.png` | `tab-keep.png` (1920×1209) | `light.png` (1920×1440) | 133.96 | 2.2% |
| `4panel_quick_review_shell_dark.png` | `tab-quickReview.png` (1920×1209) | `dark.png` (1920×1440) | 56.95 | 33.0% |
| `4panel_quick_review_shell_light.png` | `tab-quickReview.png` (1920×1209) | `light.png` (1920×1440) | 131.46 | 7.7% |
| `4panel_quick_review_shell_options_dark.png` | `settings-quickReview.png` (1920×1209) | `options_dark.png` (1920×1440) | 42.13 | 41.3% |
| `4panel_quick_review_shell_options_light.png` | `settings-quickReview.png` (1920×1209) | `options_light.png` (1920×1440) | 96.85 | 29.6% |

> Additional checks vs `tab-keep.png`: `options_dark.png` MAE=53.09 (32.4%), `options_light.png` MAE=114.00 (18.8%).
> Note: `quick_review_shell_dark.png` and `quick_review_shell_options_dark.png` are **byte-identical** (`272878B`, SHA256 `5979da04a51b4d91`).

## 2. Missing Isomorphic Baselines (如实记录)

- `flutter_latest/ptilo/desktop/tab-keep.png` is actually **本地留存 (Local Keep)** (left rail + search/filter chips + 5-column cards), NOT Quick Review Shell.
- `flutter_latest/ptilo/desktop/tab-quickReview.png` is a **waterfall feed + empty inspector** ("已恢复到上次位置" / "尚未选择作品"), NOT the Quick Review batch bar + bottom capsule dock.
- `flutter_latest/ptilo/desktop/settings-quickReview.png` is the **Settings Quick Review preview stage** (3 settings cards on right), not an overlay drawer over the live shell.
- No true Light-mode or overlay-drawer Flutter baseline exists for Quick Review Shell in `flutter_latest/ptilo/{desktop,mobile}/`.

## 3. Top 5 Differences / Defects

1. **`options_dark.png` 未捕获打开态（高）**：与 `dark.png` 完全同哈希（`5979da04a51b4d91`）。`QuickReviewShellRealParity.test.tsx` 在打开「选项面板」后再次触发 `id:toggle-theme`，疑似导致根 `VenireExpressiveThemeProvider` 重建/重挂，`PtiloQuickReviewShellPage` 内部面板展开态重置回默认关闭暗色视图。
2. **浅色模式卡片与设置抽屉底色滞留暗色（高，严重可读性缺陷）**：`light.png` 与 `options_light.png` 背景为浅米白（`#F8FAF1`），但卡片容器和抽屉内卡片仍为深炭色（约 `#1E221A`），导致浅色主题下深色文字（如「暮色海平线」「浏览与交互」等标签）几乎不可读。根因指向 `nsh-m3.shim.tsx` 的 `Card` 回退 `DARK_COLORS.surfaceContainer` 或样式在挂载时固化。
3. **外壳结构差异（缺左侧导航栏 + 基线错位）**：Flutter 桌面基线含左侧 Rail 与完整页头/筛选条或右侧检查器；NSH 截屏为无侧边栏的独立 Shell（顶部批次操作栏 + 3 列瀑布流 + 底部居中胶囊 Dock）。
4. **画幅与宽高比不一致**：Flutter 桌面基线为 `1920×1209`（~16:10），NSH 截屏为 `1920×1440`（4:3，`960×720` @2x），`compare_parity.py` 强制 `LANCZOS` 缩放引入额外几何拉伸误差。
5. **内容与卡片形态差异**：NSH 为 4 张程序化渐变占位封面 + 底部文字/3 按钮操作区；Flutter 基线为真实插画、圆角卡片内叠文字/角标/标签/画师/点赞数，高光与暗部像素分布差异显著（Light 模式叠加主题反转导致 MAE 高达 131–134）。

## 4. Guardrails Verification

- Modified files: **only** `compare/4panel_*.png` and this handoff markdown (<=50 lines).
- Did NOT run `cargo`, did NOT touch `nsh/workbench/target`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `done_queue.jsonl`, or any source file.
