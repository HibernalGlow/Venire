# Ptilo 源码到 NSH

以工作区 Dart Analyzer 的解析结果为输入。当前检查使用 Dart 3.14.3、Analyzer 13.3.0、NSH 0.11.1，工具读取根目录 .dart_tool/package_config.json。保持 Flutter、bridge 与 Rust 子模块只读。

## 正式目录

所有路径相对仓库根。paths.dart 负责选址，codegen.dart 把路径写入 IR，两个生成阶段共用这一规则。每个有 Widget 节点的 Dart 文件对应一个同名小写 .gen.tsx。通过严格规则的组件另有同目录或既有组件目录中的类名 .gen.tsx，原文件映射会再导出该实现。手写兼容层保留 .tsx。公共 UI 从 nsh/packages/venire-ui/src/index.ts 使用，避免把所有尚未接线的结构树打进工作台。

- 搜索在 nsh/packages/venire-ui/src/components/search_workspace/，详情、设置、发现及其他领域在同级功能目录，保留 detail/translation 等子目录。
- 排行榜徽章在 components/shaft_rank_cards/，旧 API 和生成实现相邻。我的徽章在 components/me/，由 PtiloMeWidgetShell.tsx 兼容原调用。
- core 和 i18n 在 nsh/packages/venire-ui/src/，shell 与 workspace 在 nsh/packages/site-shell/src/，reader 在 nsh/packages/reader-kit/src/reader/。
- 应用入口结构在 nsh/workbench/src/app/，RPC 目录与搜索绑定在 nsh/workbench/src/ptilo/，使用 .gen.ts。
- mirror、ui、rpc 是验收宿主。out 只放本地可重建索引、诊断与截图。仓库中的 TSX 不依赖这些目录。

## 生成与定位

从 nsh/migration/ptilo_ast 运行。首次或 Analyzer、依赖、本地扫描器变化后全量生成。仅改目标规则时可用 ./generate.sh --cached，先检查源集合与哈希。./generate.sh --strict 在保留可用结果后对 Dart 源错误返回 2。

```sh
export CARGO_TARGET_DIR="$(git rev-parse --show-toplevel)/nsh/workbench/target"
./generate.sh
dart --packages=../../../.dart_tool/package_config.json check.dart
python3 bulk_emit.py --check
python3 rpc_catalog.py --check
python3 check_targets.py
(cd audit && npm ci --ignore-scripts)
node audit/manual-ast-audit.cjs
```

- out/scan.jsonl 含每个源文件的哈希、解析出的库、定义、参数、类型、State、控制流与诊断。mapping.json 提供文件索引，page-ir.json 仅包含有 Widget 节点的文件。Dart offset 使用 UTF-16 单元。
- out/bulk-coverage.jsonl 每行一个节点，用 file + id 关联源和目标。target 与 implementation.target 均相对仓库根。line 与 sourceLine 从 1 开始。implemented 表示严格规则已生成，structural 表示有布局映射，unresolved 记录 issues。coverage.jsonl 独立列出严格规则缺口。python3 bulk_emit.py --strict 在有未实现节点时退出 2。
- Tree_ 函数保留源顺序。Scope 为每个文件的 n 编号提供动态文案、事件、列表和可见性。未绑定的条件、builder、多返回根默认隐藏，占位文本显示编号。编号可能随原文件变化，修复以 file + id 回查。禁止把这些结构直接当成完整页面上线。
- check_targets.py 调用 nsh check --offline -- --listFiles，检查实际编译文件集合与逐节点行号。out/compiler-errors.json 报告漏编文件和 TS 错误，exact 表示同一行，preceding 只提供上方最近节点供排查。out/agent-files.json 按正式目录划分，见 AGENT_TASKS.md。
- out/manual-ast-audit.json 对照同名手写导出和 StatefulWidget 的 State，保留同名多实现、属性、回调和两侧树。名称差异可能来自适配或改名，需查调用方。生成文件和测试不计入手写数。

## 后端与验收

```sh
for project in ui mirror rpc; do
  (cd "$project" && nsh check --offline && nsh build --offline && nsh test --offline) || exit 1
done
cargo test --offline --lib --manifest-path preview/ext/ptilo-ast-native/Cargo.toml
(cd ../../workbench && nsh check --offline && nsh build --offline)
(cd ../../workbench && RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh test --offline)
./flutter_reference.sh && ./capture.sh && uv run --with pillow python compare.py
```

nsh/.cargo/config.toml 的并行编译参数仅适用 nightly。工作台测试使用 stable 时只在该命令清空这两个环境变量。截图需要 macOS 字体与 Flutter SDK，支持 PINGFANG 和 MATERIAL_ICONS 覆盖。比较 360×80 逻辑画布的两倍图，检查浅深主题、选中、未选中和徽章。全画布分数包括空白，不能推断整页一致性。临时结果不能代替 ADR-0006 的正式证据。

rpc_catalog.py 在 out/rpc-catalog.json 保留调用链、动态方法和开放参数。静态目录来自 Dart 调用方。Rust 实际能力由单独测试确定。rpc 使用工作台 venire-ptilo-native 的异步 dispatchJson 调原 libptilo_uniffi，支持 PTILO_NATIVE_LIB 指定路径。覆盖搜索链接、普通文本、错误 JSON、功能目录、ping 与词典预设。原始返回按各 Dart 客户端分别解码。rpc/contracts.ts 在编译时测试错误方法名和参数类型。

preview 独立实验封装十个 FRB 导出，u64 字节数保留为十进制文本。直接链接 ptilo-frb 时 ICU 2.0 与 NSH 所需 2.3 冲突。当前宿主实测走既有动态库。异步取消、流、专用二进制接口、权限与存储仍需逐项核验。Flutter 源中的 ptilo_system_stage_actions.dart 有独立 part 诊断，见 out/scan.jsonl。
