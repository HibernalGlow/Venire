# [V28-BIG-NSH18-22-BOORU-POLISH-R36] 四大 Booru 评级角标与分页交互统一

- **时间**: 2026-12-28T01:17:00-08:00
- **范围**: `NSH-18` Danbooru、`NSH-19` Yande.re、`NSH-20` Gelbooru、`NSH-22` Konachan
- **写域边界**: 仅修改 `group_gelbooru/GelbooruComponents.tsx`、`group_konachan/KonachanRealParity.tsx`、`group_yandere/YandereRealParity.tsx` 及新增本 handoff；未触碰共享热点文件（`App.tsx` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/` / `flutter/`），未执行 `git commit`。

## 1. 四大 Booru 评级角标 / 无障碍 / 分页矩阵

| 站点 | 评级角标语义配色 | 评级角标 `accessibilityLabel` | 排名角标 `accessibilityLabel` | 分页控件边界与语义 | 本轮动作 |
| --- | --- | --- | --- | --- | --- |
| **Danbooru** (`group_multisite_danbooru_real`) | 委托共享 `PtiloSiteHomeView` | 委托共享 `sites/` | 委托共享 `sites/` | `site-page-prev` / `site-page-next`（已在测试中覆盖） | 只读核查，不改共享组件 |
| **Yande.re** (`group_yandere`) | `ratingBadgeMeta` 动态 M3 roles | 已有 `badgeMeta.accessibilityLabel` | **原为 `idx + 1`，与分页显示序号不一致** → **已修正为 `(safePage() - 1) * PAGE_SIZE + idx + 1`** | `yandere-page-prev`/`next` 具备 `disabled` 边界与 `accessibilityLabel` | **最小修复**（`850` 行，`diff{()[]}=(0, 0, 0)`） |
| **Gelbooru** (`group_gelbooru`) | `resolveGelbooruRatingBadge`（含 `safe` → `general`） | **原缺失** → **已补齐 `ratingMeta.accessibilityLabel`** | **原缺失** → **已补齐 `排名第 ${props.rankIndex + 1}`** | `gelbooru-page-prev`/`next` 具备 `disabled`；**已补齐 `gelbooru-page-indicator` `accessibilityLabel`** | **最小修复**（`384` 行，`diff{()[]}=(0, 0, 0)`） |
| **Konachan** (`group_konachan`) | **原固定 `secondaryContainer`** → **已统一为 `E→errorContainer`、`Q→tertiaryContainer`、`G/S→secondaryContainer` 高对比语义 roles** | 已有 `评级 ${item.ratingBadge}` | **原缺失** → **已补齐 `排名第 ${startIdx + idx + 1}`** | `konachan-page-prev`/`next` 具备 `disabled` 边界与 `accessibilityLabel` | **最小修复**（`621` 行，`diff{()[]}=(0, 0, 0)`） |

## 2. 验证状态与解锁命令

全部 3 个修改文件均 `<= 1000` 行，括号平衡 `diff{()[]}=(0, 0, 0)`，零新增硬编码 hex 与 `numberOfLines`。因共享 `nsh` 锁竞争未在 R36 重跑无头测试（不标 `VERIFIED`），锁释放后可执行：

```bash
cd nsh/migration/screenshots/group_yandere && nsh check --offline && nsh test --offline --target macos --headless YandereRealParity.test.tsx
cd nsh/migration/screenshots/group_gelbooru && nsh check --offline && nsh test --offline --target macos --headless GelbooruRealParity.test.tsx
cd nsh/migration/screenshots/group_konachan && nsh check --offline && nsh test --offline --target macos --headless KonachanRealParity.test.tsx
```
