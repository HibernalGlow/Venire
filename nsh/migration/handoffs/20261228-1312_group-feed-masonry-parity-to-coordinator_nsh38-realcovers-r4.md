# NSH-38 真实离线缩略图复测与四联图量化差距（R4）

- **Task**: `【V28-NSH38-REALCOVERS-R4】` / `NSH-38`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 13:12 +08:00`
- **Status**: `PARTIAL`（已完成 `group_p0_masonry` 断言对齐、headless 截图重采与 `group_nsh38_feed_masonry_parity` 新四联图量化对比；`4/4` 单测与截图测试全部通过）

## 1. 本轮改动与新增文件（严格限定 2 个目录）

1. `nsh/migration/screenshots/group_p0_masonry/Masonry.test.tsx`
   - 同步更新与 R2 统一 Flutter 自适应列数规则（`<520:2, <840:3, <1180:4, <1520:5, >=1520:6`）冲突的旧断言：
     - `resolvePtiloWaterfallColumns({ width: 585, layoutMode: "masonry" })`: `2` → `3`
     - `resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry" })`: `8` → `6`
     - 移动端 `width: 625` 截图断言：`列数 2`（禁含 `列 3`）→ `列数 3`
2. 重新生成截图（已使用 `assets/FeedCardsShowcase_*.png` 离线缩略图 + `borderCurve: "continuous"`）：
   - `nsh/migration/screenshots/group_p0_masonry/nsh/masonry_desktop.png`（`2440×1956`, `1,142,160` bytes）
   - `nsh/migration/screenshots/group_p0_masonry/nsh/masonry_mobile.png`（`1250×1956`, `876,716` bytes）
3. `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/` 新增 R4 四联图：
   - `nsh38_masonry_realcovers_desktop_r4_4panel.png`
   - `nsh38_masonry_realcovers_mobile_r4_4panel.png`

## 2. 命令与退出码（`glow-air`）

| 命令 | 退出码 | 结果摘要 |
|---|---:|---|
| `nsh check --offline && nsh test --offline --target macos --headless`（`group_p0_masonry`） | `0` | `✓ No type errors in .`；`✓ 4 tests: 4 passed, 0 failed (1.7s)` |
| `compare_parity.py`（R4 桌面四联图） | `0` | `MAE=85.73, Match(<=12)=10.9%` |
| `compare_parity.py`（R4 移动四联图） | `0` | `MAE=80.06, Match(<=12)=14.0%` |

## 3. R4 vs R1 量化对比

| 对比组 | R1 | R4（真实离线缩略图） | 变化说明 |
|---|---:|---:|---|
| Masonry 桌面 vs Flutter `tab-recommend.png` | `MAE=82.92, Match(<=12)=9.7%` | `MAE=85.73, Match(<=12)=10.9%` | 像素命中率 `+1.2%`；但因双方封面素材不同且裸 harness 无侧栏/顶栏/排行榜，整体 `MAE` 仍高 |
| Masonry 移动 vs Flutter `tab-recommend.png` | `MAE=79.99, Match(<=12)=12.3%` | `MAE=80.06, Match(<=12)=14.0%` | 像素命中率 `+1.7%`；`625` 宽按 `<840` 显示 3 列，而 Flutter `585×1209` 基线为 2 列 |

## 4. 下一轮精确微调项

1. **高分辨率缩略图替换**：当前 `assets/FeedCardsShowcase_tag_{a,b,c}.png` 仅 `2.1–3.0 KB`，在瀑布流大卡片上出现明显像素阶梯；下一轮建议替换为更高分辨率的离线测试图（与 Flutter 侧同素材或同色域构图）。
2. **移动端列数断点核实**：Flutter `mobile/tab-recommend.png`（`585×1209` 物理像素）呈现 **2 列**（说明逻辑宽 `<520dp` 或 `cardMinWidthDp` 更宽），而 NSH 裸 harness `625px` 逻辑宽命中 `<840` 为 **3 列**。需在推荐页宿主/harness 明确传入逻辑视口宽度或 `densityOffset` / `cardMinWidthDp` 以锁定 2 列。
3. **补齐完整壳层同构对比**：`MasonryHarness.tsx` 仅含标题 + 瀑布流网格，缺少 Flutter 推荐页左侧 `NavigationRail`、顶部控制条、`今日排行榜` 卡片区与底部悬浮导航栏；若要冲刺 `Match(<=12) >= 95%`，需在完整页（`group_page_recommend`）或同素材/同构裁剪 ROI 上做 `compare_parity.py` 评估。

## 5. 边界核对

- **本轮改动/新增文件**：仅修改 `nsh/migration/screenshots/group_p0_masonry/Masonry.test.tsx` 并更新 `group_p0_masonry/nsh/*.png`、`group_nsh38_feed_masonry_parity/compare/*_r4_4panel.png`，及新增本 handoff 文件。
- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。
