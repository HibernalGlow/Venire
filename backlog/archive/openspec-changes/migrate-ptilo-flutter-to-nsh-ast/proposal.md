# Proposal

## Why

Ptilo 的截图不能枚举隐藏分支、事件、状态和 Rust 调用。需要从当前源码定位到每个目标和未完成项。

## What Changes

独立跟踪 Ptilo 的只读语义扫描、NSH 结构预览、Rust 接口对照与缺口检查。保留现有工作台与 Flutter 入口。

## Capabilities

### New Capabilities

- ptilo-nsh-mapping 支持源到目标的双向定位。

### Modified Capabilities

无。

## Impact

ARCHITECTURE / INTEGRATION / BUGFIX / VISUAL。转换工具位于 nsh/migration/ptilo_ast，生成的组件与调用契约进入 nsh/packages 和 nsh/workbench 各功能目录。保留现有应用入口与兼容调用，复用现有 Rust，禁止写回子模块。
