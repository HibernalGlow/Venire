# Spec Delta

## ADDED Requirements

### Requirement: 插件宿主经生成绑定异步访问
系统 SHALL 让 Flutter 通过 Rust 生成绑定异步访问统一插件宿主，插件宿主 SHALL 将平台原生调用与插件运行时细节隔离在 Rust 核心边界内。

#### Scenario: Flutter 调用已注册插件能力
- **WHEN** Flutter 经 FRB 请求一个已注册的插件能力
- **THEN** Rust 宿主 SHALL 返回该调用的结果或结构化错误，且耗时工作 SHALL 在非 UI isolate 的原生异步执行边界完成

#### Scenario: 插件驱动不可用
- **WHEN** 请求的插件驱动未构建、未注册或启动失败
- **THEN** Rust 宿主 SHALL 返回包含插件标识和失败类别的结构化错误，且 SHALL NOT 静默改派到另一语言实现

### Requirement: 插件驱动遵循统一调用与生命周期契约
系统 SHALL 以统一的请求、响应、事件、取消和清理契约调用不同语言的插件驱动，并保持可观察的成功与失败语义一致。

#### Scenario: 不同驱动执行同一能力调用
- **WHEN** Rust 原生驱动与另一受支持的本地驱动处理契约等价的能力请求
- **THEN** 宿主 SHALL 使用相同的调用帧字段、相关性标识、结果形状和结构化错误边界

#### Scenario: 调用被取消或插件卸载
- **WHEN** 调用方取消一个正在执行的插件请求或卸载所属插件
- **THEN** 驱动 SHALL 收到取消信号，宿主 SHALL 等待该插件注册的清理动作按逆注册顺序执行后才报告卸载完成
