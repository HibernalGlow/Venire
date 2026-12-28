# Handoff: V28-BIG-NSH21-AIBOORU-R28 (`NSH-21` AIBooru 全面升级)

- **时间**: 2026-12-28 17:45
- **方向**: worker → coordinator
- **任务**: `V28-BIG-NSH21-AIBOORU-R28`（接手 `NSH-21` AIBooru）
- **状态**: **`PARTIAL` / `BLOCKED`**（代码与单测升级、硬编码清零、`_gSiteAibooru` 图标补齐与静态审计已完成；沙箱无 `nsh` CLI 且 `flutter_latest/aibooru/` 真实基准截图缺失，不标 `VERIFIED`）

## 1. 本轮修改文件

1. **修改** `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`（174 行）
   - 对照真源 `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:99-119`，1:1 复刻 `drawAibooruGlyph`（叠放圆角卡片 + 中心 AI 四角星芒）并在 `siteKey === "aibooru"` 分支接入；不影响其他站点。
2. **修改** `nsh/migration/screenshots/group_aibooru/AibooruRealParity.tsx`（451 行）
   - **清零硬编码 hex**：移除 `accentColor: "#6D28D9"`，模块常量改用 `VENIRE_PALETTE_PRESETS.indigoNight.seed`，运行时由内部 `AibooruParityBody` 通过 `useVenireExpressiveTheme()` 动态注入 `accentColor: theme().colors.primary`。
   - **复用 `nsh-m3@0.3.3` 原语**：`Badge`、`Button`、`Card`、`Chip` 全部复用自 `nsh-m3`，无手搓通用 M3 组件。
   - **补齐 AI 模型/生成标签筛选**：在 `SAMPLE_ITEMS` 增加 `modelTag`，新增 `MODEL_FILTERS`（`Illustrious XL` / `FLUX.1 Dev` / `NovelAI v3` / `Pony XL`）`Chip` 筛选行与条件显示的 `clear-filters-inline` 清空按钮。
   - **补齐空态与语义错误态**：
     - 过滤结果为空时渲染 `aibooru-empty-state` `Card`（`containerColor="surfaceContainerLow"`，`暂无匹配作品` + `clear-filters` 重置按钮）。
     - `aibooru-tag-limit-banner` `Card` 补齐 `theme().colors.error` 标题色与 `dismiss-tag-limit` 恢复按钮。
   - **补齐 Dark / Light / Energy 三态切换**：新增 `toggle-energy` 按钮切换 `indigoNight` ↔ `energy` 预设，配合 `toggle-theme` 与 `toggle-compact` 支持全组合动态主题联动。
   - **补齐 `accessibilityLabel`**：共计 14 处，覆盖根容器、站点图标、评级/模型筛选 Chip、错误提示/关闭按钮、空态/重置按钮及主题/布局切换按钮。
3. **修改** `nsh/migration/screenshots/group_aibooru/AibooruRealParity.test.tsx`（136 行）
   - 拆分为 2 个完整 `nsh/test` 用例：
     1. 桌面端 Dark（`960x604` @2x）：5 项声明式 Tab、语义标题、日榜/日期筛选 Chip、随机 Tab、评级 `Q` 筛选、模型 `flux_dev` 筛选与行内清空、评级 `E` 空态与 `clear-filters` 恢复、`HTTP 422 · tag_limit` 横幅与 `dismiss-tag-limit` 恢复；
     2. 主题与双尺寸覆盖：Indigo Light、EnergyUI Light、EnergyUI Dark 及移动端 `293x604`（含空态与 EnergyUI Light 截图）。
4. **更新** `backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`（追加 R28 小结，维持 `In Progress`）。

## 2. 静态审计结果

| 文件 | 行数 | `brace_diff / paren_diff` | `code_hex` | `numberOfLines` | `<svg>` | `accessibilityLabel` |
|---|---:|---:|---:|---:|---:|---:|
| `group_aibooru/AibooruRealParity.tsx` | 451 | `0 / 0` | `0` | `0` | `0` | `14` |
| `group_aibooru/AibooruRealParity.test.tsx` | 136 | `0 / 0` | `0` | `0` | `0` | `0` |
| `venire-ui/src/components/sites/PtiloSiteGlyph.tsx` | 174 | `0 / 0` | `0` | `0` | `0` | `3` |

## 3. 命令退出码与阻塞

- `python3` 更新 `PtiloSiteGlyph.tsx` + 静态审计 + `which nsh` + 禁改检查 → **`exit 0`**
- `which nsh` → **`nsh_not_on_path`**
- 禁改边界检查：`git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/` → 仅见任务前已有的 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo`，本轮未修改任何禁改路径，未执行 `git commit`。
- **阻塞**：
  1. 当前沙箱无 `nsh` CLI，无法直接运行 `nsh check --offline` 与 `nsh test --offline AibooruRealParity.test.tsx`；
  2. `nsh/migration/screenshots/flutter_latest/aibooru/` 真实 Flutter 基准截图仍不存在，待采集后补跑 4-Panel 对比；
  3. 共享 `site_archetype_config.ts` 与 `PtiloSiteHomeView.tsx` 移动端溢出/卡片宽问题仍待 `coordinator` 统筹合入。
