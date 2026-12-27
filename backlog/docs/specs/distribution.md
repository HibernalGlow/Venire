---
id: doc-4
title: "spec: distribution"
---
# distribution Specification

## Purpose
定义 Venire 各分发入口的构建与发布契约：ABI 裁剪、发布优化、构建缓存与独立版的维护位置。只描述发布产物应是什么，不描述具体构建脚本实现。

## Requirements

### Requirement: 分发产物 ABI 裁剪与发布门禁
Android release 产物 SHALL 只打包请求的 ABI（默认 arm64-v8a），SHALL 开启代码与资源压缩（R8），且产物中 SHALL NOT 出现 armeabi-v7a 或 x86_64 的原生库目录。

#### Scenario: 构建默认 release APK
- **WHEN** 以默认配置构建 release APK
- **THEN** 产物 SHALL 只包含 arm64-v8a 原生库，且 SHALL 开启 R8（isMinifyEnabled 与 isShrinkResources）

#### Scenario: 按目标平台构建
- **WHEN** 以 `--target-platform` 指定某一 ABI 构建
- **THEN** Flutter 的 target-platform SHALL 约束 Dart AOT，各宿主 build.gradle.kts SHALL 按同一参数裁剪第三方预编译 `.so` 的 abiFilters，产物 SHALL 不含未被请求的 ABI 目录

#### Scenario: 校验构建产物
- **WHEN** 运行 APK 构建校验任务
- **THEN** 系统 SHALL 检查产物不存在 armeabi-v7a / x86_64 目录，存在则构建 SHALL 失败

### Requirement: 构建缓存与独立版维护位置
系统 SHALL 把 Rust 构建缓存统一指向指定卷路径，Gradle 缓存 SHALL 保留在 APFS 用户目录；独立版 SHALL 只在各自子模块维护，Venire SHALL NOT 新增独立应用壳或源码副本。

#### Scenario: 配置构建缓存
- **WHEN** 执行 Rust 或 Gradle 构建
- **THEN** Rust 缓存 SHALL 指向统一卷路径（含 vendor/rossi/rust/target 软链），Gradle 缓存 SHALL 位于用户目录而非该卷

#### Scenario: 运行独立版
- **WHEN** 用户运行独立版 Rossi 或 Ptilo
- **THEN** 系统 SHALL 直接运行对应子模块的应用，而非 Venire 内新增的独立壳或源码副本
