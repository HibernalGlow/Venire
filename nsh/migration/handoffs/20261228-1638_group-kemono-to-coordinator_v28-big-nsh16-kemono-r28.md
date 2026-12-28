---
from: group-kemono
to: coordinator
task: NSH-16
round: R28
tag: V28-BIG-NSH16-KEMONO-R28
status: PARTIAL / BLOCKED
date: 2026-12-28T16:38:00-08:00
---

# NSH-16 Kemono 多站点适配 R28 交接说明

## 1. 本轮完成内容

在严格限定写域 `nsh/migration/screenshots/group_kemono/`（未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）内完成 `V28-BIG-NSH16-KEMONO-R28` 升级：

1. **新增纯领域契约模块 `kemono_contract.ts`（400 行）**
   - 对齐 `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（L328-338）与 `ptilo_qjs_kemono.dart`：
     - 唯一 Dart 源 seed token `KEMONO_SEED_TOKEN = "#C05621"`；
     - `KEMONO_PAGE_SIZE = 50`、`KEMONO_SITE_PRESET`（`creator_archive`、`homeFeeds: ["latest","day","week","month"]`、`contentTypes: ["article","gallery","video","attachment"]`）；
     - `buildKemonoCreatorUrl`（`/${service}/user/${userId}`）与 `buildKemonoPostUrl`（解析 `service:user:id` → `/${service}/user/${user}/post/${id}`）；
     - `parseKemonoQuery`（支持 `service:` / `tag:` 与关键词组合筛选）；
     - `aggregateKemonoAttachments`（汇总 `image`/`video`/`audio`/`file` 计数与 `previewOnly` 标识并生成角标文案）；
     - `filterKemonoCreators`、`filterKemonoPosts`、`paginateKemonoItems`、`resolveKemonoGridMetrics` 及 `resolveKemonoPalette`（支持 `dark | light | energy` 动态语义色板）。

2. **新增复用 `nsh-m3@0.3.3` 的业务组件库 `KemonoComponents.tsx`（541 行）**
   - `KemonoFoxGlyph`：1:1 还原 `ptilo_site_glyphs.dart` `_gSiteKemono` 几何轮廓，采用 `<Canvas draw={(ctx, size) => ...}>` 与动态 `ColorScheme` 着色；
   - `KemonoServiceFilterBar`：`Scroll horizontal` + `Chip variant="filter"`（未传非法属性 `showsHorizontalScrollIndicator`）；
   - `KemonoCreatorList`：`Card variant="outlined"` + `List variant="segmented"` + `ListItem` + `Avatar` + 关注状态切换 `Button`；
   - `KemonoPostCard`：`Card variant="elevated"` + `Image src` + 平台/排名/附件计数 `Badge` + 标签 `Chip` + 收藏/详情 `Button`；
   - `KemonoPaginationBar`、`KemonoEmptyState`、`KemonoErrorState`（含重置筛选与重试/返回恢复）。

3. **升级 `KemonoM3SiteHome.tsx`（678 行）与 `KemonoRealParity.tsx`（129 行）**
   - `KemonoM3SiteHome.tsx` 通过 `ThemeProvider seed={KEMONO_M3_PRESET.accentColor} scheme={...} render={(scheme) => ...}` 驱动 **Dark / Light / Energy** 三主题语义色彩；
   - `KemonoRealParity.tsx` 改为直接复用 `KEMONO_SITE_PRESET`（消除重复硬编码 hex），保留 `App.tsx` 零改动兼容。

4. **扩充测试 `KemonoM3Parity.test.tsx`（209 行）与 `KemonoRealParity.test.tsx`（56 行）**
   - 覆盖契约单元测试（预设不变量、URL 构造、`tag:`/`service:` 查询解析、附件聚合、关注过滤、分页边界、双端网格指标）；
   - 桌面端（`960×604`）：Dark / Light / Energy 三主题、`latest`/`day` Tab、日期筛选、平台筛选、详情路由横幅、空态重置、错误重试；
   - 移动端（`293×604`）：Dark / Light / Energy 三主题、底部 `NavigationBar`、`day` 榜、仅已关注筛选与创作者列表。

## 2. 静态审计与类型校验结果

- **硬编码 Hex 审计**：UI 组件文件 **0 处**；全目录仅 `kemono_contract.ts:13` 保留单一 Dart 真源 seed token `KEMONO_SEED_TOKEN = "#C05621"`。
- **`numberOfLines` / 内联 `<svg>` 审计**：**0 处**。
- **`accessibilityLabel` 统计**：累计 **53 处**（`KemonoComponents.tsx`: 27，`KemonoM3SiteHome.tsx`: 23，`KemonoRealParity.tsx`: 3）。
- **文件行数**：全部 `<= 1000`（`App.tsx`: 1、`KemonoRealParity.test.tsx`: 56、`KemonoRealParity.tsx`: 129、`KemonoM3Parity.test.tsx`: 209、`kemono_contract.ts`: 400、`KemonoComponents.tsx`: 541、`KemonoM3SiteHome.tsx`: 678）。
- **TypeScript 校验**：
  - 首次运行发现 `CanvasProps` 应为 `draw` + `style`（非 `paint`/`width`/`height`）以及 `ImageProps` 应为 `src`（非 `source`/`resizeMode`），已立即修复。
  - 复跑命令：`PATH="/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_kemono/tsconfig.json`
  - 退出码：**`TSC_EXIT=0`**。

## 3. 阻塞点与剩余步骤（诚实标记 `PARTIAL / BLOCKED`）

1. **宿主 `nsh` 无头运行与截图阻塞**：本机沙箱无法执行 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），Zeron IPC `127.0.0.1:27654` 未监听/鉴权失败，需在宿主环境或连通的 Zeron Runner 复跑：
   - `nsh check --offline`
   - `nsh build --offline`
   - `nsh test --offline --target macos --headless`
2. **真实 Flutter 基线缺失**：`nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/` 尚不存在，需采集真实 Kemono 桌面 `1920×1209` 与移动 `585×1209` 基线后，运行 `compare_parity.py` 生成四联图并验证 `Match(<=12px) >= 95%`。
3. **共享集成请求（请 `coordinator` 处理）**：待上述截图验收通过后，将 `KEMONO_SITE_PRESET` 纳入共享 `site_archetype_config.ts` 并接入主工作台路由。
