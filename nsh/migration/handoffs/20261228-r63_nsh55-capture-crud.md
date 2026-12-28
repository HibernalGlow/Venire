---
id: 20261228-r63_nsh55-capture-crud
from: v28-r63-nsh55-capture-preset-crud
to: coordinator
task: NSH-55
type: implementation-and-test
status: partial
created: 2026-12-28 06:09 PST
---

## 摘要

已完成 `V28-R63-NSH55-CAPTURE-PRESET-CRUD`：在 `nsh/packages/venire-ui/src/components/local_ranking/` 下新增本地采集预设 CRUD 与配置导出导入纯模型 `PtiloLocalRankingPresetCrud.ts`，配套 10 条边界单元测试 `PtiloLocalRankingPresetCrud.test.ts` 并在 `local_ranking/index.ts` 中导出。连同既有 R51/R61 单测一起实跑 **34/34 全部通过（exit 0）**。全程零修改 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`，未执行 `git commit`。

因当前环境 `PATH` 未暴露 `nsh`、`/Users/glow/.nsh/bin/nsh --version` 返回 `Operation not permitted`，且 Zeron IPC 未监听 `127.0.0.1:27654`（无法重采 `>= 95%` 实机四联图），本轮维持 **PARTIAL（未标 VERIFIED）**。

## 1. 任务卡与前置依赖核对

- 任务卡：`backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`
  - `id`: `NSH-55`
  - `status`: `To Do`
  - `dependencies`: `NSH-32`
- 前序交接核对：
  - `20261228-r51_nsh55-capture-settings.md`（13 字段 `collectionConfig` 与运行控制状态机，5 条单测）
  - `20261228-r57_nsh55-capture-ui.md`（7 分组高级设置模型与面板）
  - `20261228-r61_nsh55-capture-test.md`（7 分组边界单测扩充至 19 条，总计 24/24 pass）

## 2. 新增 / 修改文件

- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.ts`（646 行）
  - **数据契约**：`LocalRankingPresetRecord`（`collectionConfig` 严格 13 键、`advancedSettings` 7 分组、`rawJsonExtra` 保留未知旧版 Flutter 字段，零 DOM/Node 依赖）
  - **CRUD 纯函数**：
    - `createLocalRankingPreset`：名称 trim / 空串与超长（`> 80`）校验 / 大小写不敏感重名校验 / ID 唯一校验 / 配置归一化与不可变追加
    - `duplicateLocalRankingPreset`：深拷贝隔离（`collectionConfig`/`advancedSettings`/`rawJsonExtra`）、清除 `isDefault` 标记、自动递增副本后缀（`(副本)` / `(副本 2)`）、支持自定义 `newName`/`newId`
    - `renameLocalRankingPreset`：更新名称与 `updatedAt`、允许自身大小写调整、拦截与其他预设重名/空名/不存在 ID
    - `deleteLocalRankingPreset`：不可变删除用户预设、拦截删除 `isDefault: true` 默认预设及不存在 ID
    - `resetLocalRankingPresetToDefault`：将 `collectionConfig` 与 `advancedSettings` 重置为规范默认值，保留 `id`、`name`、`isDefault`、`createdAt`、`rawJsonExtra`
  - **配置导出 / 导入**：
    - `exportLocalRankingPresets`：输出带 `kind: "ptilo.local_ranking.presets"` 与 `schemaVersion: 1` 的规范化 JSON 包
    - `importLocalRankingPresets`：严格校验 JSON/根节点/kind/schemaVersion/非空数组；单条损坏计入 `errors` 不中断其余条目；支持 `skip` / `overwrite`（保留既有 `isDefault` 保护位）/ `rename`（自动 `(导入)` 去重后缀）三种冲突策略；所有导入配置经 `normalizeLocalRankingConfig` 与 `normalizeAdvancedSettings` 钳制并剥离未知键
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts`（432 行，10 条测试）
- 更新 `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（9 行）：追加导出 `PtiloLocalRankingPresetCrud`

## 3. 实测命令、退出码与结果

### 3.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 关键输出：`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`

### 3.2 单元测试（R51 + R61 + R63 全量回归）
- 命令：`/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts`
- 退出码：`0`
- 结果：`tests 34 / suites 0 / pass 34 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 168.044083`
  - `PtiloLocalRankingSettingsModel.test.ts`：5/5 pass
  - `PtiloLocalRankingAdvancedSettingsModel.test.ts`：19/19 pass
  - `PtiloLocalRankingPresetCrud.test.ts`：10/10 pass

### 3.3 行数、只读 `vendor/` 与 `nsh` CLI 核查
- `wc -l` 退出码 `0`：`646 / 432 / 9`（全部 `<= 1000` 行）
- `git -C vendor/ptilo status --short` 退出码 `0`：仅存在既有未跟踪文件 `?? flutter/test/_tmp_real_expressive_baselines_test.dart`，本轮零改动 `vendor/`
- `which nsh`：未找到；`/Users/glow/.nsh/bin/nsh --version`：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`

### 3.4 4-Panel Parity 与 Motion Filmstrip
- 本轮新增均为纯 TS 数据/状态逻辑与单元测试，未改动 UI 布局；Zeron IPC 未监听 `127.0.0.1:27654`，未生成新实机截图。既有最近一次基线复测见 `20261228-r57_nsh55-capture-ui.md`（Dark `73.0%` / Light `74.0%`）。

## 4. 阻塞项与后续步骤（供调度者处理）

1. **`nsh` CLI 受限**：需在可访问 `/Users/glow/.nsh/bin/nsh` 的非受限终端执行 `nsh check --offline`。
2. **Zeron IPC 未监听**：需在开启 `127.0.0.1:27654` IPC 的 Zeron 环境下重采 `local_ranking` 桌面/移动双端 Flutter 与 NSH 实机截图并生成新四联图。
3. **宿主桥接联调**：在 `nshm` 桥接就绪后，将 `PtiloLocalRankingPresetCrud` 接入 `~/.freya/` SQLite `ptilo_search_presets` 读写与 UI 操作菜单。
