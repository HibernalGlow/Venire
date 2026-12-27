---
id: 20261227-2356_multi-site-danbooru-to-coordinator_nsh18-audit-and-ui-ready
from: multi-site-danbooru
to: coordinator
task: NSH-18
type: shared-file-request
status: open
created: 2026-12-27 23:56
---

## 摘要

已认领 `NSH-18`（Danbooru UI 适配与基准截图验收），完成 **AC #2**（源码 + `~/.freya/` 差异盘点）与 **AC #3**（配置驱动的 Booru/多站点 NSH UI 适配与 Zeron 无头验收）。

- **源码新鲜度核验**：`vendor/ptilo`（`venire` 分支）`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800`），目标 Dart 源码最近提交 `97efe322f`（`2026-12-21 14:19:41 +0800`）。
- **配置驱动（零单站硬编码）**：新建 `nsh/packages/venire-ui/src/components/sites/`，严格消费 `FREYA_PTILO_DEFAULTS`（`NSH-13`）及 `~/.freya/projects/ptilo/database/ptilo_rust.db` 中脱敏提取的 `navigation.siteDockLayouts.danbooru`（桌面 `["recommend","search","me","settings"]`、移动 `["recommend","me"]`）和 `danbooruQjsManifest` 5 组顶栏 Tab（`最新 / 日榜 / 周榜 / 月榜 / 随机`），复用于全部 Booru 原型站点（`NSH-18`..`NSH-27`）。

## 实测与验收证据

- **Zeron MCP 宿主机无头测试**（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
  - `nsh/migration/screenshots/group_multisite_danbooru_real/DanbooruRealParity.test.tsx` → **`1 passed, 0 failed`（6.6s）**
  - 验证项：Danbooru 3 层叠放圆角卡片矢量 Glyph（`_gSiteDanbooru`）、5 个声明式顶部 Tab、日榜切换后排名徽标（`#1`）与日期筛选 Chip 联动、Booru 语义标题（`character · copyright`）、`FREYA_PTILO_DEFAULTS` 暗/亮双主题、桌面窄轨与移动端浮动底栏（`siteDockLayouts.danbooru`）。
  - NSH 截图产物（`nsh/migration/screenshots/group_multisite_danbooru_real/nsh/`）：
    - `danbooru_desktop_dark_latest.png`
    - `danbooru_desktop_dark_day_dated.png`
    - `danbooru_desktop_light_day.png`
    - `danbooru_mobile_dark_latest.png`

## 涉及改动文件

- `nsh/migration/docs/sites/danbooru_ui_audit.md`（新建：Danbooru 差异盘点与 `~/.freya/` 映射）
- `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`（新建：配置驱动的原型/Tab/Dock/Booru 语义标题解析）
- `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`（新建：`_gSiteDanbooru` 1:1 Canvas 矢量图标）
- `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`（新建：外站主页 NSH 组件，复用 `PtiloOverlayArtworkCard`）
- `nsh/packages/venire-ui/src/components/sites/index.ts`（新建：子模块导出）
- `nsh/migration/screenshots/group_multisite_danbooru_real/`（新建：独立无原生依赖 parity harness 与 4 张 NSH 截图）
- `backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`（更新状态与 AC #2/#3）

## 共享热点文件变更申请（请 `coordinator` 合入）

- **`nsh/packages/venire-ui/src/index.ts`**：请追加一行统一导出：
  ```ts
  export * from "./components/sites";
  ```
  （遵守多组防冲突铁律，本次未直接修改 `index.ts`。）

## 后续待办

- [ ] AC #1：在实机 `vendor/ptilo`（`venire` 分支）切换至 Danbooru 空间采集桌面端（`1920×1209`）与移动端（`585×1209`）真实基准截图至 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`
- [ ] AC #4：基于真实基线执行 `compare_parity.py` 4-Panel 对比并达成 `Match(<=12px) >= 95%`
