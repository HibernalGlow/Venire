---
id: NSH-64
title: 超高清图与大压缩包加载速度基准对比测试（NSH Reader vs 原版/Rossi，含 艾西-刻晴.zip）
status: To Do
assignee: []
created_date: '2026-12-28 18:48'
updated_date: '2026-12-28 18:48'
labels:
  - nsh
  - rossi
  - roselle
  - benchmark
  - performance
  - p0
dependencies:
  - NSH-61
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
使用真实超高清图片及压缩包（如只读样本 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`）对 **NSH Reader** 与 **原版 / Rossi（及 Roselle 参考指标）** 执行客观加载性能对比测试：

1. **核心指标**：归档索引打开耗时（ms）、首图首帧呈现耗时（TTFP, ms）、连续翻页延迟（p50 / p95）、大图缩放到 200% 响应耗时、峰值内存占用（MB）与解码缓存命中率。
2. **瓶颈排查与优化**：定位慢在归档解压、磁盘缓存、主线程解码、TSX 跨桥传输还是渲染纹理上传；优先将耗时操作下沉 Rust `nshm` 后台并发解码队列。
3. **样本安全**：对 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` **绝对只读**，严禁修改、删除、移动或复制原文件进 Git 仓库。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 产出可复现的基准测试脚本与实测对比报告（记录样本信息、测试命令、环境、冷/热启动、TTFP、翻页 p50/p95、内存峰值）。
- [ ] #2 明确列出 NSH vs 原版/Rossi 差距与具体可执行优化项，并合入关键优化后复测留证。
- [ ] #3 零样本文件修改、零大图入库。
<!-- AC:END -->
