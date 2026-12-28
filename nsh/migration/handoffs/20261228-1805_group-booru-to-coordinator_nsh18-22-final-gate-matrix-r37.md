# [V28-BIG-NSH18-22-MATRIX-R37] 4 大 Booru 站点最终门禁与基线总表

- **时间**: 2026-12-28T01:22:00-08:00
- **范围**: `NSH-18` Danbooru、`NSH-19` Yande.re、`NSH-20` Gelbooru、`NSH-22` Konachan
- **写域边界**: 只读门禁核查 + 新增本 handoff；未修改 `ledger/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 代码门禁与截图基线总表

| 任务 / 站点 | `nsh-m3` | 最大行数 | 括号平衡 | UI 硬编码 hex | `numberOfLines=` | 真实 `<svg>` | `accessibilityLabel` | 测试数 | `nsh/` PNG | `harness/flutter/` | `compare/` | `flutter_latest/<site>/` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `NSH-18` Danbooru (`group_multisite_danbooru_real`) | `0.3.3` | 136 | `(0,0,0)` | **0** | **0** | **0** | 4（另委托 `sites/`） | 1 | 4 | 0 | 0 | **0** |
| `NSH-19` Yande.re (`group_yandere`) | `0.3.3` | 850 | `(0,0,0)` | **0**（1 处品牌 seed `#B83254`） | **0** | **0** | 45 | 1 | 6 | 0 | 0 | **0** |
| `NSH-20` Gelbooru (`group_gelbooru`) | `0.3.3` | 475 | `(0,0,0)` | **0**（2 处品牌 seed/注释 `#0E7490`） | **0** | **0**（L8 为注释） | 59 | 2 | 5 | 0 | 2 | **0** |
| `NSH-22` Konachan (`group_konachan`) | `0.3.3` | 621 | `(0,0,0)` | **0**（seed `#8B4F9E` + 测试 ID `#375201`） | **0** | **0**（L8 为注释） | 47 | 4 | 0 | 0 | 0 | **0** |

> 评级角标与分页边界已在 R36 完成最小对齐修复（Yande.re 分页排名无障碍序号修正、Gelbooru 评级/排名/分页指示器 `accessibilityLabel` 补齐、Konachan 评级角标高对比语义 M3 roles + 排名角标 `accessibilityLabel`）。

## 2. 基线缺口与结论

- **代码门禁**：4 站点全部通过静态门禁（依赖均为 `nsh-m3@0.3.3`、单文件 `<= 850` 行、括号全平衡、UI 层 0 硬编码 hex / 0 `numberOfLines=` / 0 内联 `<svg>`）。
- **截图与基线缺口**：
  - `NSH-22` Konachan 为 **P0 缺图**（`nsh/` 0 PNG + 基线 0 PNG）。
  - 4 站点在 `harness/flutter/` 与 `flutter_latest/<site>/` 均为 **0 PNG**。
  - 在补齐同尺寸真实 Flutter 基线与四联图 `MAE` / `Match(<=12)` 前，4 站点均保持非 `VERIFIED`。

## 3. 解锁后执行命令

```bash
cd nsh/migration/screenshots/group_multisite_danbooru_real && nsh check --offline && nsh test --offline --target macos --headless DanbooruRealParity.test.tsx
cd nsh/migration/screenshots/group_yandere && nsh check --offline && nsh test --offline --target macos --headless YandereRealParity.test.tsx
cd nsh/migration/screenshots/group_gelbooru && nsh check --offline && nsh test --offline --target macos --headless GelbooruRealParity.test.tsx
cd nsh/migration/screenshots/group_konachan && nsh check --offline && nsh test --offline --target macos --headless KonachanRealParity.test.tsx
```
