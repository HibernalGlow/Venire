# Handoff: NSH-21 AIBooru nsh-m3@0.3.3 Upgrade & Diagnostic Parity (R17)

- **Date**: 2026-12-28 15:22
- **Round**: `V28-NSH21-AIBOORU-R17`
- **From**: worker (`group-customization-systems`)
- **To**: coordinator
- **Status**: **`PARTIAL` / `BLOCKED`**（未标 `VERIFIED`：缺少真实 `flutter_latest/aibooru/` 基准截图；诊断对比远低于 95%）

## 改动文件清单

1. **修改** `nsh/migration/screenshots/group_aibooru/nsh.json`
   - 补齐 `"dependencies": { "nsh-m3": "0.3.3" }`（对齐 `group_kemono/nsh.json`）。
2. **修改** `nsh/migration/screenshots/group_aibooru/AibooruRealParity.tsx`
   - 外层包裹 `VenireExpressiveThemeProvider`（`preset="indigoNight"`），将原先裸 `<View role="button">` 替换为 `nsh-m3@0.3.3` 的 `Badge`、`Button`、`Card`、`Chip`。
   - 新增 AIBooru 专属状态条与错误态：
     - `Danbooru2 · AI` 徽章
     - `G / S / Q / E` 四级评级筛选 `Chip`（`testID="rating-filter-{G,S,Q,E}"`）
     - `HTTP 422 · tag_limit` 错误态横幅切换按钮与 `Card`（`testID="toggle-tag-limit"` / `testID="aibooru-tag-limit-banner"`）
     - 保留原有 `PtiloSiteHomeView`、`AIBOORU_SITE_PRESET`、`toggle-theme` 与 `toggle-compact` `testID`。
3. **修改** `nsh/migration/screenshots/group_aibooru/AibooruRealParity.test.tsx`
   - 新增 `Danbooru2 · AI` 断言、`rating-filter-Q` 筛选断言（仅保留 `concept art`，过滤 `cyber portrait · original`）及 `toggle-tag-limit`（`HTTP 422 · tag_limit` 横幅与 `nsh/aibooru_desktop_dark_tag_limit.png` 截图）。
4. **新增（诊断四联图，非真实 AIBooru 基线）**
   - `nsh/migration/screenshots/group_aibooru/compare/aibooru_vs_safebooru_ref_desktop_4panel.png`
   - `nsh/migration/screenshots/group_aibooru/compare/aibooru_vs_safebooru_ref_mobile_4panel.png`
5. **更新** `backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`
   - 记录 R17 `nsh-m3@0.3.3` 升级、状态用例与同原型 Safebooru 诊断对比结果，严格保持 `In Progress`（`PARTIAL` / `BLOCKED`）。

## 命令与退出码

- `compare_parity.py`（Safebooru 同原型诊断参考）：**`exit 0`**
  - `AIBooru vs Safebooru(Ref) Desktop`: **`MAE=29.13, Match(<=12)=53.7%`**
  - `AIBooru vs Safebooru(Ref) Mobile`: **`MAE=37.76, Match(<=12)=45.5%`**
- `date "+%Y%m%d-%H%M"` → `exit 0`（输出：`20261228-1522`）
- 注：首次误传 `--flutter` 参数返回 `exit 1`，随即改用位置参数重试并通过 `exit 0`。

## 阻塞项

1. **真实基准缺失**：`nsh/migration/screenshots/flutter_latest/aibooru/` 仍不存在，无法产出真实 AIBooru 4-Panel 对比。
2. **本机实测待跑**：当前默认 `PATH` 下无 `nsh` CLI，升级后的 `AibooruRealParity.{tsx,test.tsx}` 待在本机 / Zeron 环境运行 `nsh check --offline` 与 `nsh test --offline AibooruRealParity.test.tsx`。
3. **共享层待合入**：`PtiloSiteGlyph.tsx`（`_gSiteAibooru`）、`site_archetype_config.ts` 及移动端 `PtiloSiteHomeView.tsx` 溢出/卡片宽修复仍待 `coordinator` 合入。

## 约束遵守确认

- 仅修改 `nsh/migration/screenshots/group_aibooru/`、`backlog/tasks/nsh-21 - ...md` 与新增本只追加 handoff md。
- 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
