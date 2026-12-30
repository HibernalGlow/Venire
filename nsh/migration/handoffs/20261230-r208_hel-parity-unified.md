# V29-R208-HEL-PARITY-UNIFIED 回执

- **日期**: 2026-12-30
- **任务**: `nsh/migration/screenshots/group_unified/` 4-Panel 补齐与视觉诊断（纯诊断，零源码改动）
- **目录盘点**: 共 **12 PNG**（`nsh/` 4 张渲染图 + `assets/` 4 张占位封面 + `.nsh/out/assets/assets/` 4 张构建副本）；`flutter/` 为空（**0** 个同构基线）；`compare/` 原为空。

## 基线匹配与缺失说明

- **缺同构全页 Flutter 基线**: 检索 `flutter_latest/` 及全 `screenshots/`，未找到 `1920x1209`（桌面深/浅）或 `585x1209`（移动深）的完整 Unified 壳层真实 Flutter 基线。
- `flutter_latest/ptilo_search_energy_dark_unified.png`（`1920x400`）仅含搜索条与「跨源统一 / MD5 去重」药丸（`compare/ptilo_search_energy_dark_unified_compare.png` 已存在），不能替代完整 Unified 页面基线。
- 下列 4-Panel 均以 `flutter_latest/ptilo/{desktop,mobile}/hub-0.png` 及搜索条带作为 **NON-ISO 参考代理**，仅用于留档与差异定位，**不代表真实同构还原度**。

## 4-Panel 产出与指标（`group_unified/compare/`）

| 对比文件 | NSH 尺寸 | 参考基线（NON-ISO） | MAE | Match(`<=12`) |
|---|---|---|---|---|
| `proxy_unified_desktop_dark_latest_vs_hub0.png` | `1920x1208` | `ptilo/desktop/hub-0.png` (`1920x1209`) | 69.09 | 25.8% |
| `proxy_unified_desktop_dark_score_vs_hub0.png` | `1920x1208` | `ptilo/desktop/hub-0.png` (`1920x1209`) | 69.45 | 25.8% |
| `proxy_unified_desktop_dark_latest_vs_search_strip.png` | `1920x1208` | `ptilo_search_energy_dark_unified.png` (`1920x400`) | 46.58 | 3.9% |
| `proxy_unified_mobile_dark_latest_vs_hub0.png` | `586x1208` | `ptilo/mobile/hub-0.png` | 68.33 | 25.7% |

> `unified_desktop_light_latest.png`（`1920x1208`）无浅色同构或近似 `hub-0` 基线，未强行凑对比。

## Top 5 视觉与结构差异

1. **内容密度与页面语义不一致**：NSH 仅渲染 4 张单行卡片（下半屏大片空白），缺 Flutter `hub-0` 的 5 列高密度瀑布流与底部快捷中枢。
2. **移动端底部遮挡与导航裁切**：`unified_mobile_dark_latest.png` 中底部 `跨源统一 · all_prisma | MD5 去重: 开` 浮条压住第 2 张卡片作者与收藏按钮；底部 `NavigationBar` 左右首尾项（「首页」「我的」）溢出被裁切。
3. **左侧导航栏风格偏移**：NSH 为带文字标签宽侧栏 + 紫蓝色圆角方形徽标；Flutter 为紧凑图标轨 + Sage 绿底 `p` 标识及底部头像/控制项。
4. **顶栏与筛选条缺失**：NSH 仅含「最新 / 最高分」与「搜索 / 瀑布流」，缺少 Flutter 的媒介类型筛选条（全部/插画/漫画/动图/小说）及结果计数。
5. **低清占位封面与色带锯齿**：`assets/cover_*.png` 放大后呈明显像素锯齿与色带；且 `dark_score` 状态栏显示 `MD5 去重: 关`（`dark_latest` 为开），卡片排序未见差异。

## 后续建议

- 优先在宿主机采齐真实 Flutter Unified 桌面（`1920x1209` 深/浅）与移动（`585x1209` 深）基线落入 `group_unified/flutter/` 后重跑 `compare_parity.py`。
- 同步排查 `group_unified` 移动端底部 `NavigationBar` 宽度溢出与浮条 z-index/padding 遮挡问题（本次未改源码）。
