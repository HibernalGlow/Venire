---
id: NSH-62
title: Reader 图片详情页交互接入（桌面可调侧边栏 + 移动全屏 Predictive Back）
status: To Do
assignee: []
created_date: '2026-12-28 18:48'
updated_date: '2026-12-28 18:48'
labels:
  - nsh
  - rossi
  - reader
  - detail
  - predictive-back
  - p1
dependencies:
  - NSH-61
  - NSH-53
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
打通 Reader 内的图片详情页交互：

- 点击图片即可进入图片详情页（查看元信息、原图/分辨率/文件信息、缩放/旋转/收藏/跳转等）。
- **桌面端**：遵守 `NSH-53` 规范，以可调整形态的侧边栏（`dockedRight` / `dockedLeft` / `floatingCenter` / `fullFloating`）打开，保留阅读上下文。
- **移动端**：全屏打开并接入 Predictive Back 返回链。
- 逻辑与状态优先沉淀在独立模块与 Rust Core，不往 `App.tsx` 堆叠。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Reader 中点击任意图片可进入详情页，桌面/移动均能正常返回原页码与缩放位置。
- [ ] #2 `nsh check --offline` 零报错，配套单测通过。
<!-- AC:END -->
