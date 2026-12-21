## Context
Ptilo 子模块在独立工程内维护默认版本。Venire 的构建需要给 Flutter 同时传入版本名与整数构建号。

## Goals / Non-Goals
统一构建输入，保留各产品的发布检查。Out of scope 包括重写子模块及编辑历史 Release。

## Decisions
- 从 Venire 的 version.txt 读取版本。Release Please 联动两个产品，保留独立标签。延续 1.0.0 对应 10000 的两位分段规则，越界时拒绝构建。
- 由 rustup 定位项目工具链。按 NDK 与摘要缓存 dav1d，使用可迁移的 pkg-config 路径，缺包时允许从固定源码构建。

## Risks / Trade-offs
联动意味着任一产品升级都会带动另一产品。发布前校验目标版本与 APK 元数据。缓存损坏时重新获取，禁止写入外部软链。
