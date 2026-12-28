# NSH-40 页面内联 `<svg>` / `makeArtGradientUri` / `numberOfLines` 修复报告（R2）

- **任务卡**: `backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`
- **轮次**: `[V28-NSH40-SVG-PAGES-R2]`
- **写域遵守**: 仅修改以下 3 个页面文件与本新增只追加 handoff md；**未修改** `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；**未执行** `git commit`。
- **结论状态**: `PARTIAL`（3 个目标页面内联 `<svg>`、`data:image/svg+xml`、`makeArtGradientUri` 及无效 `style={{ numberOfLines }}` 已全部清零；受限于 sandbox 下 `venire-ptilo-native` offline 依赖解析与 Zeron IPC / XPC 阻塞，未能跑通 `nsh check --offline` 与 `App.test.tsx` 运行时回归，未标 `VERIFIED`）。

---

## 1. 改动文件与明细

### 1.1 `nsh/workbench/pages/PtiloDiscoverPage.tsx`
- 新增导入 `nsh-m3/icons/rounded`（全部 18 个导出名均已对本机 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 核验为 `OK`）：
  `APPS`, `ARROW_BACK`, `AUTO_AWESOME`, `BOOKMARK`, `CHECK`, `CHEVRON_RIGHT`, `EXPLORE`, `FAVORITE`, `LAYERS`, `LEADERBOARD`, `MORE_VERT`, `PERSON`, `PLAY_ARROW`, `REFRESH`, `SCHEDULE`, `SEARCH`, `SETTINGS`, `TUNE`。
- `DISCOVER_ICON_SVGS` 中 18 处原始 `<svg xmlns="...">` 字符串全部替换为上述 `nsh-m3/icons/rounded` 常量（含原 L203 Heart SVG → `FAVORITE`）。
- 清理全部 12 处 `style={{ numberOfLines }}` 无效样式属性。

### 1.2 `nsh/workbench/pages/PtiloRecommendPage.tsx`
- 新增导入 `nsh-m3/icons/rounded`（全部 11 个导出名均核验为 `OK`）：
  `AUTO_AWESOME`, `FAVORITE`, `FILTER_LIST`, `FORMAT_LIST_BULLETED`, `GRID_VIEW`, `HISTORY`, `LABEL`, `MORE_HORIZ`, `REFRESH`, `SEARCH`, `WARNING`。
- `M3_ICONS` 中 11 处原始 `<svg xmlns="...">` 字符串全部替换为上述常量（含原 L230 Heart SVG → `FAVORITE`）。
- 删除 `makeArtGradientUri`（原 L249/L259 `data:image/svg+xml;utf8,...` 生成函数）并将 `DEFAULT_FALLBACK_COVERS` 置为空数组 `[]`；热门标签卡片无封面时改为主题语义色 `<View>` + `<Canvas>` 线性渐变表面（`TAG_SEED_COLORS[tag.family] ?? palette().primary` → `palette().surfaceContainerLow`）。
- 清理全部 8 处 `style={{ numberOfLines }}` 无效样式属性。

### 1.3 `nsh/workbench/pages/PtiloMePage.tsx`
- 新增导入 `nsh-m3/icons/rounded`（全部 10 个导出名均核验为 `OK`）：
  `BOOKMARK`, `CHEVRON_LEFT`, `CHEVRON_RIGHT`, `FOLDER`, `HISTORY`, `LANGUAGE`, `PERSON`, `SCHEDULE`, `SETTINGS`, `SWAP_HORIZ`。
- `ME_ICON_SVG` 中 10 处原始 `<svg xmlns="...">` 字符串全部替换为上述常量，并更新注释。

---

## 2. 校验结果与退出码

| 命令 / 校验 | 退出码 | 结果 |
| --- | ---: | --- |
| Python 核验 `nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 29 个导出名 | `0` | 全部 `OK` |
| Python 检查 `nsh/workbench/.nsh/types/nsh-m3` | `0` | 确认存在 `['icons', 'icons.d.ts']` |
| Python 批量精确替换 3 个页面 | `0` | 3 个文件均 `OK`（全部 `assert` 通过） |
| Python 静态回查 3 个页面 | `0` | `<svg`: `False`、`data:image/svg`: `False`、`makeArtGradientUri`: `False`、`numberOfLines`: `False`、`from "nsh-m3/icons/rounded"`: `True` |
| `nsh check --offline`（带 `CARGO_HOME=/Users/glow/.cargo` 与 Homebrew Rust） | `1` | 阻塞在 `venire-ptilo-native` 离线缺少 `libc`（非本次 3 个 TSX 文件报错） |
| `tsc --noEmit` | 未执行 | `TSC_NOT_IN_PATH` |

---

## 3. 剩余工作与阻塞

1. 宿主环境恢复后，请在 `nsh/workbench` 跑 `nsh check --offline`（或带可用 cargo 缓存）及 `App.test.tsx`，确认 `warn svg: unsupported source` 与 Heart SVG 警告已从这 3 个页面清零。
2. 仓库内其余 5 个内联 SVG 文件（`ConnectedButtonGroup.tsx`、`VenireControlDial.tsx`、`VenireTriCheckbox.tsx`、`VenireExpressiveAvatar.tsx`、`VenireNonModalSideDrawer.tsx`，共 16 处）不在本轮 3 文件白名单内，待下一轮按写域认领后继续清零。
