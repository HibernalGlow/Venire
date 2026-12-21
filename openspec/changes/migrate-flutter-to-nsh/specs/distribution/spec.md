# Spec Delta

<!-- 范围外（out of scope）包括更改签名身份、现有版本策略或强制各平台同日替换宿主。 -->

## MODIFIED Requirements

### Requirement: 分发产物 ABI 裁剪与发布门禁
Android release 产物 SHALL 只打包请求的 ABI（默认 arm64-v8a），SHALL 开启代码与资源压缩（R8），且产物中 SHALL NOT 出现 armeabi-v7a 或 x86_64 的原生库目录。

#### Scenario: 构建默认 release APK
- **WHEN** 以默认配置构建 release APK
- **THEN** 产物 SHALL 只包含 arm64-v8a 原生库，且 SHALL 开启 R8（isMinifyEnabled 与 isShrinkResources）

#### Scenario: 按目标平台构建
- **WHEN** 以 `--target-platform` 指定某一 ABI 构建
- **THEN** 含 Flutter 的产物 SHALL 用 target-platform 约束 Dart AOT，所有宿主 SHALL 按同一目标裁剪自身和第三方原生库，使用 build.gradle.kts 时同步约束 abiFilters，产物 SHALL 不含未被请求的 ABI 目录

#### Scenario: 校验构建产物
- **WHEN** 运行 APK 构建校验任务
- **THEN** 系统 SHALL 检查产物不存在 armeabi-v7a / x86_64 目录，存在则构建 SHALL 失败

#### Scenario: 生成 Ptilo 安装包
- **WHEN** 本地或云端从 Venire 构建独立 Ptilo Android 安装包
- **THEN** 版本名 SHALL 与 Venire 一致，版本升级时整数构建号 SHALL 递增，产物版本不符时 SHALL 阻止分发

#### Scenario: 复用 Android 原生依赖
- **WHEN** 在干净工作区或已缓存的环境中构建 arm64 安装包
- **THEN** 构建 SHALL 使用指定的 Rust 工具链，优先复用校验通过且与目标匹配的 dav1d，无需引用其他本地仓库

#### Scenario: 界面脚本与既有插件同时装载
- **WHEN** 发行候选包需要同时执行界面脚本和已安装的 Breeze 插件
- **THEN** 该平台 SHALL 以实际分发构建证明两者分别装载、回调、重建和释放时互不串用运行时或字节码。符号冲突、崩溃或影响在途任务时不得发布此组合

#### Scenario: 从开发构建切换到发行构建
- **WHEN** 用户离线打开正式应用的选择器和阅读页面
- **THEN** 发行构建 SHALL 包含与宿主匹配的本地页面资源和所需原生能力，不连接开发服务、不开放热更新调试入口，不依赖工作站目录。已有插件的正常更新规则保持不变

#### Scenario: 单个平台移除旧界面宿主
- **WHEN** 一个发行入口准备移除 Flutter 依赖
- **THEN** 该入口 SHALL 在无 Flutter Engine 的实际候选包中通过全部可达路由、深链、权限、输入、媒体、旧插件、后台任务和数据升级验证，并能退回兼容同一用户数据的已签名版本。缺失任一项时保留原发行路径，不改变其他平台或子仓独立入口
