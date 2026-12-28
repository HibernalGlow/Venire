# V28-BIG-NSH18-DANBOORU-R28 Handoff：`NSH-18` Danbooru `nsh-m3@0.3.3` 升级与三主题/交互测试扩充

- **时间**：2026-12-28T00:36-08:00
- **任务卡**：`backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`

## 1. 改动文件

| 文件 | 操作 | 行数 | 说明 |
| --- | --- | --- | --- |
| `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` | 修改 | 114 | 为 `<Canvas>` 补齐 `accessibilityLabel` |
| `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` | 修改 | 306 → 333 | 移除 `#2B6CB0` 硬编码（改为 `accentRole: "primary"`，保留可选 `accentColor?`），新增 `SiteRatingFilter`、`SITE_RATING_FILTER_OPTIONS` |
| `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` | 修改 | 487 → 655 | 全面复用 `nsh-m3@0.3.3`（`Button`、`ButtonGroup`/`ButtonGroupItem`、`Card`、`Chip`）；接入 `VENIRE_ENERGY_SURFACES` 动态三主题；清零 `#FFFFFF` 与 `rgba(255,255,255,0.85)`；补齐 `accessibilityLabel`、评级筛选、分页控制、空态与错误态 |
| `nsh/migration/screenshots/group_multisite_danbooru_real/DanbooruRealParity.tsx` | 修改 | 136 | 新增 `themeMode`（`calm_m3e`/`energy`）、`errorMessage` 切换控件与 `G`/`S`/`Q` 评级样本 |
| `nsh/migration/screenshots/group_multisite_danbooru_real/DanbooruRealParity.test.tsx` | 修改 | 71 → 115 | 保留原有 4 张截图断言，扩充 Dark/Light/Energy 三主题、桌面/移动双尺寸、评级筛选（含 `E` 空态+重置）、分页与错误态+重试校验 |
| `backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md` | 修改 | — | 追加 R28 记录，保持 `In Progress` / `PARTIAL` |

## 2. 静态审计与退出码

- `python3` 静态审计（行数、`hex`、`numberOfLines`、内联 `<svg>`、括号配平）→ **`exit 0`**（`R28_STATIC_CHECKS_OK`）：
  - `PtiloSiteGlyph.tsx`: `lines=114 hex=[] numberOfLines=0 svg=0 bal=(0, 0, 0)`
  - `site_archetype_config.ts`: `lines=333 hex=[] numberOfLines=0 svg=0 bal=(0, 0, 0)`
  - `PtiloSiteHomeView.tsx`: `lines=655 hex=[] numberOfLines=0 svg=0 bal=(0, 0, 0)`
  - `DanbooruRealParity.tsx`: `lines=136 hex=[] numberOfLines=0 svg=0 bal=(0, 0, 0)`
  - `DanbooruRealParity.test.tsx`: `lines=115 hex=[] numberOfLines=0 svg=0 bal=(0, 0, 0)`

## 3. 边界与待宿主机验证

- **边界核对**：未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
- **宿主机待补跑**：
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline`
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real && nsh test DanbooruRealParity.test.tsx`（注：该独立 harness 的 `nsh.json` 需确保可解析 `nsh-m3@0.3.3` 或通过 `workbench` 联合运行）
- **AC #1 / AC #4 阻塞**：仍缺 `flutter_latest/danbooru/{desktop,mobile}/` 真实 Flutter 基线截图与 4-Panel `>= 95%` 像素比对。
