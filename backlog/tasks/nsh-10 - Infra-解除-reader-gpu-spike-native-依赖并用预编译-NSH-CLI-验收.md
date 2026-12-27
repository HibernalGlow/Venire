---
id: NSH-10
title: '[Infra] 解除 reader-gpu-spike-native 依赖并用预编译 NSH CLI 验收'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T14:06:00Z'
labels:
  - infra
  - prebuilt-cli
milestone: m-0
dependencies: []
references:
  - nsh/spikes/reader-gpu/nsh.json
  - nsh/spikes/reader-gpu/App.tsx
  - nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/
priority: medium
ordinal: 10000
workflow_history:
  - at: '2026-12-27T14:06:00Z'
    status: To Do
  - at: '2026-12-27T14:06:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
为避免开发阶段无谓触发 `nsh-gpu` / `wgpu` / `wulfperl` 的 `nshm` 本地重编译，按用户决策暂时解除 `nsh/spikes/reader-gpu` 对 `reader-gpu-spike-native` 的依赖（保留 `ext/reader-gpu-spike-native/` 源码目录不删除，便于后续按需恢复）。

已完成：
- `nsh/spikes/reader-gpu/nsh.json`：移除 `dependencies.reader-gpu-spike-native`。
- `nsh/spikes/reader-gpu/App.tsx`：移除 `reader-gpu-spike-native` 与 `gpuView("reader-gpu-spike/page")` 导入，替换为纯 TSX 占位页。

注意：`nsh/workbench` 仍保留轻量的 `venire-ptilo-native`（仅 `libc` + `nsh-core`，`dlopen` 加载 `libptilo_uniffi.dylib`），主应用开发不受影响。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 从 `nsh/spikes/reader-gpu/nsh.json` 与 `App.tsx` 解除 `reader-gpu-spike-native` 依赖并保留 `ext/` 源码
- [x] #2 在宿主环境确认 `which -a nsh` 来源，必要时切换为官方预编译版（`brew install longbridge/tap/nsh` 或 `https://nsh.dev/install.sh`）
  - 已确认：`/Users/glow/.local/bin/nsh -> /Users/glow/.nsh/bin/nsh`（`nsh 0.11.1 (9b9260c)`），`~/.nsh/runtime/{macos,android}` 均已在位，本身就是官方预编译版，无需重装。
- [ ] #3 使用预编译 NSH Runtime 跑通 `nsh/spikes/reader-gpu` 且不再触发 `nshm` Rust 编译
<!-- AC:END -->
