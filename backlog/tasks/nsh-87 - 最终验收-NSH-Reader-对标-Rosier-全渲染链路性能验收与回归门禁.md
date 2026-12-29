---
id: NSH-87
title: '[最终验收] NSH Reader 对标 Rosier 全渲染链路性能验收与回归门禁（不回归，争取全面领先）'
status: To Do
assignee: []
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - rosier
  - reader
  - benchmark
  - performance
  - p0
milestone: m-2
priority: high
ordinal: 87000
dependencies:
  - NSH-82
  - NSH-83
  - NSH-84
  - NSH-85
  - NSH-86
references:
  - backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md
  - tools/perf/rosier_parity/
  - build/perf/rosier-parity/
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用 NSH-82 的 harness 与判定规则，对完成的 NSH Reader（包含 NSH-85 控件层，并从 NSH-86 的 Ptilo 入口进入）做最终的严格对比，并把对比固化为日常回归门禁。

### 必跑矩阵

- **数据集 A**（`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`，40 张 60 MP AVIF）：执行 NSH-82 §5 的全部操作，热缓存为判定组，冷存储为参考组。
- **数据集 B**（Rosier `books.py` 生成的 CBZ / CBR / CB7 / PDF）：打开、翻页、连按、跳末页，用读屏方式交叉校验。
- **资源**：整场 RSS 峰值、稳态 RSS、CPU 总时间；另外记录 GPU 显存峰值（Metal）。
- **持久运行**：参照 Rosier `soak.py`，连续翻页与缩放 10 分钟，RSS 不能持续增长，帧时间 p99 不能劣化。

### 报告

报告写入 `build/perf/rosier-parity/<run>/compare.md`，并在本卡追加摘要：

- 每个操作列出 Rosier 与 NSH 的 median / p90 / p99、差值和判定结果，标出领先项。
- 有回归时给出分段归因（`archive read / decode / resize / upload / present`）和修复卡号。
- 记录机器状态、两边的 commit、样本量与 A/A 噪声。

### 回归门禁

- 提供 `task perf:reader-parity`（或同类入口）：凡是修改 `rossi-reader-engine`、Reader 渲染器、reader-kit 的提交，都要跑一次缩减版（每个操作 5 轮），任何操作回归即失败；合入主分支前跑完整版。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 数据集 A 的全部操作满足 NSH-82 §6 的「不回归」规则，零缺失、零超时。
- [ ] #2 RSS 峰值、稳态 RSS 与 CPU 总时间不劣于 Rosier；持久运行无内存增长、无帧时间劣化。
- [ ] #3 数据集 B 的读屏计时与内部埋点差值 ≤ 1 帧，且 NSH 不慢于 Rosier。
- [ ] #4 报告列出领先项与仍可优化的空间；如果某项只是「持平」，给出下一步提速方案。
- [ ] #5 缩减版门禁接入日常流程，并用一个故意引入的回归提交演示门禁能拦截（演示后回滚）。
<!-- AC:END -->
