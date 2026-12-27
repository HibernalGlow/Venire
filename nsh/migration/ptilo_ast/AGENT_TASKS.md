# Ptilo 并行迁移

每个 Agent 领取一个字母。主负责人管理生成器、共享组件、工作台入口、NSH 原生扩展、Rust 链路和最终集成。下列数量按 Dart 源文件计，每个文件只归一个组。已实现的组件归原 Dart 所在组，排行榜徽章兼容层由主负责人维护。

原始 A–H 索引共 307 个文件，目录分组仅供定位，实际写入权限以以下排除规则为准。图片详情页完整调用链由已有 Agent 独占。所有组只读该链，从打开图片的入口、路由、PtiloBentoDetailView、PtiloIllustInspectorPane 到布局与模式、图片交互与转场、动图、弹幕、工具栏、卡片、画师标记、标签、翻译、评论、相关推荐、下载反馈、状态、回调、RPC、适配器和相关测试均不得改动。跨组共享或归属不明的文件只读，记录交接。

## 获取自己的文件

在 nsh/migration/ptilo_ast 下执行。首次缺少 out 时由主负责人运行 ./generate.sh 和 python3 check_targets.py。并行时所有人只读该索引，新工作树单独生成。

```sh
python3 - A <<'PY'
import json, sys
rows = json.load(open("out/agent-files.json"))
for row in sorted(rows, key=lambda x: x["status"].get("unresolved", 0)):
    if row["group"] == "B" and not row["source"].split("/")[-1].startswith(("ptilo_artist_workspace", "ptilo_artist_novel_", "ptilo_artist_manga_", "ptilo_manga_series_", "ptilo_novel_", "ptilo_detail_novel_", "ptilo_detail_live_", "ptilo_live_detail_")):
        continue  # B 只列独立候选，仍需逐项复核调用链
    if row["group"] == sys.argv[1]:
        print(row["source"], "->", row["target"], row["status"])
PY
```

## 可直接复制给各组的提示词

每段独立使用，组号决定权限、验收和交接范围。A–H 的目录相对 nsh/packages/venire-ui/src/components。

### A 设置 · 75 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 A 组规则迁移 settings。先做设置项标题、说明、枚举选择与开关的叶组件。以 ptilo_cards_setting_controls.dart 为起点，对照 Dart 默认值、禁用状态和单次回调。持久化须回读确认，缺接口交给主负责人。按下方公共要求交接。

### B 独立详情与工作区 · 原索引 58 文件，按上方筛选

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能及 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 B 组筛选代码，仅迁移独立的小说、漫画系列、直播及画师工作区候选。先做小说外部打开和小说系列，核对空值、禁用和单次回调。逐项核实调用方，图片详情完整调用链和共享依赖一律跳过。按公共要求交接。

### C 发现 · 31 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 C 组规则迁移 discover。先做榜单标签、卡片标题和空态。复用已生成的 PtiloShaftRankBadge，验证前三名和其他名次、打开画师的参数。不要修改共享卡片与兼容层。按公共要求交接。

### D 搜索 · 31 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 D 组规则迁移 search_workspace。优先历史分组头和图源切换器，复用已生成筛选条、分类和置顶按钮。核对 PtiloSearchBar 的 onSelectSmartSuggestion、清空与草稿回调，分清重命名和确实遗漏。按公共要求交接。

### E 收藏与我的 · 33 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 E 组规则迁移 library 和 me。复用 MeTinyBadge 兼容入口，先补收藏分段、下载摘要和九个小组件的操作回调，覆盖空数据、状态变化与跳转参数。按公共要求交接。

### F 对话框与反馈 · 29 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 F 组规则迁移 dialogs 和 reactions。先做菜单行、评分项、取消和确认按钮。验证禁用、取消不提交、确认仅一次、焦点恢复。弹层宿主和副作用由主负责人集成。按公共要求交接。

### G 下载、回顾和媒体 · 23 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 G 组规则迁移 downloads、quick_review、web_media、gesture。先做缩略图、进度和状态提示。验证空值、错误、重试和取消回调参数。仅使用隔离测试数据，不执行真实下载或删除。按公共要求交接。

### H 外部来源 · 27 文件

> 在 Venire 按 ptilo-flutter-to-nsh-ast 技能和 nsh/migration/ptilo_ast/AGENT_TASKS.md 的 H 组规则迁移 x 和 telegram。先做时间、计数、消息行和资源占位。验证无数据、失败、重试和列表身份。使用离线样本，不发送消息或修改真实账号。按公共要求交接。

### M 共享与复杂行为 · 55 文件

主负责人保留 reader-kit/src/reader、site-shell/src/{shell,workspace}、venire-ui/src/{core,i18n} 和 workbench/src/app。负责跨域的 Sliver、惰性 builder、State 生命周期、异步取消、导航和 Rust 接口。跨域问题以源文件、节点 id 和最小复现交接，避免多人编辑同一文件。

## 公共要求

1. 先读根 AGENTS.md、venire-dev 和 ptilo-flutter-to-nsh-ast。按分组筛选 out/agent-files.json，在 out/bulk-coverage.jsonl 以 file + id 核对源行、父节点、slot、guards、事件与目标行。对照 out/manual-ast-audit.json 和真实调用方。
2. 仅修改所领功能目录内的独立适配器，在 nsh/migration/ptilo_ast/lanes/<组号>/ 放独立规则、用例与交接记录。共享工作树不改公共出口、生成器、宿主或其他组的文件，不直接编辑 .gen.tsx。需要共享规则时交付独立规则函数、输入样本和预期输出，由主负责人注册再全量生成。独立工作树可本地尝试注册。禁止覆盖平行改动或自行提交。
3. 每次至少完成一个组件，从真实 Dart 与调用方开始。先用失败用例定位差异，再修复。跑 nsh check/build/test --offline，补浅深双主题、交互、边界与真实截图对照。实际业务调用走既有 Rust，无法接通时写清方法名、调用链和原因。
4. 汇报源与目标路径、可复现命令、通过与失败用例、视觉差异、未接线父节点。结构、行为、视觉分别计数。未经门禁保持 PARTIAL。
