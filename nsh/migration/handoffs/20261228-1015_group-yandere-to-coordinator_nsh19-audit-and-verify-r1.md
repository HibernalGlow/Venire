---
id: 20261228-1015_group-yandere-to-coordinator_nsh19-audit-and-verify-r1
from: group-yandere
to: coordinator
task: NSH-19
type: shared-file-request
status: open
created: 2026-12-28 10:15
---

## 摘要

`V28-W19-R1` 已认领并执行 `NSH-19`（Yande.re UI 适配与 Flutter 基准截图验收，ordinal `19000`）。

- **整体结论**：`PARTIAL`（**AC #2 完成**；**AC #3 隔离 harness 通过**，共享组件待合入；**AC #1 / AC #4 `BLOCKED`**，因 `flutter_latest/yandere/` 缺少真实 Yande.re Flutter 基线，**未伪造 `VERIFIED`**）。
- **真源新鲜度**：`vendor/ptilo` 分支 `venire`，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800`）；目标真源（`ptilo_qjs_yandere.dart` / `ptilo_site_archetype.dart` / `ptilo_site_glyphs.dart`）最近提交 `97efe322f`（`2026-12-21 14:19:41 +0800`）。
- **写域合规**：仅写入 `nsh/migration/screenshots/group_yandere/`、`backlog/tasks/nsh-19 - 多站点适配-Yandere-UI-适配与基准截图验收.md` 及本 handoff 文件；未触碰任何共享热点、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测命令与退出码（`glow-air`，通过官方 Zeron MCP `run_command`）

- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine running pid `47117`，IPC `127.0.0.1:27654`）
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build --offline` → `exit 0`（`56.9 KB js, 168.6 KB bytecode, 4 assets, 17ms`）
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline` → `exit 0`（`✓ No type errors in .`）
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline --target macos --headless` → `exit 0`（`1 test: 1 passed, 0 failed (3.4s)`）

## 截图产物（`nsh/migration/screenshots/group_yandere/nsh/`）

| 文件 | 像素尺寸（@2x） | 状态 |
| :--- | :--- | :--- |
| `yandere_desktop_dark_latest.png` | `1920×1208` | 桌面暗色 · 最新 |
| `yandere_desktop_dark_day_dated.png` | `1920×1208` | 桌面暗色 · 日榜 + 日期筛选 Chip |
| `yandere_desktop_light_day.png` | `1920×1208` | 桌面亮色 · 日榜 |
| `yandere_mobile_dark_latest.png` | `586×1208` | 移动暗色 · 最新（暴露底栏溢出问题，见下） |

- **差异盘点文档**：`nsh/migration/screenshots/group_yandere/yandere_ui_audit.md`
- **四联对比图**：**缺失（BLOCKED）** — `nsh/migration/screenshots/flutter_latest/yandere/` 不存在，全库未检出真实 Yande.re Flutter 基线截图，故未运行 `compare_parity.py`。

## 共享热点文件变更申请（请 `coordinator` 统一合入）

1. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`**：
   当前仅支持 `siteKey === "danbooru"`，其余站点回退为圆角方框（导致顶栏 `Yande.re` 左侧图标显示方框）。请补齐 `drawYandereGlyph`（对照 `ptilo_site_glyphs.dart:150-161` `_gSiteYandere`，隔离 harness 内已验证 `YandereGlyphPreview` 可复用）。
2. **`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`**：
   请合入 `YANDERE_SITE_PRESET`（参考 `nsh/migration/screenshots/group_yandere/yandere_preset.ts`：`accentColor: "#B83254"`、`providerId: "moebooru"`、`contentTypes: ["illustration"]`、`sorts: ["date_desc", "date_asc", "score_desc", "random"]`）。
3. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`**（实测视觉缺陷修复）：
   在移动端 `293pt`（`586px @2x`）宽度且无 `siteDockLayouts` 覆写时，5 个底栏 Tab（`首页 / 搜索 / 收藏 / 下载 / 我的`）因 `paddingHorizontal: 18` + `columnGap: 12` 发生左右溢出（"页"、"我"被裁切）；另卡片固定 `cardWidth: 170` 靠左留白，建议改用响应式两列或自撑满宽度。

## 剩余步骤（解除阻塞后）

- [ ] AC #1：在实机 `vendor/ptilo`（`venire` 分支）切换至 `yandere` 站点空间，采集真实 Flutter 桌面端（`1920×1209`）与移动端（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/`
- [ ] 合入上述 3 项共享组件更新后重跑 `group_yandere` 截图
- [ ] AC #4：执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联对比图并核验 `MAE` / `Match(<=12) >= 95%`
