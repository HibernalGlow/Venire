## MODIFIED Requirements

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

#### Scenario: 生成 Ptilo 安装包
- **WHEN** 本地或云端从 Venire 构建独立 Ptilo Android 安装包
- **THEN** 版本名 SHALL 与 Venire 一致，版本升级时整数构建号 SHALL 递增，产物版本不符时 SHALL 阻止分发

#### Scenario: 复用 Android 原生依赖
- **WHEN** 在干净工作区或已缓存的环境中构建 arm64 安装包
- **THEN** 构建 SHALL 使用指定的 Rust 工具链，优先复用校验通过且与目标匹配的 dav1d，无需引用其他本地仓库

<!-- Out of scope 包括其他平台与签名策略。 -->
