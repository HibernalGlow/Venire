# Venire NSH Shell

Venire 的正式 NSH 前端根目录，与 `../flutter/`、`../cli/` 平级，用于承接 **Rossi + Ptilo 融合工作台**，共享 `../core/rossi_rust`（Wulfperl + 选择性抽取的 ROSIER 媒体能力）、`../vendor/skwir` 与 `../bridges/ptilo_bridge`。

## 目录结构

```text
nsh/
├── packages/
│   ├── venire-ui/        # 唯一 UI 出口：底层封装 nsh-ui 0.2.x + venire.DESIGN 双主题 + 自研特色组件
│   ├── site-shell/       # Ptilo 6 大原型站点矩阵、Keep-Alive 多标签、分屏双泳道、聚合搜索
│   └── reader-kit/       # 四态 Reader、BottomBar v3e、霹雳迷你条、FocusMode、原生视口桥接
├── workbench/            # 仿 Apache Maka：平台无关的融合工作台（纯 TSX + Host bindings）
└── hosts/
    └── desktop-gpui/     # 仿 Apache Maka PR #6255：nsh-platform-gpui AppView 宿主 + 原生阅读视口
```

## 工程边界

1. **单向依赖**：`hosts/*` → `workbench/` → `packages/{site-shell,reader-kit}` → `packages/venire-ui` → `nsh-ui`。
2. **禁止裸用 `nsh-ui`**：业务包与 `workbench/` 一律从 `@venire/ui`（`packages/venire-ui`）导入，避免默认 shadcn 样式泄漏。
3. **版本基线**：目标运行期为 NSH 0.11 + `nsh-ui 0.2.x`（`nsh add nsh-ui`）。Rust 构建缓存继续遵守 `venire-dev` 规范，统一指向 `/Volumes/BOX/rossi-target`。
4. **提案与验收**：完整架构与分阶段验收标准见 `../openspec/changes/rewrite-venire-nsh-shell/`。
