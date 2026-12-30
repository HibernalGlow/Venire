# R209/R210 Parity 诊断回执：group_kemono & group_p0_topcustom

- **范围**：纯截图盘点、基线匹配与 `compare_parity.py` 算法同构（`uv run --no-project --with pillow python`）诊断；**零源码改动**，未碰共享热点与 `done_queue.jsonl`。
- **结论**：
  - `group_p0_topcustom`：**14 PNG 全部已对齐**（`flutter/` 2 基线 + `nsh/` 6 截图 + `compare/` 6 张 4-Panel，均已生成；无 `flutter_latest/` 同名文件，基线实存于组内 `flutter/{desktop,mobile}.png`）。
  - `group_kemono`：**8 PNG 全为静态封面资源，0 张渲染截图、0 张 4-Panel，且 `flutter_latest/` 缺同构 Kemono 基线**（仅含 `anime_pictures`/`motion*`/`ptilo`/`realbooru`/`rule34`/`safebooru`/`wallhaven`）。

## 1. group_p0_topcustom（MAE / Match<=12px 汇总）

| 截图 | 分辨率 | MAE | Match (<=12px) | 基线 | 对应 4-Panel |
| --- | --- | ---: | ---: | --- | --- |
| `topcustom_desktop` | 1920x1210 | 18.09 | 57.1% | `flutter/desktop.png` | `compare/topcustom_desktop_4panel.png` |
| `topcustom_desktop_r5` | 1920x1210 | 7.53 | 88.6% | `flutter/desktop.png` | `compare/topcustom_desktop_r5_4panel.png` |
| `topcustom_desktop_r6` | 1920x1210 | **7.00** | **91.0%** | `flutter/desktop.png` | `compare/topcustom_desktop_r6_4panel.png` |
| `topcustom_mobile` | 586x1210 | 29.68 | 43.6% | `flutter/mobile.png` | `compare/topcustom_mobile_4panel.png` |
| `topcustom_mobile_r5` | 586x1210 | 22.17 | 64.6% | `flutter/mobile.png` | `compare/topcustom_mobile_r5_4panel.png` |
| `topcustom_mobile_r6` | 586x1210 | **22.28** | **66.1%** | `flutter/mobile.png` | `compare/topcustom_mobile_r6_4panel.png` |

## 2. group_kemono 现状（缺渲染截图与同构基线）

- 8 张 PNG：`assets/cover_{a,b,c,main}.png`（240x160 / 120x160 / 120x160 / 360x440 RGB）及其 `.nsh/out/assets/assets/` 副本，无任何页面截图。
- 阻塞 1：`group_kemono/nsh.json` 仍含 `"dependencies": { "nsh-m3": "0.3.3" }`（未切零依赖 `resolve.alias` shim）。
- 阻塞 2：`nsh/migration/screenshots/flutter_latest/` 下无 Kemono 真实基线，无法产出有效 4-Panel 与 MAE。

## 3. Top 5 视觉差异（基于 r6 4-Panel 肉眼 + 4x4 网格 MAE）

1. **移动端分段行未换行导致全局纵偏**（`mobile_r6` `y=906..1208` 区域 MAE 29.06–40.44）：Flutter 将 `Tab 样式`/`气泡摆位` 标签与右对齐胶囊分两行排布；NSH 挤在单行，导致下方 `默认右上角顶栏按钮组`、`连接形状 0/5` 与按钮行整体上移 ~70–100px。
2. **移动端顶栏标题与「恢复默认」裁切**（`mobile_r6` `y=0..302, x=146..292` MAE 30.72）：Flutter 显示 `虚拟顶部功...` 且完整保留 `恢复默认`；NSH 显示 `虚拟顶部功能区 (全...` 并把右侧 `恢复默认` 裁出视口。
3. **Flutter 移动端基线自带溢出红条**：`flutter/mobile.png` 在实时交互预览区 `Ptilo` 处存在红色 RenderFlex 溢出条，抬高了 `x=0..146` 区域的像素差异。
4. **图标集与预览动作语义不一致**（桌面/移动均可见）：预览卡内的图标序列、`气泡虚位` 前拖拽图标、重置图标及底部工具栏图标，Flutter 与 NSH 字形及排列不同。
5. **桌面端左侧 CJK 字体字重与轻微偏移**（`desktop_r6` 左列 `x=0..480` 全部排在 Top 4 差异区，MAE 10.51–17.60）：整体结构高度对齐（91.0%），残余差异集中在左列标题、说明文字及标签的字重/基线微偏（~2–4px）。

## 4. 后续建议

- `group_kemono`：先补充 Flutter 侧 Kemono 同构基线到 `flutter_latest/`，并将 `group_kemono/nsh.json` 迁至零依赖 shim 后再跑 `KemonoRealParity.test.tsx` / `KemonoM3Parity.test.tsx` 与 `compare_parity.py`。
- `group_p0_topcustom`：移动端优先对齐 `Tab 样式`/`气泡摆位` 两行布局与顶栏标题省略宽度，并重拍无 RenderFlex 溢出条的 `flutter/mobile.png` 基线。
