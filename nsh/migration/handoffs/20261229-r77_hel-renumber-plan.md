# 20261229-r77_hel-renumber-plan — `backlog/tasks/` 重号卡片只读盘点与零冲突重编号方案

- **任务编号**: `V29-R77-HEL-RENUMBER-PLAN`
- **日期**: `2026-12-29`
- **状态**: `PLAN_READY`（只读盘点完成，**未修改任何任务卡、未触碰热点文件、未执行 `git commit`**）
- **基线验证**:
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`
  - 已关联目录：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
  - 只读盘点脚本 `exit_code: 0`

## 1. 全量编号占用与重号总览

`backlog/tasks/` 共 **82 个** `.md` 任务卡文件，编号范围 **`NSH-1`..`NSH-75` 无空号**（`82 - 75 = 7` 组完全重号，frontmatter `id` 与文件名前缀均碰撞）。

除任务指定的 6 组（`NSH-69/70/71` + 历史 `NSH-13/14/32`）外，本次全量扫描**额外发现 1 组历史重号：`NSH-37`**。

| 碰撞编号 | 轨道 A / 先建卡（建议保留原号） | 轨道 B / 后建卡（冲突方） | 状态 | 建议新编号 |
| --- | --- | --- | --- | --- |
| `NSH-69` | `nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md` (`2026-12-28 16:20`) | `nsh-69 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md` (`2026-12-29 00:05`) | To Do / To Do | Track B → **`NSH-76`** |
| `NSH-70` | `nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md` (`2026-12-28 16:20`) | `nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` (`2026-12-29 00:05`) | To Do / To Do | Track B → **`NSH-77`** |
| `NSH-71` | `nsh-71 - Rosier-架构对标性能验收-20-万索引-2-万图库-60FPS-超大图局部高清缩放.md` (`2026-12-28 16:20`) | `nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md` (`2026-12-29 00:05`) | To Do / To Do | Track B → **`NSH-78`** |
| `NSH-13` | `nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md` (`2026-12-27T14:32:28Z`) | `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md` (`2026-12-27T15:00:00Z`) | In Progress / In Progress | *可选* → `NSH-79`（建议冻结只读消歧） |
| `NSH-14` | `nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md` (`2026-12-27T14:32:28Z`) | `nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md` (`2026-12-27T15:00:00Z`) | In Progress / In Progress | *可选* → `NSH-80`（建议冻结只读消歧） |
| `NSH-32` | `nsh-32 - 修复-配置共享-直连原版-Rust-后端实时读写-freya-共享配置并修复推荐页自动刷新与-Tab-配置.md` (`2026-12-27T15:05:00Z`) | `nsh-32 - Wulfperl-Skwir-内嵌本地图库与阅读器侧栏-Tab.md` (`2026-12-27T15:10:00Z`) | Done / Done | *可选* → `NSH-81`（建议冻结只读消歧） |
| **`NSH-37`（额外发现）** | `nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md` (`2026-12-28T12:39:00Z`) | `nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md` (`2026-12-28T13:05:00Z`) | In Progress / In Progress | *可选* → `NSH-82`（建议冻结只读消歧） |

> **零冲突确认**：当前最大编号为 `NSH-75`，无任何任务卡使用 `NSH-76` 及以上编号，因此 **`NSH-76/77/78`**（及可选历史预留 `NSH-79..82`）全局零冲突。

## 2. 推荐方案：Track B → `NSH-76/77/78`（最小改动、零历史重写）

**保留理由**：
- `NSH-69/70/71` 轨道 A（Rosier 系列）创建于 `2026-12-28 16:20`，早于轨道 B（`2026-12-29 00:05`），且内部依赖闭环紧密（`70A -> 69A`、`71A -> 69A, 70A`），已有多份 `r71`/`r72`/`r74`/`r75` Neon handoff 引用 `NSH-69`/`NSH-70`（`69A`/`70A`）。
- 轨道 B 重编号为 **`NSH-76/77/78`** 后，仅需修改 **3 张任务卡文件（重命名 + frontmatter `id`/依赖）**；外部任务卡 `NSH-72..75` **无任何对 `69/70/71` 的依赖**，完全零波及。

### 2.1 受影响的任务卡文件名与 `dependencies` 变更清单

| 动作 | 原文件名 | 新文件名 | Frontmatter `id` 变更 | `dependencies` 变更 |
| --- | --- | --- | --- | --- |
| 重命名 + 改卡 | `backlog/tasks/nsh-69 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md` | `backlog/tasks/nsh-76 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md` | `NSH-69` → `NSH-76` | 保持 `['NSH-36', 'NSH-68']`（不变） |
| 重命名 + 改卡 | `backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` | `backlog/tasks/nsh-77 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` | `NSH-70` → `NSH-77` | `['NSH-36', 'NSH-69']` → **`['NSH-36', 'NSH-76']`** |
| 重命名 + 改卡 | `backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md` | `backlog/tasks/nsh-78 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md` | `NSH-71` → `NSH-78` | 保持 `['NSH-43', 'NSH-44', 'NSH-54', 'NSH-60']`（不变） |

**确认零波及的任务卡**：
- 轨道 A 三张卡（`NSH-69/70/71` Rosier 系列）：文件名、`id`、`dependencies`（`69A -> [NSH-60]`、`70A -> [NSH-61, NSH-69]`、`71A -> [NSH-64, NSH-69, NSH-70]`）全部**保持不变**。
- `NSH-72`（依赖 `NSH-60, NSH-61`）、`NSH-73`（依赖 `NSH-4, NSH-60, NSH-67`）、`NSH-74`（依赖 `NSH-60, NSH-61`）、`NSH-75`（依赖 `NSH-42, NSH-48, NSH-60`）：全部**零波及**。

## 3. Handoff 与 Ledger 引用清单（只读扫描结果）

共扫描 `nsh/migration/handoffs/` 下 **629 份** `.md` 文件及 `nsh/migration/ledger/`。

> **规则提醒**：按 `flutter-to-nsh-migration` 规范，`nsh/migration/handoffs/` 为 **append-only 文件信箱**，**不建议回改历史 handoff 文件名或正文**；执行重编号时只需在新 handoff 中登记 `旧号 -> 新号` 映射表即可。

### 3.1 `NSH-69`（命中 9 份 handoff）

| 文件 | 命中次数 | 出现 token | 归属判断 | 重编号后处置 |
| --- | ---: | --- | --- | --- |
| `20261229-r66_hel-git-commit.md` | 2 | `NSH-69` | 提交记录 `NSH-69..75` | 历史只读，不改 |
| `20261229-r68_hel-nsh69-71-audit.md` | 23 | `NSH-69`, `NSH69` | 盘点 A+B 双轨 | 历史只读，作为变更依据 |
| `20261229-r71_hel-git-commit.md` | 1 | `NSH69` | 归档提交记录 | 历史只读，不改 |
| `20261229-r71_neon-nsh69a-rosier.md` | 7 | `NSH-69`, `NSH69`, `NSH69A` | 轨道 A（保留） | 无需修改 |
| `20261229-r71_neon-nsh71b-qr-slice.md` | 1 | `NSH69` | 提及 `69` 背景 | 历史只读 |
| `20261229-r72_hel-git-commit.md` | 1 | `NSH69A` | 轨道 A 提交记录 | 无需修改 |
| `20261229-r72_neon-nsh70a-rosier.md` | 4 | `NSH-69`, `NSH69A` | 轨道 A（保留） | 无需修改 |
| `20261229-r74_neon-nsh69a-crate.md` | 7 | `NSH-69`, `NSH69A` | 轨道 A（保留） | 无需修改 |
| `20261229-r76_hel-git-commit.md` | 1 | `NSH69A` | 轨道 A 提交记录 | 无需修改 |

### 3.2 `NSH-70`（命中 4 份 handoff）

| 文件 | 命中次数 | 出现 token | 归属判断 | 重编号后处置 |
| --- | ---: | --- | --- | --- |
| `20261229-r68_hel-nsh69-71-audit.md` | 16 | `NSH-70` | 盘点 A+B 双轨 | 历史只读 |
| `20261229-r72_neon-nsh70a-rosier.md` | 8 | `NSH-70`, `NSH70A` | 轨道 A（保留） | 无需修改 |
| `20261229-r75_neon-nsh70a-planner.md` | 6 | `NSH-70`, `NSH70A` | 轨道 A（保留） | 无需修改 |
| `20261229-r76_hel-git-commit.md` | 1 | `NSH70A` | 轨道 A 提交记录 | 无需修改 |

### 3.3 `NSH-71`（命中 5 份 handoff）

| 文件 | 命中次数 | 出现 token | 归属判断 | 重编号后处置 |
| --- | ---: | --- | --- | --- |
| `20261229-r68_hel-nsh69-71-audit.md` | 13 | `NSH-71` | 盘点 A+B 双轨 | 历史只读 |
| `20261229-r71_neon-nsh71b-qr-slice.md` | 13 | `NSH-71`, `NSH71B` | **轨道 B**（新号 `NSH-78`） | 历史只读，后续新 handoff 引用 `NSH-78`（注明原 `NSH-71B`） |
| `20261229-r72_hel-git-commit.md` | 1 | `NSH71B` | 轨道 B 提交记录 | 历史只读 |
| `20261229-r74_neon-nsh71b-qr-impl.md` | 7 | `NSH-71`, `NSH71B` | **轨道 B**（新号 `NSH-78`） | 历史只读，后续新 handoff 引用 `NSH-78`（注明原 `NSH-71B`） |
| `20261229-r76_hel-git-commit.md` | 1 | `NSH71B` | 轨道 B 提交记录 | 历史只读 |

### 3.4 历史重号 `NSH-13 / 14 / 32` 及额外发现 `NSH-37`（引用面过大，建议冻结）

| 编号 | 依赖它的任务卡（frontmatter `dependencies`） | 正文引用任务卡 | 命中 handoff 数量（文件名命中） | 结论 |
| --- | --- | --- | --- | --- |
| `NSH-13` | `NSH-14`（双卡）、`NSH-15..31`（共 17 张多站点卡）、`NSH-32`（配置共享）、`NSH-35`（共 21 张卡） | `NSH-14`（双卡）、`NSH-15..30`、`NSH-32`、`NSH-37`（小组件） | **36 份**（13 份在文件名） | 引用面极大；建议保留现状、仅在汇总索引标注 `13-Freya` vs `13-Discover` |
| `NSH-14` | `NSH-15..31`（17 张多站点卡）、`NSH-35`（共 18 张卡） | `NSH-15..31` | **24 份**（2 份在文件名） | 多站点适配强依赖；建议标注 `14-MultiSite` vs `14-Recommend` |
| `NSH-32` | `NSH-35`, `NSH-42`, `NSH-54`, `NSH-55`, `NSH-56`, `NSH-58`, `NSH-66`（共 7 张卡） | `NSH-13`（迁移设置） | **36 份**（12 份在文件名） | 两张卡均已 `Done`；建议标注 `32-SharedCfg` vs `32-Skwir` |
| **`NSH-37`** | `NSH-67`（详情页动态色，指向动态色卡） | `NSH-39` | **34 份**（21 份在文件名） | 额外发现；建议标注 `37-DynColor` vs `37-WidgetBoard` |

`nsh/migration/ledger/` 扫描结果：**0 命中**（该目录下未检索到 `NSH-13/14/32/37/69/70/71` 文本引用）。

## 4. 下一步执行清单（待 coordinator 审批后执行）

1. **立即执行（低风险、零波及）**：按第 2.1 节重命名 3 张 Track B 任务卡并更新 `id` 与 `nsh-77` 的 `dependencies`（`NSH-69` → `NSH-76`）。
2. **可选收尾**：若希望 Backlog CLI 完全无重号警告，再安排独立任务将 `NSH-13-Discover` → `NSH-79`、`NSH-14-Recommend` → `NSH-80`、`NSH-32-Skwir` → `NSH-81`、`NSH-37-WidgetBoard` → `NSH-82`（因其未作为 17 张多站点卡/7 张配置共享卡/NSH-67 的依赖目标，改卡成本最低）。
3. **本任务约束复核**：未修改任何任务卡、未触碰 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/`、未执行 `git commit`。
