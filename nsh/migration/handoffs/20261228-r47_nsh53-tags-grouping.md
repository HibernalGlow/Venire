# [V28-NSH53-TAGS-GROUPING-R47] 详情页标签分组完整复原交接

- **日期**: 2026-12-28
- **任务包**: `V28-NSH53-TAGS-GROUPING-R47`（`NSH-53`）
- **参照源码（只读）**:
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart`
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart`
- **新增文件**:
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.tsx`（665 行）
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.test.tsx`（102 行）
- **状态**: 组件实现与单元测试编写完成、静态审计通过；宿主机离线/无 `node` 路径且 Zeron IPC 未监听，**未标记为 `VERIFIED`**

## 1. 功能复原清单

- **标签分类自动分组（人物 / 作品 / 风格 / 属性 / 其他）**：
  - 导出 `TAG_GROUP_ORDER`（`["character", "work", "style", "attribute", "other"]`）与 `TAG_GROUP_LABELS`（`人物` / `作品` / `风格` / `属性` / `其他`）。
  - `classifyTagCategory` 将显式 `category` 与词典 `categoryTokens`（`character`/`person` → 人物；`copyright`/`anime`/`manga`/`novel`/`game`/`doujin`/`figure`/`original` → 作品；`artist`/`design`/`art`/`music`/`style` → 风格；`meta`/`event`/`quote`/`attribute` → 属性；其余 → 其他）规范映射。
  - `groupDetailTags` 完成去重（大小写与 `#` 前缀不敏感）、分组排序及组内三态优先级排序（`favorite > blocked > normal`）。
- **分组标题折叠/展开**：支持单组点击折叠/展开（`toggleGroupCollapsed` + `localCollapsedGroups`），以及顶部卡片级「收起/展开」与「按分类/平铺」切换。
- **喜爱标签高亮**：喜爱标签使用 `tertiaryContainer`/`onTertiaryContainer`、`heart` 图标与 18/12 圆角形变；屏蔽标签使用 `errorContainer`/`onErrorContainer`、`error` 描边与 5/3 圆角；普通标签使用 `surfaceContainerHigh`/`onSurfaceVariant`（选中态切 `primaryContainer`）。
- **原语 / 译名切换**：`resolveTagDisplayLabel` + 顶部 `detail-tags-lang-toggle` 按钮切换 `translated`（「译名」）与 `original`（「原语」），缺失译名时安全回退原语。
- **选中筛选状态**：`toggleSelectedTag` + 受控/非受控 `selectedTags`，头部徽标实时显示 `selected/total`，底部操作条支持合并搜索、批量收藏、批量屏蔽、批量复制。
- **点击复制气泡提示与清空按钮**：点击标签即触发复制回调并展示可关闭的 `detail-tags-copy-toast` 气泡提示（`已复制「...」`）；存在选中项时显示 `detail-tags-clear-btn`（「清空」）重置筛选状态与反馈。
- **单元测试 (`PtiloDetailTagGroups.test.tsx`)**：覆盖 5 大分类顺序与中文标签、token 映射、去重与 `favorite > blocked > normal` 排序、原语/译名切换、不可变 Set 折叠/选中状态更新、以及组件无 `numberOfLines`/`<svg>` 约束。

## 2. 校验与阻塞说明

1. **静态合规审计**（`python3` 脚本，exit code `0`）：
   - `PtiloDetailTagGroups.tsx`：`665L`、`hex=0`、`svg=False`、`nol=False`、`badKey=False`、`bal=(b=0,p=0)`（全部使用 `nsh-m3@0.3.3` + `useVenireExpressiveTheme()` + `VenireGlyph`）。
   - `PtiloDetailTagGroups.test.tsx`：`102L`、`hex=0`、`badKey=False`、`bal=(b=0,p=0)`（审计输出 `svg=True nol=True` 系 `not.toContain("<svg")` 与 `not.toContain("numberOfLines")` 负向断言文本）。
2. **`npx tsc --noEmit -p nsh/workbench/tsconfig.json`**：
   - **未执行成功**：`nsh/node_modules/.bin/tsc` 不存在；`/opt/homebrew/bin/npx --offline tsc ...` 报 `env: node: No such file or directory`（沙箱默认 `PATH` 缺失 `node`）。需在具备 `node`/`tsc` 的宿主机补跑。
3. **Zeron CLI 状态**：
   - `/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`，本轮未执行 `nsh test` 截图或 `compare_parity.py` 四联图。

## 3. 约束遵守

- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未重命名或改动任何 `.gen.ts` 绑定文件，未执行 `git commit`。
