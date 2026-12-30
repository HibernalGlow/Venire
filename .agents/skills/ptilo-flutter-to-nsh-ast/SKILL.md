---
name: ptilo-flutter-to-nsh-ast
description: 在 Venire 将 Ptilo Flutter 组件或页面按 Dart Analyzer 解析结果迁移到 NSH TSX。用于新增 Widget 映射、排查生成差异、从 Dart 调用定位 Rust RPC、对照 Flutter 和 macOS 原生行为及交接下一批组件。
---

# 按源码迁移 Ptilo

先读根 AGENTS.md、venire-dev、flutter-to-nsh-migration 和 nsh 的 TSX 或 mixed 指南。先检查 git status 和 vendor/ptilo 工作树。迁移工具位于 nsh/migration/ptilo_ast，按 paths.dart 将 .gen.tsx 直接写入 venire-ui、reader-kit、site-shell 和 workbench 的正式功能目录。保留 .tsx 给人工维护的适配层。保留其他人正在编辑的工作台和子模块。以下命令从仓库根开始。

## 1. 选出可验证的最小单元

先查 nsh/migration/ptilo_ast/AGENT_TASKS.md，按 out/agent-files.json 分组。共享工作树中，分组 Agent 只读索引，主负责人统一生成。M-detail 由主负责人独占，原 B 组暂停派发。每个含 Widget 的 Dart 对应一个同名 .gen.tsx。Tree_ 函数用于检查结构，Scope 提供未绑定动态值和分支。严格实现额外生成类名 .gen.tsx，业务入口只接有行为证据的组件。

先读原类、build、调用者、测试与共享主题。在父页面确认实际传入的枚举值、图标、空值、回调和 Key。沿父子依赖从叶组件向页面推进。搜索示例取自 ptilo_search_grouping_widgets.dart，分类和时间线互斥规则在 ptilo_search_board_widgets.dart。置顶持久化由上层控制器负责，预览计数仅检查回调次数。

```sh
git status --short
git -C vendor/ptilo status -sb
rg -n 'PtiloSearchHeaderTogglePill|search_history_category_toggle' vendor/ptilo/flutter/lib
cd nsh/migration/ptilo_ast
./generate.sh
```

使用根 .dart_tool/package_config.json 对应的 Analyzer。源文件没变时可用 ./generate.sh --cached，校验会拒绝文件集合或哈希漂移。--strict 会在保留诊断并生成可处理目标后对任意源错误退出 2。目标自身有诊断时先排查库、part 与生成绑定。不要把其他文件的错误计为本组件错误，也不要隐藏它们。

```sh
python3 - <<'PY'
import json
owner = "PtiloSearchHeaderTogglePill"
for line in open("out/scan.jsonl"):
    row = json.loads(line)
    for kind in ("definitions", "state", "nodes", "calls"):
        for entry in row[kind]:
            if entry["owner"].split(".")[0] == owner:
                print(row["file"], kind, entry)
PY
```

分析 StatefulWidget 时一并查 State、mixin、builder 与辅助函数。以 file 和 id 组合定位，Dart 的 offset 是 UTF-16 单元，跨文件或遇到 emoji 时不要用 Python 字符下标直接切片。

## 2. 扩展生成规则

1. 在 emit.dart 的 targets 登记相对路径和类名，先运行生成并读 out/coverage.jsonl 的 gap。按文件、源行、id、symbol 确认失败节点。只改规则和独立适配组件，禁止靠手改生成文件让测试通过。
2. 在 Emitter.body 检查局部变量、早返回和非树引用，values 校验解析后的库、构造器、参数与 guards，render 按父 id、slot、原顺序递归。将每个源节点映射到真实 TSX 行。长表达式从哈希匹配的源文件按 start/end 获取，交给 Analyzer 解析。遇到未支持参数、分支、循环、Sliver 或 builder 就保留缺口和源位置。不要把条件子树直接展开成常显内容。
3. 参考 MiniDockPill 的 Material、InkWell、Padding、Text。回调直接交给 onPress。可变文案、颜色和选中值使用访问器，在 JSX 内调用。NSH 组件初始化一次，提前求值会使状态停在首帧。State、订阅、异步取消与 dispose 要有明确宿主并测试卸载和晚到响应。
4. 参考 HeaderTogglePill 的可选 Tooltip。Dart 先构造 pill 再条件返回 Tooltip，IR 会有两个根。把后者映射到按钮的 tooltip 属性并单独记录行号。nsh/base 的 Tooltip 内放 Text，直接传字符串可通过类型检查却不显示。用 hover、waitFor 和移出验证。
5. 从实际 Widget 的 Theme.of(context) 取设计角色。宿主 nsh.json 显式设置 theme，复用 nsh/theme.json。检查父布局，子项 alignSelf 强制顶对齐会覆盖 Row 的居中。图标适配留在 SearchPillIcon.tsx 等独立文件。遇到新 IconData 先查真实调用方再扩充映射。
6. 在组件目录 index.ts 导出，确保从 venire-ui 的公共入口可导入。把真实生成组件挂到 ui/App.tsx，并加 ui/App.test.tsx。输出可见性用 git ls-files --others --exclude-standard 或 git ls-files 核验。out/ 仅存可重建索引和临时证据。

手写接管先运行 (cd audit && npm ci --ignore-scripts) 和 node audit/manual-ast-audit.cjs。按 out/manual-ast-audit.json 的源文件和目标文件同时定位，可能有同名的多份实现。State<T> 与原类按库关联。reviewCallbacks 是复核线索。先确认改名、适配与父级转发，再判定遗漏。参考 shaft_rank_cards/PtiloShaftRankBadge.tsx 和 me/PtiloMeWidgetShell.tsx，保留原 API，内部转交同目录的 .gen.tsx。MeTinyBadge 的水平留白从 9 修正到 Dart 的 8，labelSmall 行高从 13 改为 16，保留单行省略。排行榜需同时验证前三名与默认分支，用相同字体核对数字宽度。

## 3. 接 Rust

查 out/scan.jsonl 的 calls，沿调用者、PtiloCoreClient 扩展、transport.invoke 到 Rust 分发函数。动态 method 需追溯 helper 的实参。扫描命中不足以说明已接通。

参考 rpc_codegen.dart 和 nsh/workbench/src/ptilo/search.gen.ts。rpc_catalog.py 生成同目录 catalog.gen.ts。out/rpc-catalog.json 的 chain 追溯多层调用，gaps 列出未确定路径。检查 switch、枚举、参数展开和可空省略。编译负例放 rpc/contracts.ts。核对方法 ID、参数键、空值、返回字段和错误分支。示例将 search.parse_smart_route 交给工作台已有的 venire-ptilo-native，通过 NSH 生成声明里的 PtiloBackend.dispatchJson 异步调用。核对 .nsh/types 下真实声明，Rust 下划线名称可变为 TS 驼峰。业务、存储与解析留在 Rust。专用 FRB、流、取消、二进制与 u64 分别核对契约。preview/ 是另一条直接链接 ptilo-frb 的实验，独立 Rust 单测不能证明 NSH 宿主已链接。

```sh
export CARGO_TARGET_DIR="$(git rev-parse --show-toplevel)/nsh/workbench/target"
(cd rpc && nsh check --offline && nsh test --offline)
```

该例依赖工作台扩展和原有 libptilo_uniffi 动态库，可通过 PTILO_NATIVE_LIB 指定本地路径。新接口至少测成功、空结果和 Rust 错误。禁止连接真实账号做有副作用的验收。

## 4. 实跑并修复

以下命令在 nsh/migration/ptilo_ast 执行。每轮修复先补回归用例，再改规则、重生成、检查幂等、运行 NSH。check.dart 在内存修改源码实参并注入错误符号、guard 和参数，防止生成器退化为固定模板。为新规则增加对应样例。

```sh
./generate.sh --cached
dart --packages=../../../.dart_tool/package_config.json check.dart
python3 bulk_emit.py --check
python3 rpc_catalog.py --check
python3 check_targets.py
(cd mirror && nsh build --offline && nsh test --offline)
(cd ui && nsh check --offline && nsh build --offline && nsh test --offline)
./flutter_reference.sh
./capture.sh
uv run --with pillow python compare.py
```

check_targets.py 用 NSH 的 --listFiles 核对整个编译集合，含没有被工作台导入的结构树。out/compiler-errors.json 的 preceding 只给出前一个节点，需核对实际上下文。out/bulk-coverage.jsonl 记录源与正式目标行，issues 保留未实现语义。python3 bulk_emit.py --strict 会在仍有未实现节点时退出 2。修改扫描器或依赖后必须重新全量生成。

截图脚本面向 macOS。扩展 flutter_reference_test.dart 和 ui/capture.tsx 的同状态矩阵。两侧均为 360×80 逻辑尺寸、2 倍输出。先确认目标内容、字号、坐标、图标、主题和状态都对，再看四联图与差异率。全画布的空白会抬高分数。动态组件按迁移技能补关键帧、打断和降动效验证。截图不能推导未显示的结构。

## 5. 交接

报告新增 TSX 路径、父页面接入情况、已映射节点与总节点、仍有 gap 的位置、真实 Rust 调用范围、行为与视觉证据。记录 OpenSpec tasks 和已知漂移。从根目录运行 task verify:migration 和相关 OpenSpec 校验。CMP 到 Flutter 的 VERIFIED / TOTAL 与 NSH 节点覆盖分开列。未过 ADR-0006 门禁保留 PARTIAL。下个 Agent 从调用方尚未映射的最近父节点或同类兄弟组件继续。
