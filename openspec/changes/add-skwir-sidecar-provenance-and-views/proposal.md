> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

# Proposal: Skwir Sidecar Provenance Contract & View Enhancements

## Classification

- **Type**: `FEATURE` / `INTEGRATION`
- **Affected Capabilities**:
  - `skwir-sidecar-provenance`（新增：TagSpaces `.ts/` 边车富元数据读写契约与查询扩展）
  - `skwir-view-enhancements`（新增：纯视图层文件名堆叠与当前目录临时主色筛选）
- **Upstream Baseline**: `skwir-org/skwir` `82bc1a359ce3c3c2abcaf068fa203c01af733bab`（v0.11.0，由 `tools/skwir/prepare.py` 锁定）

## Context

嵌入 Rossi 与独立运行的 Skwir（`tools/skwir/`）已通过解耦补丁栈具备 TagSpaces 半星评分（`tagspaces_rating.patch`）、置顶标签（`tag_pins_ui.patch`）、共享词典分类（`tag_categories.patch`）与跨目录查询预设（`query_presets.patch`）。

与此同时，离线打标工作流会在 TagSpaces 边车（`.ts/<file>.json`、`.ts/tsm.json`）中写入丰富的结构化扩展字段（标签来源 `source` / `generatedBy`、置信度 `score`、审美分 `aesthetic`、包内页级索引 `waitPageIndex`）。但当前 Skwir 仅将 `tags[].title` 扁平化读取，导致：

1. AI 预测标签与人工/权威标签混排，无法按来源或置信度筛选，也无法在 UI 中将 AI 标签「转正为手动标签」或「单条屏蔽」。
2. 已算好的审美分（`aesthetic.percentile`）无法参与 Skwir 查询预设（例如高颜值未评分筛选队列）。
3. 散图目录缺少纯视图层的文件名堆叠（Stack）与当前目录主色临时筛选。

## Core Architecture Principle: Protocol Decoupling

- **零外部脚本/工具耦合**：Skwir 仅实现通用、工具无关的 TagSpaces 边车 JSON 扩展协议，绝不硬编码特定外部脚本路径、Python 运行时或私有 worker 名称。
- **非破坏式写回**：Skwir 编辑 `.ts/*.json` 时必须完整保留未知顶层字段与 `tags[]` 元素的未知扩展字段，确保与 TagSpaces 原生客户端及任何外部/未来 Rust 打标器双向兼容。
- 在 `HibernalGlow/skwir:venire` 维护侧车和视图扩展，沿用 Rossi 集成边界。

## Planned Patch Stack & Scope

按顺序分四阶段推进（每阶段可独立验证并合入）：

1. **`tagspaces_provenance.patch`**（Phase 1）：
   - 边车解析保留标签来源（`Manual` vs `Ai { score }`）、`rejectedAiTags` 与只读 `aesthetic` 审美分；
   - 提供 `promote_tag`（AI 标签转正为手动）与 `reject_ai_tag`（移除并登记到 `rejectedAiTags`）操作；
   - 查询语言新增 `manual:<tag>`、`ai:<tag>`、`untagged:manual`、`aesthetic:<op><num>`。
2. **`ui_ai_tags_layer.patch`**（Phase 2）：
   - 侧栏/详情面板分层渲染手动与 AI 标签（AI 标签弱化样式 + 置信度 tooltip），网格卡片角标仅展示手动标签；
   - AI 标签右键菜单支持「转为手动标签」与「屏蔽此 AI 标签」；快速筛选栏支持临时置信度阈值过滤（不写盘）。
3. **`view_stack.patch`**（Phase 3）：
   - 纯视图层临时文件名堆叠开关（参考 `vendor/mimageviewer` MIT `filename_stack.rs` 保守策略：全员命中且 ≥2 组才折叠，切目录复位，绝不写 `.ts/`）。
4. **`view_color_filter.patch`**（Phase 4）：
   - 当前目录过滤栏复用缩略图缓存现算 8 主色 + 容差滑杆，切目录丢弃，零持久索引负担；
   - 可选扩展：搜索命中 `waitPageIndex.byTag` 时，通过 `embed.rs` 将命中页号透传给 Rossi 阅读器。

## Out of Scope

- 不在 Skwir 或 Rossi 内新增第二套全库后台 AI 打标推理引擎（重计算仍由离线管线或未来独立 Rust crate 产出 `.ts/` 边车）。
- 不引入重型持久化主色数据库或全盘相似图数据库（相似图去重仍按需调用既有工具如 `czkawka_cli`）。
- 不将启发式散图堆叠（Stack）结果持久化写入 TagSpaces `tags` 或 `works` ID。
- 本变更不会批量生成或修改其他无关 capability 的 OpenSpec 工件。
