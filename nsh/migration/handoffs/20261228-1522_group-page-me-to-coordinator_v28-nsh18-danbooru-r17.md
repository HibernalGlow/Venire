---
id: 20261228-1522_group-page-me-to-coordinator_v28-nsh18-danbooru-r17
from: group-page-me
to: coordinator
task: NSH-18
type: handoff
status: open
created: 2026-12-28 15:22
---

## 摘要

按 `[V28-NSH18-DANBOORU-R17]` 完成 Danbooru 独立 harness 的目录核实、`nsh-m3@0.3.3` 迁移缺口只读盘点、状态回归断言扩充及 `NSH-18` 任务卡更新。因缺真实 Flutter 基线且共享 `PtiloSiteHomeView` 尚未迁移 `nsh-m3@0.3.3`，`NSH-18` 诚实保持 `In Progress` / `PARTIAL`（未标 `VERIFIED`）。

## 路径差异说明

- 任务指令提及的 `nsh/migration/screenshots/group_danbooru/` **不存在**；实际目录为 `nsh/migration/screenshots/group_multisite_danbooru_real/`（与 `NSH-18` 任务卡 AC #3 引用一致）。

## 改动文件

- `nsh/migration/screenshots/group_multisite_danbooru_real/DanbooruRealParity.test.tsx`（扩充状态与多 tab 往返断言，71 行）
- `backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`（追加 R17 记录，保持 `In Progress`）
- `nsh/migration/handoffs/20261228-1522_group-page-me-to-coordinator_v28-nsh18-danbooru-r17.md`（本文件）

未修改 `nsh/packages/venire-ui/src/components/sites/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`、`group_multisite_danbooru_real/nsh.json`；未执行 `git commit`。

## 只读盘点发现

1. **`nsh-m3@0.3.3` 替换缺口**：
   - `DanbooruRealParity.tsx` 是薄壳 harness，直接挂载共享 `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` + `DANBOORU_SITE_PRESET`；该共享目录检索 `nsh-m3` 命中 **0** 处。
   - `group_multisite_danbooru_real/nsh.json` 尚未声明 `nsh-m3@0.3.3`。
   - 受本轮文件边界约束（禁改共享组件），须由 `coordinator` 或后续共享组件任务统一将 `PtiloSiteHomeView.tsx` 的通用 M3 控件（rail、dock、tabs、chips、cards、badges）迁至 `nsh-m3@0.3.3`，Danbooru harness 会自动受益。
2. **既有截图与基线状态**：
   - `group_multisite_danbooru_real/nsh/` 现有 4 张截图：`danbooru_desktop_dark_latest.png` (475,246 B)、`danbooru_desktop_dark_day_dated.png` (491,701 B)、`danbooru_desktop_light_day.png` (485,300 B)、`danbooru_mobile_dark_latest.png` (378,237 B)。
   - `nsh/migration/screenshots/flutter_latest/danbooru/` 不存在；`group_multisite_danbooru_real/flutter/` 与 `compare/` 均为空（`0` 文件），无法运行 `compare_parity.py`。

## 测试断言扩充（`DanbooruRealParity.test.tsx`）

- 保留原有 4 张截图路径与基础校验；
- 新增 `raiden shogun · genshin impact` 条目校验；
- 新增 `site-date-chip-clear` 后 `expect(...).not.toContain("2026-12-27 ×")` 反向断言；
- 新增 `site-home-tab-week` / `site-home-tab-month` / `site-home-tab-random` 往返切换校验；
- 新增移动端 `compact` 布局下 `site-home-tab-day` 显示 `#1` 榜单徽标断言。

## 阻塞与宿主机后续命令

- **阻塞 1（沙箱无 `cargo metadata`）**：本机受限环境无法运行 `nsh test` / `nsh check`，请在宿主机执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real
  nsh check --offline
  nsh test --offline --target macos --headless
  ```
- **阻塞 2（缺 Flutter 基线）**：待补齐 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/` 后运行 `compare_parity.py` 生成 4-Panel 对比报告并评估是否达 `>= 95%`。
- **阻塞 3（共享层 `nsh-m3` 迁移）**：`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 尚未接入 `nsh-m3@0.3.3`。
