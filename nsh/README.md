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
3. **设计系统基线（`nsh-m3`）**：自 `2026-12-28` 起，NSH 通用 Material 3 Expressive 基础组件一律以 **`nsh-m3`**（`https://github.com/H2Sxxa/nsh-m3`、`https://docs.rs/crate/nsh-m3/latest`）为 Vanilla 基础，复用 Dynamic Color、Spring Motion、35 Morphing Shapes 与 Material Symbols，承载 `venire.DESIGN` 双主题；停止新增或平行手搓通用 M3 基础组件。
4. **版本基线**：目标运行期为 NSH `0.12.0 (7b4d3a7)`；`nsh-m3` 锁定 crates.io `0.5.0`（含超椭圆连续圆角 `shapes={{ curve: "continuous" }}`、多档位 `BottomSheet detents`、`ListItem` + `Switch`/`Checkbox` `interactive={false}` 与作用域 `MotionConfig`，依赖 `nsh-core 0.12.0`、`nsh-base 0.12.0`）。正式合入前经 `nsh add` / `nsh update` 与锁文件校验。Rust 构建缓存统一指向 `nsh/workbench/target`。
5. **提案与验收**：完整架构与分阶段验收标准见 `../backlog/docs/specs/` 与 `../nsh/migration/handoffs/`。
