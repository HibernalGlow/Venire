# R43 Handoff — 四大 Booru（Konachan / Safebooru / Yande.re / Gelbooru）筛选 Chip 与分页按钮无障碍统一

- **任务编号**: `V28-IMPL-NSH18-22-A11Y-R43`
- **日期**: 2026-12-28
- **状态**: `STATIC_PASS`（未运行 `nsh check/build/test`，避免干扰共享 `.describe.lock` 并发进程，未标记为 `VERIFIED`）
- **边界遵守**: 未执行 `git commit`；未修改 `ledger/`、`App.tsx`、`theme.json`、`index.ts`、`vendor/`、`flutter/`

## 1. 统一核查与修复矩阵

| 目录 / 文件 | 行数 | `diff{()[]}` | 词法栈 | 筛选 `Chip` | 缺失 `a11y` | 分页 `Button` | 非边界 `a11y` |
|---|---:|---|---|---:|---:|---:|---:|
| `group_konachan/KonachanComponents.tsx` | 319 | `(0,0,0)` | `(0,0)` | 2 | **0** | 0 | **0** |
| `group_konachan/KonachanRealParity.tsx` | 711 | `(0,0,0)` | `(0,0)` | 5 | **0** | 2 | **0** |
| `group_safebooru/SafebooruComponents.tsx` | 390 | `(0,0,0)` | `(0,0)` | 1 | **0** | 2 | **0** |
| `group_safebooru/SafebooruRealParity.tsx` | 507 | `(0,0,0)` | `(0,0)` | 0 | **0** | 0 | **0** |
| `group_yandere/YandereRealParity.tsx` | 850 | `(0,0,0)` | `(0,0)` | 4 | **0** | 2 | **0**（本轮修复） |
| `group_gelbooru/GelbooruComponents.tsx` | 384 | `(0,0,0)` | `(0,0)` | 1 | **0** | 2 | **0**（本轮修复） |
| `group_gelbooru/GelbooruRealParity.tsx` | 475 | `(0,0,0)` | `(0,0)` | 0 | **0** | 0 | **0** |
| **合计** | — | 全部归零 | 全部归零 | **13** | **0** | **8** | **0** |

## 2. 本轮实作修改

1. **`group_yandere/YandereRealParity.tsx`**（L727–L750）
   - `yandere-page-prev`：`accessibilityLabel` 由静态 `"上一页"` 升级为 `safePage() <= 1 ? "上一页（已到首页）" : "上一页"`。
   - `yandere-page-next`：`accessibilityLabel` 由静态 `"下一页"` 升级为 `safePage() >= totalPages() ? "下一页（已到末页）" : "下一页"`。
2. **`group_gelbooru/GelbooruComponents.tsx`**（L268–L292）
   - `gelbooru-page-prev`：`accessibilityLabel` 由静态 `"上一页"` 升级为 `props.hasPrev ? "上一页" : "上一页（已到首页）"`。
   - `gelbooru-page-next`：`accessibilityLabel` 由静态 `"下一页"` 升级为 `props.hasNext ? "下一页" : "下一页（已到末页）"`。
3. **`group_konachan/` & `group_safebooru/`**：核查确认所有 `Chip` 与分页 `Button` 已具备边界感知 `accessibilityLabel`，无需重复改动。

## 3. 解锁后回归命令

```bash
for d in group_konachan group_safebooru group_yandere group_gelbooru; do
  (cd "nsh/migration/screenshots/$d" && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless)
done
```
